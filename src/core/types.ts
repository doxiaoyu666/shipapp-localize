// App Store Connect supported languages
export const ALL_LANGUAGES = [
  'ar', 'ca', 'cs', 'da', 'de', 'el', 'en',
  'es', 'es-MX', 'fi', 'fr', 'fr-CA', 'he', 'hi', 'hr', 'hu', 'id',
  'it', 'ja', 'ko', 'ms', 'nb', 'nl', 'pl', 'pt-BR', 'pt-PT', 'ro',
  'ru', 'sk', 'sv', 'th', 'tr', 'uk', 'vi', 'zh-Hans', 'zh-Hant',
];

export interface XCStringsFile {
  sourceLanguage: string;
  strings: Record<string, XCStringEntry>;
  version?: string;
}

export interface XCStringEntry {
  extractionState?: string;
  comment?: string;
  localizations?: Record<string, XCLocalization>;
}

export interface XCLocalization {
  stringUnit: {
    state: string;
    value: string;
  };
}

export interface MissingTranslation {
  key: string;
  sourceValue: string;
  missingLanguages: string[];
}

export interface HardcodedString {
  file: string;
  line: number;
  original: string;
  context: string; // e.g., "Text", "Button", "navigationTitle"
  suggestedKey: string;
}

export interface ProjectInfo {
  xcstringsPath: string;
  sourceDir: string;
  sourceLanguage: string;
}

export interface LanguageCoverage {
  language: string;
  translated: number;
  total: number;
  percentage: number;
}
