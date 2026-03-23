'use strict';

const { program } = require('commander');
const say = require('say');
const chalk = require('chalk');
const ora = require('ora');
const path = require('path');
const { version } = require('../package.json');

// Platform-specific default voices
const DEFAULT_VOICES = {
  win32: {
    female: 'Microsoft Zira Desktop',
    male: 'Microsoft David Desktop',
  },
  darwin: {
    female: 'Samantha',
    male: 'Alex',
  },
  linux: {
    female: null, // espeak uses its default
    male: null,
  },
};

// Emotion -> speed multiplier
const EMOTION_SPEED = {
  happy:   1.2,
  excited: 1.5,
  sad:     0.75,
  calm:    0.9,
  angry:   1.3,
  normal:  1.0,
};

const VALID_EMOTIONS = Object.keys(EMOTION_SPEED);

function resolveVoice(voiceArg) {
  const platform = process.platform;
  const voices = DEFAULT_VOICES[platform] || DEFAULT_VOICES.linux;

  if (voiceArg === 'female') return voices.female;
  if (voiceArg === 'male') return voices.male;
  return voiceArg || null; // pass-through for custom system voice names
}

function resolveSpeed(baseSpeed, emotionArg) {
  const multiplier = EMOTION_SPEED[emotionArg] ?? 1.0;
  return parseFloat((baseSpeed * multiplier).toFixed(2));
}

function printHeader(text, voice, emotion, speed) {
  console.log('');
  console.log(chalk.bold.cyan('  TTS Playground'));
  console.log(chalk.gray('  ─────────────────────────────────'));
  console.log(chalk.gray('  Text   : ') + chalk.white(`"${text}"`));
  console.log(chalk.gray('  Voice  : ') + chalk.yellow(voice || 'system default'));
  console.log(chalk.gray('  Emotion: ') + chalk.magenta(emotion));
  console.log(chalk.gray('  Speed  : ') + chalk.blue(`${speed}x`));
  console.log(chalk.gray('  ─────────────────────────────────'));
  console.log('');
}

program
  .name('tts')
  .description('Text-to-Speech CLI — instant voice in your terminal')
  .version(version, '-V, --version')
  .argument('[text]', 'Text to speak')
  .option('-v, --voice <voice>', 'Voice: male, female, or a system voice name', 'female')
  .option('-e, --emotion <emotion>', `Emotion style: ${VALID_EMOTIONS.join(', ')}`, 'normal')
  .option('-s, --speed <number>', 'Base speed multiplier (default: 1.0)', parseFloat, 1.0)
  .option('--save <file>', 'Save audio to file instead of playing (WAV format)')
  .addHelpText('after', `
Examples:
  $ tts "hello world"
  $ tts "hello bro" --voice female --emotion happy
  $ tts "I am speed" --voice male --emotion excited
  $ tts "save this" --save output.wav
  $ tts "slow and sad" --emotion sad --speed 0.9
`)
  .action((text, options) => {
    if (!text) {
      console.error(chalk.red('\n  Error: Please provide text to speak.\n'));
      console.log(chalk.gray('  Usage: tts "hello world"'));
      console.log(chalk.gray('  Help:  tts --help\n'));
      process.exit(1);
    }

    if (!VALID_EMOTIONS.includes(options.emotion)) {
      console.error(chalk.red(`\n  Error: Unknown emotion "${options.emotion}"`));
      console.log(chalk.gray(`  Valid emotions: ${VALID_EMOTIONS.join(', ')}\n`));
      process.exit(1);
    }

    const voice = resolveVoice(options.voice);
    const speed = resolveSpeed(options.speed, options.emotion);

    printHeader(text, voice, options.emotion, speed);

    if (options.save) {
      if (process.platform === 'linux') {
        console.warn(chalk.yellow('  Warning: File export may not be supported on Linux.\n'));
      }

      const spinner = ora('  Generating audio file...').start();

      say.export(text, voice, speed, options.save, (err) => {
        if (err) {
          spinner.fail(chalk.red(`  Failed: ${err.message}`));
          process.exit(1);
        }
        spinner.succeed(chalk.green(`  Saved: ${path.resolve(options.save)}`));
        console.log('');
      });
    } else {
      const spinner = ora('  Speaking...').start();

      say.speak(text, voice, speed, (err) => {
        if (err) {
          spinner.fail(chalk.red(`  Error: ${err.message}`));
          process.exit(1);
        }
        spinner.succeed(chalk.green('  Done'));
        console.log('');
      });
    }
  });

program.parse(process.argv);
