# Changelog

## [1.1.0] - 2026-12-03
### Added
- **Field Lock (`🔒` / `🔓`)**: Per-field lock button next to `⚡ Fill` and `.*`. Locked fields are preserved and skipped during both **Fill Sample** and **Clear**.

## [1.0.1] - 2026-12-03
### Changed
- Restricted `host_permissions` and `content_scripts` strictly to Zoho Creator domains (`creator.zoho.*`, `creatorapp.zoho.*`, `*.zohocreatorportal.*`, `creatorapp.zohopublic.*`) so it no longer runs on other Zoho apps (Mail, CRM, Books, Desk, etc.).
- Added `isZohoCreatorFormContext()` so the extension only activates on Zoho Creator **Forms** (and automatically hides its UI when navigating to Reports, Pages, or Dashboards).

## [1.0.0] - 2026-11-30
### Added
- Firefox Manifest V3 browser extension with zero external JS dependencies (pure Vanilla JS, HTML, CSS).
- One-click **Fill Sample Data** and **Clear** actions via toolbar popup, floating in-page bar, and `Alt + Shift + F` shortcut.
- **Field-Level Mode**: Per-field `⚡ Fill` button and linked `.*` inline regex editor popover.
- **Zoho Creator 6 Support**: Handles standard inputs, Lookups/Select2/Lyte dropdowns, Subforms (1–3 auto-added rows), composite Name/Address fields, `on user input` 2-pass conditional cascades, and SPA `#Form:` hash navigation.
- **Country-Code-Aware Mobile Numbers**: Detects dial-code selectors (`+91`, `+1`, `+44`, `+971`, etc.) and generates valid national numbers.
- **Required Fields Only (`*`)**, **Test Modes** (`Realistic`, `Minimal`, `Boundary`), and **Locales** (`US`, `IN`, `UK`).
- `package.ps1` script to build a clean `.zip` bundle for Firefox Add-ons (AMO).
