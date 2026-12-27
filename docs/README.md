# Docs

This folder contains documentation for **100BeautiesLab. Creations DB (Web)**.

## For viewers

- Viewer guide (JP): `viewer-guide.md`
- Pseudo API / UI entry point (repo paths):
  - Top (landing): `index.html`
  - UI: `pages/characters.html`
  - API: `/api/v1/*`, `/pages/v1/*`, `/svc/v1/*`

## For contributors / editors

- DB update guidelines (JP): `db-update-guidelines.md`
- Schema / meta field processing (JP): `schema-meta-processing.md`
- API / SW technical note (JP): `api-sw-spec.md`
- Wrapper summary registry note (JP): `wrapper-summary-registry.md`
- Implementation playbook (JP): `implementation-playbook.md`
- **Fork sync (JP)**: `fork-sync.md` — 下流 `JsonCharacterDB-Framework` / `RadianNs_SecondaryWorksDB` への波及と、上流としての責務
- Third-party policy (JP): `third-party-policy.md`
- **VRM / MP4 compression (JP)**: `media-compression.md` — 公開サイトの容量を守るため、VRM・動画を追加・差し替えるたびに行う軽量化の手順
- **pkg/ client libraries (JP)**: `pkg-client-libraries.md` — サブモジュール向けクライアントパッケージ（Node.js / Python / C# / Cloudflare Workers / MCP）の設計・使い方

Session-added references:

- Work / DB catalog meta (`CreationWorks`, `Databases.#DB_*`) and `$MetaType`: `schema-meta-processing.md`
- Day / Era / StoryEra wrapper registry and summary generation: `wrapper-summary-registry.md`
- Session-wide implementation rules and decision order: `implementation-playbook.md`

## English

- Technical README (EN): `readme.en.md`
- Creation works guidelines (EN, canonical): see `../guideline.en.md`
