import fs from 'fs';
import path from 'path';
import type { HardcodedString } from './types';

// Patterns that indicate localized string usage (skip these)
const LOCALIZED_PATTERNS = [
  /String\s*\(\s*localized\s*:/,
  /LocalizedStringKey/,
  /NSLocalizedString/,
  /\.localized/,
];

// Patterns to extract hardcoded strings from
const EXTRACT_PATTERNS = [
  { regex: /Text\s*\(\s*"([^"]+)"\s*\)/, context: 'Text' },
  { regex: /Button\s*\(\s*"([^"]+)"/, context: 'Button' },
  { regex: /Label\s*\(\s*"([^"]+)"/, context: 'Label' },
  { regex: /\.navigationTitle\s*\(\s*"([^"]+)"\s*\)/, context: 'navigationTitle' },
  { regex: /\.navigationBarTitle\s*\(\s*"([^"]+)"\s*\)/, context: 'navigationBarTitle' },
  { regex: /\.confirmationDialog\s*\(\s*"([^"]+)"/, context: 'confirmationDialog' },
  { regex: /\.alert\s*\(\s*"([^"]+)"/, context: 'alert' },
  { regex: /\.placeholder\s*\(\s*"([^"]+)"\s*\)/, context: 'placeholder' },
  { regex: /Tab\s*\(\s*"([^"]+)"/, context: 'Tab' },
  { regex: /\.tabItem\s*\{\s*.*Text\s*\(\s*"([^"]+)"\s*\)/, context: 'tabItem' },
];

/**
 * Find all .swift files recursively.
 */
export function scanSwiftFiles(dir: string): string[] {
  const results: string[] = [];
  const skipDirs = new Set(['node_modules', '.git', '.build', 'build', 'DerivedData', 'Pods', 'Tests', 'UITests']);

  function walk(d: string) {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const fullPath = path.join(d, entry.name);
      if (entry.isDirectory() && !skipDirs.has(entry.name)) {
        walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith('.swift')) {
        results.push(fullPath);
      }
    }
  }

  walk(dir);
  return results;
}

/**
 * Extract hardcoded strings from a Swift file.
 */
export function extractHardcodedStrings(filePath: string): HardcodedString[] {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');
  const results: HardcodedString[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('/*')) continue;

    // Skip already localized lines
    if (LOCALIZED_PATTERNS.some((p) => p.test(line))) continue;

    for (const pattern of EXTRACT_PATTERNS) {
      const match = line.match(pattern.regex);
      if (match && match[1]) {
        const original = match[1];

        // Skip single characters, numbers, SF Symbols, URLs
        if (shouldSkip(original)) continue;

        results.push({
          file: filePath,
          line: i + 1,
          original,
          context: pattern.context,
          suggestedKey: generateKey(original, filePath),
        });
      }
    }
  }

  return results;
}

/**
 * Check if a string should be skipped (not worth localizing).
 */
function shouldSkip(str: string): boolean {
  // Single char or empty
  if (str.length <= 1) return true;
  // Pure numbers
  if (/^\d+$/.test(str)) return true;
  // SF Symbol names
  if (/^[a-z]+(\.[a-z]+)+$/.test(str) && !str.includes(' ')) return true;
  // URLs
  if (str.startsWith('http://') || str.startsWith('https://')) return true;
  // Format strings only
  if (/^[%@lld\s]+$/.test(str)) return true;
  // System identifiers
  if (/^[A-Z_]+$/.test(str)) return true;

  return false;
}

/**
 * Generate a localization key from a string and its file path.
 * Convention: module.context.description
 */
export function generateKey(original: string, filePath: string): string {
  // Get module from file name (e.g., SettingsView.swift → settings)
  const fileName = path.basename(filePath, '.swift');
  const module = fileName
    .replace(/View$/, '')
    .replace(/Screen$/, '')
    .replace(/Controller$/, '')
    .replace(/([A-Z])/g, '.$1')
    .toLowerCase()
    .replace(/^\./, '')
    .replace(/\./g, '_');

  // Create a short description from the string
  const desc = original
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 4)
    .join('_');

  return `${module}.${desc}`;
}
