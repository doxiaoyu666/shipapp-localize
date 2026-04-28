import type { CommandModule } from 'yargs';
import ora from 'ora';
import { detectProject } from '../core/detector';
import { parseXCStrings, getLanguages, getCoverage } from '../core/xcstrings';

interface StatusArgs {
  cwd: string;
}

export const statusCommand: CommandModule<{}, StatusArgs> = {
  command: 'status',
  describe: 'Show translation coverage per language',
  builder: {
    cwd: { type: 'string', default: process.cwd(), describe: 'Project directory' },
  },
  handler: (argv) => {
    const spinner = ora('Detecting project...').start();

    try {
      const project = detectProject(argv.cwd);
      spinner.text = 'Calculating coverage...';
      const data = parseXCStrings(project.xcstringsPath);
      const languages = getLanguages(data);
      const coverage = getCoverage(data, languages);
      spinner.stop();

      console.log(`\n📊 Translation Coverage — ${project.xcstringsPath}\n`);
      console.log(`   Source language: ${project.sourceLanguage}`);
      console.log(`   Languages: ${languages.length}\n`);

      for (const c of coverage) {
        const bar = makeBar(c.percentage);
        const flag = c.language === project.sourceLanguage ? ' (source)' : '';
        console.log(`   ${c.language.padEnd(8)} ${bar} ${c.percentage}% (${c.translated}/${c.total})${flag}`);
      }

      console.log();
    } catch (err: any) {
      spinner.fail(err.message);
      process.exit(1);
    }
  },
};

function makeBar(pct: number): string {
  const width = 20;
  const filled = Math.round((pct / 100) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}
