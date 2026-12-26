# Nebenkosten-Prüfer (Germany Utility Bill Auditor)

> **Region-specific tool (`DE` — Germany)** · `v001 · Beta`

A 100% local, offline-ready utility bill (*Nebenkostenabrechnung* / *Betriebskostenabrechnung*) auditor for tenants in Germany. Checks statutory deadlines under **§ 556 BGB** and flags non-transferable operating costs under **BetrKV / TKG**, then drafts an editable formal German **Widerspruch** objection letter.

- **Live Web App**: https://peterkuo.github.io/de-nebenkosten-check/
- **Public App Directory**: https://peterkuo.github.io/webApps/

## Features

- **12-Month Statutory Deadline Check (§ 556(3) BGB)**: Verifies whether the landlord delivered the bill within 12 months after the billing period ended (including § 193 BGB weekend shift) and shows the tenant's 12-month objection deadline.
- **BetrKV & TKG Cost Line-Item Auditor**: Auto-classifies line items (e.g., *Hausverwaltung*, *Reparaturen*, *Instandhaltungsrücklage*, *Leerstand*, post-07/2024 *Kabel-TV*, *Sonstige Betriebskosten* § 2 Nr. 17) with exact legal citations and calculates the adjusted balance.
- **Formal Widerspruch Letter Draft**: Generates an editable German objection letter quoting applicable BGB/BetrKV paragraphs and asserting *Belegeinsicht* (§ 259 BGB) and *Vorbehalt der Rückforderung* (§ 812 BGB). Copy to clipboard or download as `.txt`.
- **Languages (`de` / `en`)**: Region-locked `(A)` tool providing German (`de`) and English (`en`) UI, with unsupported browser locales falling back to English.
- **Privacy & Offline Use**: Zero server uploads, zero external runtime dependencies. Save as a standalone single-file HTML via `Ctrl+S` / `⌘S` or **? → Download offline HTML**.

## Legal Disclaimer

This tool provides local orientation only and does not constitute formal legal or tax advice. Legal basis: German BGB (§ 556, § 193, § 259, § 812), BetrKV (§ 1(2), § 2), HeizKV, and TKG (end of cable TV *Nebenkostenprivileg* on 01.07.2024).

## Page Views

On the official site, [GoatCounter](https://www.goatcounter.com/help/privacy) counts online page visits under the fixed path `/de-nebenkosten-check/`. It excludes URL parameters, fragments, user input, and actions. Local previews, offline launches, and downloaded HTML files skip counting.

## Development

Use Node.js 22.15+ or 24+ and Git. Run from the project root:

```sh
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## Author and License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they’ll bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [Handoff](docs/HANDOFF.md)
