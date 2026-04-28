import type { CommandModule } from 'yargs';
import ora from 'ora';
import { detectProject } from '../core/detector';
import { scanSwiftFiles, extractHardcodedStrings } from '../core/scanner';
import type { HardcodedString } from '../core/types';

interface ExtractArgs {
  cwd: string;
  'dry-run': boolean;
}

export const extractCommand: CommandModule<{}, ExtractArgs> = {
  command: 'extract',
  describe: 'Extract hardcoded strings from Swift source files',
  builder: {
    cwd: { type: 'string', default: process.cwd(), describe: 'Project directory' },
    'dry-run': { type: 'boolean', default: true, describe: 'Preview only (default: true)' },
  },
  handler: (argv) => {
    const spinner = ora('Detecting project...').start();

    try {
      const project = detectProject(argv.cwd);
      spinner.text = 'Scanning Swift files...';
      const swiftFiles = scanSwiftFiles(project.sourceDir);
      spinner.text = `Extracting strings from ${swiftFiles.length} files...`;

      const allStrings: HardcodedString[] = [];
      for (const file of swiftFiles) {
        const strings = extractHardcodedStrings(file);
        allStrings.push(...strings);
      }

      spinner.stop();

      if (allStrings.length === 0) {
        console.log('✅ No hardcoded strings found!');
        return;
      }

      console.log(`\n🔍 Found ${allStrings.length} hardcoded strings:\n`);

      // Group by file
      const byFile = new Map<string, HardcodedString[]>();
      for (const s of allStrings) {
        const list = byFile.get(s.file) || [];
        list.push(s);
        byFile.set(s.file, list);
      }

      for (const [file, strings] of byFile) {
        const relPath = file.replace(argv.cwd + '/', '');
        console.log(`  📄 ${relPath}`);
        for (const s of strings) {
          console.log(`     L${s.line} [${s.context}] "${s.original}" → ${s.suggestedKey}`);
        }
        console.log();
      }

      console.log(`📊 Total: ${allStrings.length} strings in ${byFile.size} files`);

      if (argv['dry-run']) {
        console.log('\n💡 This is a dry-run preview. Use with Claude Code /localize skill to apply changes.');
      }
    } catch (err: any) {
      spinner.fail(err.message);
      process.exit(1);
    }
  },
};
