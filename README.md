# @shipapp/localize

Scan, extract, and auto-translate iOS app strings — one command to localize your app into **all 39 App Store languages**.

扫描、提取、自动翻译 iOS 应用字符串——一个命令让你的应用支持 **App Store 全部 39 种语言**。

## How It Works | 工作原理

This tool reads YOUR iOS project's `.xcstrings` file (Xcode 15+), finds missing translations, and helps fill them in.

本工具读取你的 iOS 项目的 `.xcstrings` 文件（Xcode 15+），找出缺失的翻译并帮助补全。

```
Your iOS Project          @shipapp/localize          Result
┌──────────────┐         ┌──────────────┐         ┌──────────────┐
│ .xcstrings   │──scan──▶│ Find missing │──AI───▶│ 39 languages │
│ Swift source │──extract│ translations │        │ 100% coverage│
└──────────────┘         └──────────────┘         └──────────────┘
```

## Prerequisites | 前提条件

- Node.js 18+
- iOS project using `.xcstrings` (Xcode 15+)

## Setup | 安装

```bash
git clone https://github.com/doxiaoyu666/shipapp-localize.git ~/git/shipapp-localize
cd ~/git/shipapp-localize
npm install && npm run build
```

## Usage | 使用方式

### CLI

```bash
# Check translation status
node ~/git/shipapp-localize/dist/cli.js status --cwd ~/git/YourApp

# Scan missing translations (existing languages)
node ~/git/shipapp-localize/dist/cli.js scan --cwd ~/git/YourApp

# Scan ALL 39 App Store languages
node ~/git/shipapp-localize/dist/cli.js scan --cwd ~/git/YourApp --all

# Extract hardcoded strings from Swift source
node ~/git/shipapp-localize/dist/cli.js extract --cwd ~/git/YourApp
```

### Claude Code Skill (Recommended | 推荐)

Copy `.claude/skills/localize/` to your Claude Code skills directory, then:

```
/localize ~/git/YourApp
```

The AI will automatically scan all missing translations and generate translations for all 39 languages. No configuration needed.

AI 会自动扫描所有缺失翻译，并为全部 39 种语言生成翻译。无需任何配置。

### MCP Server

Add to your Claude Code config:

```json
{
  "mcpServers": {
    "shipapp-localize": {
      "command": "node",
      "args": ["~/git/shipapp-localize/dist/mcp.js"]
    }
  }
}
```

Tools: `localize_scan`, `localize_status`, `localize_extract`

## Supported Languages | 支持语言

All 39 App Store Connect languages:

ar, ca, cs, da, de, el, en, en-AU, en-CA, en-GB, es, es-MX, fi, fr, fr-CA, he, hi, hr, hu, id, it, ja, ko, ms, nb, nl, pl, pt-BR, pt-PT, ro, ru, sk, sv, th, tr, uk, vi, zh-Hans, zh-Hant

## Part of ShipApp | ShipApp 工具套件

- [@shipapp/metadata](https://github.com/doxiaoyu666/shipapp-metadata) — App Store metadata upload/download
- [@shipapp/changelog](https://github.com/doxiaoyu666/shipapp-changelog) — Generate What's New from git commits
- **@shipapp/localize** — This tool

## License

MIT
