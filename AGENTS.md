# Obsidian community plugin (Sinitsa)

## Project overview

- Target: Obsidian Community Plugin (TypeScript → bundled JavaScript) extending Obsidian Bases.
- Entry point: `src/main.ts` compiled to `dist/main.js` and loaded by Obsidian.
- Required release artifacts: `main.js`, `manifest.json`, and `styles.css`.

## Environment & tooling

- Node.js: `.nvmrc` specifies `24.18.0` (Node 18+ compatible).
- **Package manager: npm** (`package.json` defines npm scripts and dependencies).
- **Bundler: esbuild** (using `scripts/esbuild.config.mjs`).
  - In development watch mode (`npm run dev`), esbuild compiles output to `./dist` and copies it to `OUTPUT_DIR` from `.env` when configured (`copyToVaultPlugin`).
  - In production build (`npm run build`), `tsc -noEmit -skipLibCheck` runs first, then esbuild compiles minified output to `./dist` (without copying to the dev vault).
- **Test runner: Vitest** (configured in `vitest.config.mts` with `happy-dom`, `@testing-library/preact`, and an `obsidian` alias to `test/mocks/obsidian.ts`).
- Types: `obsidian` type definitions.

### Install

```bash
npm install
```

### Dev (watch mode with vault sync)

```bash
npm run dev
```

### Production build

```bash
npm run build
```

### Run Tests

```bash
npm run test          # Single-pass Vitest run
npm run test:watch    # Interactive watch mode
npm run test:coverage # Run with v8 coverage report
```

### Typecheck

```bash
npm run typecheck
```

### Android Deploy (via ADB)

Set `ADB_DEST_DIR` in `.env` (see `example.env`), then run:

```bash
./scripts/deploy-android.sh
```

---

## File & folder conventions

- **Organize code into multiple files**: Split functionality across separate modules rather than putting everything in `main.ts`.
- Source lives in `src/`.
- **Actual file structure**:
  ```
  src/
    main.ts                   # Plugin entry point (registers Random Sample, Static Sample, Partial Reading views, and commands)
    BaseSinitsaView.ts        # Abstract base class extending BasesView (metadataCache score read, frontmatter write, entry helpers, weighted/uniform sampling, onunload, shuffle/concurrency guards)
    commands.ts               # Registers Obsidian palette commands (shuffle, next/prev hint, reveal answer) via SinitsaEvent
    events.ts                 # Shared DOM custom event names (SinitsaEvent) for decoupled commands and components
    store.ts                  # Per-view-instance Preact signal factory (createItemsSignal, createViewMetaSignal) and slide/item types
    utils.ts                  # Shared helpers (resolveSlide, resolveHintValue, parseScore)
    App.tsx                   # Main Preact apps for views
    components/               # Shared components (Carousel, SlideContent, ScoreControl, Header, ObfuscatedReading)
    Icons/                    # Custom SVG Icons (Dice, Chevrons, Eye/EyeOff, ExternalLink, ImageOff, etc.)
    RandomSampleView/         # View logic for Random Sample View
    StaticSampleView/         # View logic for Static Sample View
    RandomPartialView/        # View logic for Partial Reading View
    ViewOption/               # Defines configuration options (Hint 1/2/3, Limit, Count slider, Answer, Readings, Revealed character, Score options, Prefer low scores)
    randomIndices/            # Seeds and generates deterministic uniform and weighted random indices
    styles/                   # Modular CSS files (index.css entry bundled by esbuild into dist/styles.css; uses sinitsa-* prefix and Obsidian design tokens)
    static/                   # Contains static assets (manifest.json) copied to build dist
    **/*.test.ts(x)           # Colocated Vitest unit and component tests
  test/
    setup.ts                  # Preact Testing Library cleanup, Obsidian DOM helpers, and mock reset
    mocks/obsidian.ts         # Shared runtime stub for obsidian (BasesView, Plugin, Keymap, TFile)
    factories.ts              # Reusable mock factories for App, BasesEntry, BasesViewConfig, and SettingsStore
  versions.json               # Obsidian plugin version compatibility map (maintained by scripts/version-bump.mjs)
  ```
- **Do not commit build artifacts**: Never commit `node_modules/`, `dist/`, or other generated files to version control.
- Generated output should be placed in `dist/`. Release artifacts must end up at the top level of the plugin folder in the vault (`main.js`, `manifest.json`, `styles.css`).

---

## Manifest rules (`src/static/manifest.json`)

- Must include:  
  - `id` (plugin ID, must be `calbert-sinitsa`)  
  - `name` (`Sinitsa`)  
  - `version` (Semantic Versioning `x.y.z`)  
  - `minAppVersion` (`1.10.0` or higher for Obsidian Bases API)  
  - `description`  
  - `isDesktopOnly` (boolean)
- Never change `id` after release.

---

## Testing

- **Automated tests**: Run `npm run test` (colocated `src/**/*.test.ts(x)` with `test/mocks/obsidian.ts`).
- **Manual install for testing**: copy `main.js`, `manifest.json`, and `styles.css` to:
  ```
  <Vault>/.obsidian/plugins/calbert-sinitsa/
  ```
  *(Automated in dev watch mode via `.env` `OUTPUT_DIR` setup).*
- Reload Obsidian and enable the plugin in **Settings → Community plugins**.

---

## Views & settings

- **Bases Views:** Registered via `this.registerBasesView(...)`. All views extend `BaseSinitsaView` (`src/BaseSinitsaView.ts`).
- **Settings Store:** Loaded/saved asynchronously via `this.loadData()` and `this.saveData()`. Marked using TypeScript definite assignment modifier: `settings!: SinitsaPluginSettings;`.

---

## Coding conventions

- TypeScript configured with `"noImplicitAny": true`, `"strictNullChecks": true`, and `"jsx": "react-jsx"` (`"jsxImportSource": "preact"`).
- Preact component return types should use standard `JSX.Element` imported from `"preact"`.
- Use relative imports (`../`) instead of `src/` prefix imports.
- Prefer `async/await` over promise chains; handle errors gracefully.

---

## Agent do/don't

**Do**
- Put static files (`manifest.json`) inside `src/static/`, and modular CSS files (`sinitsa-*` prefix, Obsidian design tokens) inside `src/styles/`.
- Ensure new dependencies are mobile-friendly and bundle-compatible.
- Run tests (`npm run test`) to verify changes to core functions.
- Run typecheck (`npm run typecheck`) to ensure clean compilation.

**Don't**
- Hardcode vault paths. Use environment variables via `.env`.
- Use `preact/src/jsx` import. Instead, use `"preact"`.
