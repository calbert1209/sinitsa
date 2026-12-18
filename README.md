# Sinitsa

An Obsidian plugin that provides custom **Base Views** to display random or static samples of items from your bases, complete with image support and score adjustment controls.

## Features

This plugin registers three custom Base Views:

### 1. Random Sample View
* **Seeded Shuffle:** Deterministically selects a random sample of notes/items from the bases query based on an independent per-view seed.
* **Weighted Sampling (Optional):** Enable **Prefer low scores** in View Options to sample lower-scored items more frequently (weighted by `max - score + 1`, off by default).
* **Interactive Shuffle & Context:** Sticky header displays `Showing N of M` and a **Shuffle** button (dice icon) to generate a new seed and reset cards to their first slide.
* **Flip-to-Advance Hint Carousel:** Click/tap the card body (or press `Enter` / `Space` / `←` / `→`) to cycle through up to three configured properties (Hint 1–3). Displays the active property label, `N / M` position indicator, and clickable dots; chevrons hide automatically when there is 0 or 1 slide.
* **Rich & Image Rendering:** Supports vault image paths, `[[wikilinks]]`, `![[embeds]]`, `http(s)` image URLs, missing-image placeholders, and native Bases values (links, lists, dates).
* **Open Note:** Click the open-note icon button (`↗`) on any card, or `Cmd/Ctrl`-click the card body to open the note in a new tab.
* **Configurable Score Adjuster:** A footer control panel with four adjustable step buttons (default `-5`, `-1`, `+1`, `+5`), a progress bar, and a pulse animation when updated. Edits the configured frontmatter property directly (clamped to `[min, max]`, default `0`–`100`) and shows a Notice on write failure.

### 2. Static Sample View
* **Static List:** Renders items within the queried bases groups in order, with an optional **Limit (0 = all)** view option.
* **Hint Carousel & Rich Rendering:** Uses the same flip-to-advance hint carousel, image handling, and native Bases value rendering.
* **Score Panel & Open Note:** Provides the same open-note button, `Cmd/Ctrl`-click navigation, and configurable score adjustment footer.

### 3. Partial Reading View
* **Segmented Readings & Reveal Toggle:** Displays readings as separate chips with the revealed character's chip highlighted, plus a **Show answer** / **Hide answer** toggle button (or click/press `Space`/`←`/`→` on the card body).
* **Seeded Shuffle & Weighted Sampling:** Deterministically selects a random sample of items based on an independent per-view seed, with optional **Prefer low scores** weighting.
* **Score Panel & Open Note:** Supports the dedicated open-note button, `Cmd/Ctrl`-click new-tab navigation, and configurable score adjustments.

---

## Commands & Hotkeys

Sinitsa registers four commands in the Obsidian Command Palette (bindable to custom hotkeys in **Settings → Hotkeys**), active whenever a Sinitsa view is present:

* **Shuffle current Sinitsa view:** Generates a new seed for the active view and refreshes the sample.
* **Next hint:** Advances the focused card (or first card) to the next slide.
* **Previous hint:** Moves the focused card (or first card) to the previous slide.
* **Reveal answer:** Toggles the answer in Partial Reading (or advances in a carousel).

---

## View Options

When configuring a Sinitsa view in a Base query, you can specify:

### For Random Sample & Static Sample Views:
* **Hint 1:** The primary property to show (defaults to `file.basename`).
* **Hint 2:** A secondary property (optional).
* **Hint 3:** A tertiary property (optional).
* **Limit (0 = all):** Maximum number of items to display in Static Sample view (`0` shows all).
* **Count:** Slider controlling the number of random samples to display (`1` to `50`, defaults to `5`; *Random Sample view only*).

### For Partial Reading View:
* **Answer:** The property containing the correct answer text (defaults to `file.basename`).
* **Readings:** Optional property containing a comma-separated list of segments (up to 4 segments are used; falls back to `-,-,-,-` when unset).
* **Revealed character:** A dropdown (`1st`, `2nd`, `3rd`, `4th`) indicating which segment's character is revealed from the answer.
* **Count:** Slider controlling the number of random samples to display (`1` to `50`, defaults to `5`).

### Shared Score, Card & Sampling Options:
* **Score property:** Frontmatter property name to read/write (defaults to `score`).
* **Score min / Score max:** Numeric range bounds for clamping scores (defaults to `0` and `100`).
* **Small step / Large step:** Step sizes for the inner and outer score adjustment buttons (defaults to `1` and `5`).
* **Card size:** `Compact` (default) or `Large` (enforces full image height on text cards).
* **Prefer low scores:** Toggle to weight random sampling toward lower-scored notes (off by default; *Random Sample & Partial Reading views*).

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