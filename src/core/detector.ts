import fs from 'fs';
import path from 'path';
import type { ProjectInfo } from './types';

/**
 * Auto-detect iOS project structure.
 * Finds .xcstrings file and Swift source directory.
 */
export function detectProject(cwd: string): ProjectInfo {
  const xcstringsPath = findXCStrings(cwd);
  if (!xcstringsPath) {
    throw new Error(
      'No .xcstrings file found. Make sure you are in an iOS project directory.\n' +
      'Expected: Localizable.xcstrings (Xcode 15+)'
    );
  }

  // Source directory: look for Swift files near the xcstrings file
  const projectDir = path.dirname(xcstringsPath);
  // Walk up to find the root that contains Swift files
  const sourceDir = findSourceDir(cwd, projectDir);

  // Read sourceLanguage from xcstrings
  const data = JSON.parse(fs.readFileSync(xcstringsPath, 'utf-8'));
  const sourceLanguage = data.sourceLanguage || 'en';

  return { xcstringsPath, sourceDir, sourceLanguage };
}

/**
 * Recursively search for .xcstrings files.
 */
function findXCStrings(dir: string, maxDepth = 5): string | null {
  if (maxDepth <= 0) return null;

  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return null;
  }

  // Check current directory first
  for (const entry of entries) {
    if (entry.isFile() && entry.name === 'Localizable.xcstrings') {
      return path.join(dir, entry.name);
    }
  }

  // Recurse into subdirectories (skip node_modules, .git, build, etc.)
  const skipDirs = new Set(['node_modules', '.git', '.build', 'build', 'DerivedData', 'Pods', '.swiftpm']);
  for (const entry of entries) {
    if (entry.isDirectory() && !skipDirs.has(entry.name)) {
      const found = findXCStrings(path.join(dir, entry.name), maxDepth - 1);
      if (found) return found;
    }
  }

  return null;
}

/**
 * Find the best source directory containing Swift files.
 */
function findSourceDir(cwd: string, xcstringsDir: string): string {
  // If xcstrings is inside a subdirectory like ProjectName/,
  // use that as the source dir
  if (hasSwiftFiles(xcstringsDir)) return xcstringsDir;

  // Otherwise use the cwd
  return cwd;
}

function hasSwiftFiles(dir: string): boolean {
  try {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isFile() && entry.name.endsWith('.swift')) return true;
      if (entry.isDirectory() && !entry.name.startsWith('.')) {
        if (hasSwiftFiles(path.join(dir, entry.name))) return true;
      }
    }
  } catch {
    // ignore
  }
  return false;
}
