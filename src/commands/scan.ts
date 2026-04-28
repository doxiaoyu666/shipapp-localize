import type { CommandModule } from 'yargs';
import ora from 'ora';
import { detectProject } from '../core/detector';
import { parseXCStrings, getLanguages, getMissingTranslations } from '../core/xcstrings';
import { ALL_LANGUAGES } from '../core/types';

interface ScanArgs {
  cwd: string;
  all: boolean;
  lang?: string;
}

export const scanCommand: CommandModule<{}, ScanArgs> = {
  command: 'scan',
  describe: 'Scan for missing translations in .xcstrings',
  builder: {
    cwd: { type: 'string', default: process.cwd(), describe: 'Project directory' },
    all: { type: 'boolean', default: false, describe: 'Check all 39 App Store languages' },
    lang: { type: 'string', describe: 'Target languages (comma-separated, e.g. zh-Hans,ja,ko)' },
  },
  handler: (argv) => {
    const spinner = ora('Detecting project...').start();

    try {
      const project = detectProject(argv.cwd);
      spinner.text = 'Parsing .xcstrings...';
      const data = parseXCStrings(project.xcstringsPath);

      // Determine target languages
      let targetLanguages: string[];
      if (argv.all) {
        targetLanguages = ALL_LANGUAGES;
      } else if (argv.lang) {
        targetLanguages = argv.lang.split(',').map((l) => l.trim());
      } else {
        targetLanguages = getLanguages(data);
      }

      spinner.text = 'Scanning for missing translations...';
      const missing = getMissingTranslations(data, targetLanguages);
      spinner.stop();

      if (missing.length === 0) {
        console.log('✅ All translations complete!');
        return;
      }

      console.log(`\n⚠️  ${missing.length} keys with missing translations:\n`);

      for (const item of missing) {
        console.log(`  "${item.key}"`);
        console.log(`    Source: "${item.sourceValue}"`);
        console.log(`    Missing: ${item.missingLanguages.join(', ')}`);
        console.log();
      }

      // Summary
      const totalMissing = missing.reduce((sum, m) => sum + m.missingLanguages.length, 0);
      console.log(`📊 Total: ${missing.length} keys × ${totalMissing} missing translations`);
      console.log(`   Languages checked: ${targetLanguages.length}`);
    } catch (err: any) {
      spinner.fail(err.message);
      process.exit(1);
    }
  },
};
