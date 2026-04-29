import type { CommandModule } from 'yargs';
import ora from 'ora';
import { detectProject } from '../core/detector';
import { parseXCStrings, writeXCStrings } from '../core/xcstrings';
import { findUnusedKeys, removeKeys } from '../core/pruner';

interface PruneArgs {
  cwd: string;
  'dry-run': boolean;
}

export const pruneCommand: CommandModule<{}, PruneArgs> = {
  command: 'prune',
  describe: 'Find and remove unused keys from .xcstrings that are no longer referenced in code',
  builder: {
    cwd: { type: 'string', default: process.cwd(), describe: 'Project directory' },
    'dry-run': { type: 'boolean', default: true, describe: 'Preview only, do not modify files (default: true, use --no-dry-run to apply)' },
  },
  handler: (argv) => {
    const spinner = ora('Detecting project...').start();

    try {
      const project = detectProject(argv.cwd);
      spinner.text = 'Parsing .xcstrings...';
      const data = parseXCStrings(project.xcstringsPath);

      spinner.text = 'Scanning Swift source for key references...';
      const unused = findUnusedKeys(data, project.sourceDir);
      spinner.stop();

      if (unused.length === 0) {
        console.log('✅ No unused keys found. All keys are referenced in code.');
        return;
      }

      // Group by category
      const stale = unused.filter((u) => u.category === 'stale');
      const fragments = unused.filter((u) => u.category === 'format_fragment');
      const orphaned = unused.filter((u) => u.category === 'orphaned');

      const totalTranslations = unused.reduce((s, u) => s + u.translationCount, 0);

      console.log(`\n🔍 Found ${unused.length} unused keys (${totalTranslations} translations)\n`);

      if (stale.length > 0) {
        console.log(`  ◼ Stale (Xcode marked as removed): ${stale.length}`);
        for (const u of stale) {
          console.log(`    - ${u.key}`);
        }
        console.log();
      }

      if (fragments.length > 0) {
        console.log(`  ◼ Format fragments (not real keys): ${fragments.length}`);
        for (const u of fragments) {
          console.log(`    - ${JSON.stringify(u.key)}`);
        }
        console.log();
      }

      if (orphaned.length > 0) {
        console.log(`  ◼ Orphaned (no code reference found): ${orphaned.length}`);
        for (const u of orphaned) {
          console.log(`    - ${u.key}  [${u.extractionState}]`);
        }
        console.log();
      }

      if (argv['dry-run']) {
        console.log(`📋 Dry run — no changes made. Use --no-dry-run to remove these keys.`);
      } else {
        const keysToRemove = unused.map((u) => u.key);
        const removed = removeKeys(data, keysToRemove);
        writeXCStrings(project.xcstringsPath, data);
        console.log(`✅ Removed ${removed} unused keys from ${project.xcstringsPath}`);
      }
    } catch (err: any) {
      spinner.fail(err.message);
      process.exit(1);
    }
  },
};
