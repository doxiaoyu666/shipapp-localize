#!/usr/bin/env node
import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { scanCommand } from './commands/scan';
import { extractCommand } from './commands/extract';
import { statusCommand } from './commands/status';

yargs(hideBin(process.argv))
  .scriptName('shipapp-localize')
  .usage('$0 <command> [options]')
  .command(scanCommand)
  .command(extractCommand)
  .command(statusCommand)
  .demandCommand(1, 'Please specify a command')
  .strict()
  .help()
  .parse();
