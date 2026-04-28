import { describe, it, expect } from 'vitest';
import { parseXCStrings, getLanguages, getMissingTranslations, getCoverage, addTranslation } from '../src/core/xcstrings';
import type { XCStringsFile } from '../src/core/types';

function makeData(strings: XCStringsFile['strings'], sourceLanguage = 'en'): XCStringsFile {
  return { sourceLanguage, strings };
}

describe('getLanguages', () => {
  it('returns sorted unique languages', () => {
    const data = makeData({
      hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } }, ja: { stringUnit: { state: 'translated', value: 'こんにちは' } } } },
      bye: { localizations: { en: { stringUnit: { state: 'translated', value: 'Bye' } }, ko: { stringUnit: { state: 'translated', value: '안녕' } } } },
    });
    expect(getLanguages(data)).toEqual(['en', 'ja', 'ko']);
  });

  it('returns empty for no localizations', () => {
    expect(getLanguages(makeData({ hello: {} }))).toEqual([]);
  });
});

describe('getMissingTranslations', () => {
  it('finds missing languages for a key', () => {
    const data = makeData({
      hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } } } },
    });
    const missing = getMissingTranslations(data, ['en', 'ja', 'ko']);
    expect(missing).toHaveLength(1);
    expect(missing[0].key).toBe('hello');
    expect(missing[0].missingLanguages).toEqual(['ja', 'ko']);
  });

  it('skips stale entries', () => {
    const data = makeData({
      old: { extractionState: 'stale', localizations: {} },
    });
    expect(getMissingTranslations(data, ['en', 'ja'])).toEqual([]);
  });

  it('treats state=new as missing', () => {
    const data = makeData({
      hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } }, ja: { stringUnit: { state: 'new', value: '' } } } },
    });
    const missing = getMissingTranslations(data, ['en', 'ja']);
    expect(missing).toHaveLength(1);
    expect(missing[0].missingLanguages).toEqual(['ja']);
  });

  it('returns empty when all translated', () => {
    const data = makeData({
      hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } }, ja: { stringUnit: { state: 'translated', value: 'こんにちは' } } } },
    });
    expect(getMissingTranslations(data, ['en', 'ja'])).toEqual([]);
  });
});

describe('getCoverage', () => {
  it('calculates percentages', () => {
    const data = makeData({
      hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } }, ja: { stringUnit: { state: 'translated', value: 'こんにちは' } } } },
      goodbye: { localizations: { en: { stringUnit: { state: 'translated', value: 'Goodbye' } } } },
    });
    const cov = getCoverage(data, ['en', 'ja']);
    const jaCov = cov.find((c) => c.language === 'ja')!;
    expect(jaCov.translated).toBe(1);
    expect(jaCov.total).toBe(2);
    expect(jaCov.percentage).toBe(50);
  });

  it('source language is always 100%', () => {
    const data = makeData({ hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } } } } });
    const cov = getCoverage(data, ['en']);
    expect(cov[0].percentage).toBe(100);
  });
});

describe('addTranslation', () => {
  it('adds to existing key', () => {
    const data = makeData({ hello: { localizations: { en: { stringUnit: { state: 'translated', value: 'Hello' } } } } });
    addTranslation(data, 'hello', 'ja', 'こんにちは');
    expect(data.strings.hello.localizations!.ja.stringUnit.value).toBe('こんにちは');
    expect(data.strings.hello.localizations!.ja.stringUnit.state).toBe('translated');
  });

  it('creates new key if missing', () => {
    const data = makeData({});
    addTranslation(data, 'newkey', 'ja', 'テスト');
    expect(data.strings.newkey.localizations!.ja.stringUnit.value).toBe('テスト');
  });
});
