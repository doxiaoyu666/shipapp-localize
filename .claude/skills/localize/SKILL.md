---
name: localize
description: Scan, extract, and auto-translate iOS app strings — one command to localize your app into all 39 App Store languages
---

# /localize — iOS App Localization

Scan an iOS project's `.xcstrings` file for missing translations, then auto-generate translations for **all 39 App Store supported languages** using AI.

## Prerequisites

- The target project must use `.xcstrings` (Xcode 15+)
- `@shipapp/localize` installed: `cd ~/git/shipapp-localize && npm run build`

## Workflow

### Step 1: Scan missing translations

```bash
node ~/git/shipapp-localize/dist/cli.js scan --cwd <project_path> --all
```

This checks all 39 App Store languages and lists every key × language combination that is missing.

### Step 2: Read the .xcstrings file

Read the project's `Localizable.xcstrings` file to understand the current state.

### Step 3: Generate translations

For each missing key × language pair, generate a natural, context-appropriate translation:

- Maintain the same tone and style as existing translations
- Preserve format specifiers (`%@`, `%lld`, `%d`) exactly as they appear in the source
- Keep string length reasonable for UI (shorter is better)
- For CJK languages (ja, ko, zh-Hans, zh-Hant): no spaces around format specifiers
- For RTL languages (ar, he): ensure proper text direction markers if needed
- Regional variants (en-AU, en-CA, en-GB, es-MX, fr-CA, pt-BR, pt-PT): use region-appropriate vocabulary

### Step 4: Write translations to .xcstrings

Use the `addTranslation` function or directly edit the `.xcstrings` JSON file:

```json
{
  "strings": {
    "key_name": {
      "localizations": {
        "ja": {
          "stringUnit": {
            "state": "translated",
            "value": "翻訳されたテキスト"
          }
        }
      }
    }
  }
}
```

Write the updated file back. Make sure to preserve the JSON structure and formatting.

### Step 5: Verify coverage

```bash
node ~/git/shipapp-localize/dist/cli.js status --cwd <project_path>
```

Show final coverage report. Target: 100% for all languages.

## All Supported Languages (39)

ar, ca, cs, da, de, el, en, en-AU, en-CA, en-GB, es, es-MX, fi, fr, fr-CA, he, hi, hr, hu, id, it, ja, ko, ms, nb, nl, pl, pt-BR, pt-PT, ro, ru, sk, sv, th, tr, uk, vi, zh-Hans, zh-Hant

## Key Principle

**Default to ALL languages.** The whole point is zero-effort global coverage. Never ask "which languages?" — just do all of them. The user can always `--lang` to narrow scope if needed.
