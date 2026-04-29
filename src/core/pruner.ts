import fs from 'fs';
import type { XCStringsFile } from './types';
import { scanSwiftFiles } from './scanner';

export interface UnusedKey {
  key: string;
  extractionState: string;
  category: 'stale' | 'format_fragment' | 'orphaned';
  /** Number of localizations that would be removed */
  translationCount: number;
}

/**
 * Find xcstrings keys that are not referenced anywhere in Swift source code.
 *
 * Detection strategy:
 * 1. Direct match — the full key string appears verbatim in source.
 * 2. Format-stripped match — keys like "foo.bar %lld" are referenced in code
 *    as `"foo.bar \(count)"`, so we strip trailing format specifiers and
 *    check whether the base key appears.
 * 3. Dynamic interpolation — keys like "paywall.title.film" may be built
 *    with `"paywall.title.\(trigger)"`.  We detect `"prefix.\("` patterns.
 * 4. Stale keys — Xcode itself marks extractionState = "stale" when a
 *    previously auto-extracted key is no longer in source.  These are always
 *    safe to remove.
 * 5. Format fragments — bare `%lld`, `%@%%`, etc.  Not real translations.
 */
export function findUnusedKeys(
  data: XCStringsFile,
  sourceDir: string,
): UnusedKey[] {
  // 1. Concatenate all Swift source
  const swiftFiles = scanSwiftFiles(sourceDir);
  let allSource = '';
  for (const f of swiftFiles) {
    allSource += fs.readFileSync(f, 'utf-8') + '\n';
  }

  const unused: UnusedKey[] = [];

  for (const [key, entry] of Object.entries(data.strings)) {
    const state = entry.extractionState ?? 'auto';
    const locCount = Object.keys(entry.localizations ?? {}).length;

    // Always flag stale keys
    if (state === 'stale' && !isKeyUsed(key, allSource)) {
      unused.push({ key, extractionState: state, category: 'stale', translationCount: locCount });
      continue;
    }

    // Flag format fragments (bare format specifiers with no real text)
    if (isFormatFragment(key)) {
      unused.push({ key, extractionState: state, category: 'format_fragment', translationCount: locCount });
      continue;
    }

    // Check if key is referenced in code
    if (!isKeyUsed(key, allSource)) {
      unused.push({ key, extractionState: state, category: state === 'stale' ? 'stale' : 'orphaned', translationCount: locCount });
    }
  }

  return unused.sort((a, b) => {
    // stale first, then format_fragment, then orphaned
    const order = { stale: 0, format_fragment: 1, orphaned: 2 };
    return (order[a.category] - order[b.category]) || a.key.localeCompare(b.key);
  });
}

/**
 * Check whether a key is referenced in the concatenated Swift source.
 */
function isKeyUsed(key: string, source: string): boolean {
  // 1. Exact match
  if (source.includes(key)) return true;

  // 2. Strip trailing format specifiers:
  //    "summary.confirmDelete %lld"  →  "summary.confirmDelete"
  //    Code uses: String(localized: "summary.confirmDelete \(count)")
  const base = key.replace(/\s+(%[@llds]+\s*)+$/, '').trim();
  if (base !== key && base.length > 0 && source.includes(base)) return true;

  // Also strip positional format: "%1$lld/%2$lld" patterns
  const base2 = key.replace(/\s+(%\d+\$[@llds]+\s*)+$/, '').trim();
  if (base2 !== key && base2.length > 0 && source.includes(base2)) return true;

  // 3. Dynamic interpolation detection
  //    e.g. "paywall.title.film" might be built as "paywall.title.\(trigger)"
  const parts = key.split('.');
  if (parts.length >= 2) {
    for (let i = 1; i < parts.length; i++) {
      const prefix = parts.slice(0, i).join('.');
      const pattern = `"${prefix}.\\(`;
      if (source.includes(pattern)) return true;
      // Also check string concatenation: "prefix." +
      const concatPattern = `"${prefix}." +`;
      if (source.includes(concatPattern)) return true;
    }
  }

  return false;
}

/**
 * Bare format specifiers like "%lld", "#%lld", "%@%%, %@" — not real keys.
 * Must be conservative: only flag keys that contain ONLY format specifiers
 * and basic surrounding syntax (no letters, no CJK, no meaningful punctuation).
 */
function isFormatFragment(key: string): boolean {
  // Strip all format specifiers and whitespace
  const stripped = key.replace(/%(\d+\$)?[@llds]+/g, '').replace(/[\s]+/g, '');
  // Only flag if what remains is purely format-syntax chars (#, comma) or empty
  // Do NOT strip · / + or other chars that could be real UI text
  return /^[#,%]*$/.test(stripped);
}

/**
 * Remove keys from the xcstrings data. Returns the count of keys removed.
 */
export function removeKeys(data: XCStringsFile, keys: string[]): number {
  let removed = 0;
  for (const key of keys) {
    if (key in data.strings) {
      delete data.strings[key];
      removed++;
    }
  }
  return removed;
}
