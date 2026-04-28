import fs from 'fs';
import type { XCStringsFile, XCStringEntry, MissingTranslation, LanguageCoverage } from './types';

/**
 * Parse a .xcstrings file.
 */
export function parseXCStrings(filePath: string): XCStringsFile {
  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content);
}

/**
 * Get all languages that have at least one translation.
 */
export function getLanguages(data: XCStringsFile): string[] {
  const langs = new Set<string>();
  for (const entry of Object.values(data.strings)) {
    if (entry.localizations) {
      for (const lang of Object.keys(entry.localizations)) {
        langs.add(lang);
      }
    }
  }
  return Array.from(langs).sort();
}

/**
 * Find keys that are missing translations for the target languages.
 */
export function getMissingTranslations(
  data: XCStringsFile,
  targetLanguages: string[]
): MissingTranslation[] {
  const missing: MissingTranslation[] = [];

  for (const [key, entry] of Object.entries(data.strings)) {
    // Skip stale entries
    if (entry.extractionState === 'stale') continue;

    // Skip format-only strings (like "%@", "%lld")
    if (isFormatPlaceholder(key)) continue;

    const missingLangs: string[] = [];
    for (const lang of targetLanguages) {
      if (lang === data.sourceLanguage) continue;
      const loc = entry.localizations?.[lang];
      if (!loc || !loc.stringUnit || loc.stringUnit.state === 'new') {
        missingLangs.push(lang);
      }
    }

    if (missingLangs.length > 0) {
      // Get source value
      const sourceValue = getSourceValue(entry, data.sourceLanguage, key);
      missing.push({ key, sourceValue, missingLanguages: missingLangs });
    }
  }

  return missing;
}

/**
 * Get the source language value for a key.
 */
function getSourceValue(entry: XCStringEntry, sourceLanguage: string, key: string): string {
  const sourceLoc = entry.localizations?.[sourceLanguage];
  if (sourceLoc?.stringUnit?.value) return sourceLoc.stringUnit.value;
  // If no explicit source translation, the key itself is the value
  return key;
}

/**
 * Check if a string is just a format placeholder.
 */
function isFormatPlaceholder(key: string): boolean {
  const trimmed = key.trim();
  return /^[%@lld\s·\-,.]+$/.test(trimmed) || trimmed.length <= 2;
}

/**
 * Calculate translation coverage for each language.
 */
export function getCoverage(data: XCStringsFile, targetLanguages: string[]): LanguageCoverage[] {
  const totalKeys = Object.entries(data.strings)
    .filter(([key, entry]) => entry.extractionState !== 'stale' && !isFormatPlaceholder(key))
    .length;

  return targetLanguages.map((lang) => {
    if (lang === data.sourceLanguage) {
      return { language: lang, translated: totalKeys, total: totalKeys, percentage: 100 };
    }

    let translated = 0;
    for (const [key, entry] of Object.entries(data.strings)) {
      if (entry.extractionState === 'stale' || isFormatPlaceholder(key)) continue;
      const loc = entry.localizations?.[lang];
      if (loc?.stringUnit && loc.stringUnit.state === 'translated') {
        translated++;
      }
    }

    return {
      language: lang,
      translated,
      total: totalKeys,
      percentage: totalKeys > 0 ? Math.round((translated / totalKeys) * 100) : 0,
    };
  });
}

/**
 * Add a translation to the data structure.
 */
export function addTranslation(
  data: XCStringsFile,
  key: string,
  lang: string,
  value: string
): void {
  if (!data.strings[key]) {
    data.strings[key] = { extractionState: 'manual', localizations: {} };
  }
  if (!data.strings[key].localizations) {
    data.strings[key].localizations = {};
  }
  data.strings[key].localizations![lang] = {
    stringUnit: { state: 'translated', value },
  };
}

/**
 * Write xcstrings data back to file.
 */
export function writeXCStrings(filePath: string, data: XCStringsFile): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}
