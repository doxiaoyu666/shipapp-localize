#!/usr/bin/env node
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { scanCommand } from './commands/scan';
import { extractCommand } from './commands/extract';
import { statusCommand } from './commands/status';
import { pruneCommand } from './commands/prune';

yargs(hideBin(process.argv))
  .scriptName('shipapp-localize')
  .usage('$0 <command> [options]')
  .command(scanCommand)
  .command(extractCommand)
  .command(statusCommand)
  .command(pruneCommand)
  .demandCommand(1, 'Please specify a command')
  .strict()
  .help()
  .parse();
