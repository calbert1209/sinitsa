# Sinitsa

An Obsidian plugin that provides custom **Base Views** to display random or static samples of items from your bases, complete with image support and score adjustment controls.

## Features

This plugin registers three custom Base Views:

### 1. Random Sample View
* **Seeded Shuffle:** Deterministically selects a random sample of notes/items from the bases query based on a per-view seed.
* **Interactive Shuffle:** Click the **Shuffle** button (represented by a dice icon) to generate a new seed and retrieve a fresh random set of items.
* **Hint Carousel:** Interactively cycles through up to three properties (Hint 1, Hint 2, and Hint 3). Supports rendering local images (paths starting with `images/` mapped via app vault resources) directly in the card.
* **Score Adjuster:** A footer control panel containing adjustments (`-5`, `-1`, `+1`, `+5`) that directly edits the frontmatter `score` field of the item's markdown file (clamped between `0` and `100`, defaulting to `0`).
* **Navigation:** Click or press Enter/Space on items to open the note/file (supports modifier keys to open in a new tab).

### 2. Static Sample View
* **Static List:** Renders all items within the queried bases groups in order.
* **Hint Carousel:** Uses the same interactive hint carousel (Hint 1, Hint 2, and Hint 3) with local vault image support.
* **Score Panel & Navigation:** Provides the same note navigation and score adjustment footer as the Random Sample view.

### 3. Partial Reading View
* **Obfuscated Reading Card:** Shows an obfuscated readings sequence (revealing only a single character at a designated index from the answer) on one slide, and the full answer on the other. Use the left/right chevrons to switch slides. Supports local vault images (`images/`).
* **Seeded Shuffle:** Deterministically selects a random sample of items based on an independent per-view seed.
* **Interactive Shuffle:** Click the **Shuffle** button to update the seed and get a new random subset of notes.
* **Score Panel & Navigation:** Note navigation and score adjustments are fully supported.

---

## View Options

When configuring the views in a Base query, you can specify:

### For Random Sample & Static Sample Views:
* **Hint 1:** The primary property to show (defaults to `file.basename`).
* **Hint 2:** A secondary property (optional).
* **Hint 3:** A tertiary property (optional).
* **Count:** Slider controlling the number of random samples to display (from `1` to `20`, defaults to `5`; *Random Sample view only*).

### For Partial Reading View:
* **Answer:** The property containing the correct answer text (defaults to `file.basename`).
* **Readings:** Optional property containing a comma-separated list of segments (up to 4 segments are used; falls back to `-,-,-,-` when unset).
* **Revealed Char Index:** A dropdown selection (0, 1, 2, or 3) indicating which character index in the reading is revealed from the answer.
* **Count:** Slider controlling the number of random samples to display (from `1` to `20`, defaults to `5`).

---

## Development

### Installation

```bash
npm install
```

### Local Dev (Watch Mode)
Create a `.env` file in the project root (see `example.env`) containing your Obsidian vault's plugin directory:
```env
OUTPUT_DIR=/path/to/your/vault/.obsidian/plugins/calbert-sinitsa
```

Start the build process in watch mode:
```bash
npm run dev
```
Whenever files change, esbuild rebuilds into `./dist` (`main.js`, `manifest.json`, `styles.css`) and copies them to `OUTPUT_DIR` when configured in `.env`.

### Production Build

To typecheck and compile a production-ready build (outputs to `./dist`):
```bash
npm run build
```

### Android Deployment

To build and push the compiled artifacts (`main.js`, `manifest.json`, `styles.css`) to an Android device over ADB, set `ADB_DEST_DIR` in `.env` and run:
```bash
./scripts/deploy-android.sh
```

### Typechecking & Testing
Run TypeScript typechecking:
```bash
npm run typecheck
```

Run unit and component tests with Vitest (single pass):
```bash
npm run test
```

Run tests in watch mode:
```bash
npm run test:watch
```

Run unit tests with coverage:
```bash
npm run test:coverage
```