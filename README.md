# Zoho Creator Sample Data Filler

A lightweight, **zero-dependency** (pure Vanilla JS/HTML/CSS) **Firefox Manifest V3** browser extension that reads any open **Zoho Creator** form page—including embedded iframes, SPA `#Form:` views, and portals—and fills fields with realistic, validation-compliant sample test data in a single click.

## Features
- **One-Click Fill & Clear**: Fill or wipe the entire form from the toolbar popup, the floating bottom-right bar, or `Alt + Shift + F`.
- **Field-Level `⚡ Fill` + Linked `.*` Regex**: Click `⚡ Fill` next to any individual field to populate just that field, or click `.*` to attach a custom regex pattern (e.g. `^[A-Z]{3}-\d{4}$`) directly to that field.
- **Zoho Creator 6 Ready**:
  - Handles **Lookups** (Select2, Zoho Lyte, lazy AJAX dropdowns) without page shaking.
  - Handles **Subforms** (auto-adds 1–3 rows and resolves column header labels).
  - Supports **2-pass conditional cascades** (`on user input` `show`/`hide` rules).
  - Detects **Required Fields Only (`*`)** including `mandatory` attributes and subform `<th>` headers.
- **Country-Code-Aware Mobile Numbers**: Reads adjacent dial codes (`+91`, `+1`, `+44`, `+971`, `+65`, `+61`, etc.) and generates valid national numbers.
- **Test Modes & Locales**: Switch between `Realistic`, `Minimal`, and `Boundary` modes across `US`, `IN`, and `UK` locales.
- **Saved Sample Sets**: Snapshot a filled form once and replay it anytime (`chrome.storage.local`, 100% local—no external servers or tracking).

## Project Structure
```text
├── manifest.json       # Firefox Manifest V3 config
├── popup.html/css/js   # Toolbar popup UI & settings
├── src/
│   ├── background.js   # Keyboard shortcut (Alt+Shift+F) handler
│   ├── content.js      # DOM scanner, ZC widget filler, field buttons & regex popover
│   └── generators.js   # Sample data, phone, date, and regex generators
├── icons/              # Extension icons (16, 48, 128)
├── package.ps1         # Packages a clean .zip for Firefox Add-ons (AMO)
├── CHANGELOG.md
└── LICENSE
```

## Installation (Local Testing in Firefox)
1. Open `about:debugging#/runtime/this-firefox` in Firefox.
2. Click **Load Temporary Add-on...** and select `manifest.json`.
3. Open any Zoho Creator form and use the floating **⚡ Fill Sample** bar, the per-field **⚡ Fill** buttons, the toolbar icon, or `Alt + Shift + F`.

## Packaging & Publishing
Run the packaging script to generate `dist/zc-sample-filler-firefox-v1.0.0.zip`:
```powershell
.\package.ps1
```
Then upload the generated `.zip` to **[addons.mozilla.org (AMO) Developer Hub](https://addons.mozilla.org/developers/)** (update `browser_specific_settings.gecko.id` in `manifest.json` to your own email/domain ID before submitting).
