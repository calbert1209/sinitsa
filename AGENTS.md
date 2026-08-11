# Obsidian community plugin (Sinitsa)

## Project overview

- Target: Obsidian Community Plugin (TypeScript → bundled JavaScript) extending Obsidian Bases.
- Entry point: `src/main.ts` compiled to `dist/main.js` and loaded by Obsidian.
- Required release artifacts: `main.js`, `manifest.json`, and `styles.css`.

## Environment & tooling

- Node.js: Current LTS (Node 18+).
- **Package manager: npm** (`package.json` defines npm scripts and dependencies).
- **Bundler: esbuild** (using `scripts/esbuild.config.mjs`).
  - In development watch mode (`npm run dev`), esbuild compiles output to `./dist` and copies it to the dev vault plugin directory specified by `OUTPUT_DIR` in the `.env` file.
  - In production build (`npm run build`), esbuild compiles output to `./dist` (without copying to the dev vault).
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
npm run test
```

---

## File & folder conventions

- **Organize code into multiple files**: Split functionality across separate modules rather than putting everything in `main.ts`.
- Source lives in `src/`.
- **Actual file structure**:
  ```
  src/
    main.ts                   # Plugin entry point (registers Random Sample, Static Sample, and Partial Reading views)
    store.ts                  # State management using Preact signals
    App.tsx                   # Main Preact apps for views
    components/               # Shared components (Carousel, ScoreControl, Header, ObfuscatedReading)
    Icons/                    # Custom SVG Icons (Dice, Chevrons, etc.)
    RandomSampleView/         # View logic and components for Random Sample View
    StaticSampleView/         # View logic and components for Static Sample View
    RandomPartialView/        # View logic for Partial Reading View
    ViewOption/               # Defines configuration options (Hint 1/2/3, Count slider, readings, index)
    randomIndices/            # Seeds and generates deterministic random indices
    static/                   # Contains static assets (manifest.json, styles.css) copied to build dist
  ```
- **Do not commit build artifacts**: Never commit `node_modules/`, `dist/`, or other generated files to version control.
- Generated output should be placed in `dist/`. Release artifacts must end up at the top level of the plugin folder in the vault (`main.js`, `manifest.json`, `styles.css`).

---

## Manifest rules (`src/static/manifest.json`)

- Must include:  
  - `id` (plugin ID, must be `calbert-sinitsa`)  
  - `name` (`Sinitsa`)  
  - `version` (Semantic Versioning `x.y.z`)  
  - `minAppVersion`  
  - `description`  
  - `isDesktopOnly` (boolean)
- Never change `id` after release.

---

## Testing

- Manual install for testing: copy `main.js`, `manifest.json`, and `styles.css` to:
  ```
  <Vault>/.obsidian/plugins/calbert-sinitsa/
  ```
  *(Automated in dev watch mode via `.env` `OUTPUT_DIR` setup).*
- Reload Obsidian and enable the plugin in **Settings → Community plugins**.

---

## Views & settings

- **Bases Views:** Registered via `this.registerBasesView(...)`.
- **Settings Store:** Loaded/saved asynchronously via `this.loadData()` and `this.saveData()`. Marked using TypeScript definite assignment modifier: `settings!: SinitsaPluginSettings;`.

---

## Coding conventions

- TypeScript with `"strict": true` and `"noImplicitAny": true`.
- Preact component return types should use standard `JSX.Element` imported from `"preact"`.
- Use relative imports (`../`) instead of `src/` prefix imports.
- Prefer `async/await` over promise chains; handle errors gracefully.

---

## Agent do/don't

**Do**
- Put static files (`manifest.json`, `styles.css`) inside `src/static/`.
- Ensure new dependencies are mobile-friendly and bundle-compatible.
- Run tests (`npm run test`) to verify changes to core functions.
- Run typecheck (`npm run typecheck`) to ensure clean compilation.

**Don't**
- Hardcode vault paths. Use environment variables via `.env`.
- Use `preact/src/jsx` import. Instead, use `"preact"`.
