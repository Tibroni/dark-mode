# Dark Mode Browser Extension

A fast, universal, Dark Mode browser extension built for Google Chrome, Brave, and Chromium-based browsers (Manifest V3).

The extension converts any web page you visit into a clean, high-contrast dark mode. It operates on universal HTML5 semantics, ARIA roles, and dynamic contrast heuristics without relying on hardcoded site-specific selectors.

---

## Key Features

- **Instant Application**: Injects baseline CSS the exact millisecond dark mode is enabled, eliminating white flash glare.
- **Universal Framework Compatibility**: Works out-of-the-box on React, Next.js, Remix, Vue, Nuxt, Svelte, Angular, HTMX, Tailwind CSS, Web Components, and raw HTML5.
- **Product Photography Isolation**: Intelligently distinguishes product photos (gadgets, e-commerce imagery, cards) from vector brand logos, ensuring images render crisp, sharp, and un-inverted.
- **Full-Card Overlay Protection**: Preserves 100% transparency for interactive full-card overlay buttons (`BlockLinkModal`, `stretched-link`, `cardTrigger`), ensuring card photography, headings, descriptions, and icons underneath remain fully visible.
- **High-Contrast Dark Palette**: Applies tailored `#121212` (page canvas) and `#1c1c24` (cards/containers) backgrounds paired with crisp `#e2e8f0` white text.
- **60fps Performance**: Features a frame-aware debounced `MutationObserver` and `IntersectionObserver` that processes dynamic DOM mounts without main-thread blocking or UI lag.
- **Developer & Technical Docs Support**: Renders code blocks (`pre`, `code`), markdown tables, and syntax highlighters (Prism, Highlight.js, Monaco) in dark themes with high-contrast text.

---

## 🏗 Project Architecture

```
dark-mode/
├── README.md             # Project documentation and architectural overview
├── manifest.json         # Chrome Extension Manifest V3 configuration
├── background.js        # Service Worker (tab state & background permissions)
├── content.js           # Content Script Entry Point Orchestrator
├── CHROMEWEBSTORE.md    # Web Store listing metadata & privacy justifications
├── popup/               # Extension Popup User Interface
│   ├── popup.html       # Toggle switch modal layout
│   ├── popup.css        # Glassmorphic dark styling for popup UI
│   └── popup.js         # Tab messaging and toggle state handler
├── icons/               # Extension branding icons
│   ├── icon-16.png
│   ├── icon-48.png
│   └── icon-128.png
└── src/                 # Modular Dark Mode Engine
    ├── constants.js     # Shared MV3 scope variables and constants
    ├── utils.js         # Color parsing (RGB/HSL/Hex), contrast calculations, domain helpers
    ├── domHelpers.js    # Recursive DOM tree traversal, Shadow DOM penetration, logo detection
    ├── styleEngine.js   # Dynamic CSS injector, variable scanner, element classifier
    └── observer.js      # Frame-aware MutationObserver & IntersectionObserver
```

---

## 🔬 How It Works: The 4-Layer Engine

```mermaid
flowchart TD
    A["User Toggles Dark Mode ON"] --> B["Layer 1: Instant Baseline CSS Injection (0ms)"]
    B --> C["Layer 2: Fast CSS Custom Variable Engine (<1ms)"]
    C --> D["Layer 3: Recursive DOM Tree Classifier & Style Processor"]
    D --> E["Layer 4: Debounced Frame-Aware Mutation Observer"]
```

### Layer 1: Instant Baseline CSS Injection (`injectDefaultStyle`)

Applies baseline CSS rules to `html`, `body`, form controls (`input`, `textarea`, `select`, `button`), navigation bars, card titles, footers, and code blocks instantly upon execution to prevent light mode flashes.

### Layer 2: Fast CSS Custom Variable Engine (`overrideCssVariables`)

Scans `:root` (`html`), `body`, `<section>`, `<main>`, `<article>`, and component containers to override light CSS variables (`--bg`, `--color`, `--surface`, `--primary`) in under 1ms.

### Layer 3: Recursive DOM Tree Classifier (`processElements`)

Recursively traverses document trees, custom web components (`shadowRoot`), and same-origin `iframe` documents. Converts neutral light backgrounds to `#1c1c24` and dark text (`textBrightness < 180`) to `#e2e8f0` white.

### Layer 4: Frame-Aware Mutation Observer (`startObserver`)

Batches dynamic DOM additions and attribute modifications using `requestAnimationFrame` debouncing to guarantee 60fps performance during continuous client-side rendering (e.g. YouTube, Twitter/X, Reddit, Gmail).

---

## 🚀 Installation & Usage

1. Clone or download this repository.
2. Open Google Chrome (or Brave / Edge / Chromium browser).
3. Navigate to `chrome://extensions/`.
4. Enable **Developer mode** in the top-right corner.
5. Click **Load unpacked** and select the `dark-mode` directory.
6. Click the extension icon in your toolbar to toggle Dark Mode **ON** or **OFF** on any site!

---

## 🛡 Privacy & Permissions

- **No Data Collection**: The extension operates 100% locally inside your browser. No user data, URLs, or browsing history are logged or transmitted.
- **Narrowed Host Permissions**: Operates safely on `http://` and `https://` schemes with built-in scheme validation to prevent host permission warnings on internal pages (e.g., `chrome://newtab/`).
