import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { detectProject } from '../core/detector';
import { parseXCStrings, getLanguages, getMissingTranslations, getCoverage } from '../core/xcstrings';
import { scanSwiftFiles, extractHardcodedStrings } from '../core/scanner';
import { ALL_LANGUAGES } from '../core/types';

const server = new McpServer({
  name: '@shipapp/localize',
  version: '0.1.0',
});

server.tool(
  'localize_scan',
  'Scan .xcstrings for missing translations',
  { cwd: z.string().describe('Project directory'), all: z.boolean().optional().describe('Check all 39 App Store languages') },
  async ({ cwd, all }) => {
    const project = detectProject(cwd);
    const data = parseXCStrings(project.xcstringsPath);
    const targetLanguages = all ? ALL_LANGUAGES : getLanguages(data);
    const missing = getMissingTranslations(data, targetLanguages);
    return {
      content: [{ type: 'text' as const, text: JSON.stringify({ xcstringsPath: project.xcstringsPath, sourceLanguage: project.sourceLanguage, targetLanguages, missing }, null, 2) }],
    };
  }
);

server.tool(
  'localize_status',
  'Show translation coverage per language',
  { cwd: z.string().describe('Project directory') },
  async ({ cwd }) => {
    const project = detectProject(cwd);
    const data = parseXCStrings(project.xcstringsPath);
    const languages = getLanguages(data);
    const coverage = getCoverage(data, languages);
    return {
      content: [{ type: 'text' as const, text: JSON.stringify({ xcstringsPath: project.xcstringsPath, sourceLanguage: project.sourceLanguage, coverage }, null, 2) }],
    };
  }
);

server.tool(
  'localize_extract',
  'Extract hardcoded strings from Swift source files',
  { cwd: z.string().describe('Project directory') },
  async ({ cwd }) => {
    const project = detectProject(cwd);
    const swiftFiles = scanSwiftFiles(project.sourceDir);
    const allStrings = swiftFiles.flatMap((f) => extractHardcodedStrings(f));
    return {
      content: [{ type: 'text' as const, text: JSON.stringify({ sourceDir: project.sourceDir, totalFiles: swiftFiles.length, strings: allStrings }, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
