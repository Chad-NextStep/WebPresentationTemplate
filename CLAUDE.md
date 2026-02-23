# Presentation Framework - Developer Context

## Overview

A reusable HTML/CSS/JavaScript presentation framework with 11+ built-in slide transitions, offline support, preloading, and full keyboard/mouse/touch navigation. No frameworks required - pure vanilla JS.

Designed for **1920x1080** (16:9) presentations. Viewport forces `width=1920` and scales down on smaller screens.

## Quick Start

1. Edit `index.html` — add your slides as `<section class="slide" id="slide-N">` elements
2. Edit `js/slide-config.js` — configure transitions between slides
3. Add assets to `assets/images/` and `assets/video/` (camelCase filenames, no spaces)
4. Run `./build.sh` to update the service worker cache
5. Serve locally: `python3 -m http.server 8000`

## File Structure

```
├── index.html              # Main presentation HTML (slides + nav dots)
├── sw.js                   # Service worker for offline support (auto-generated)
├── build.sh                # Build script - scans assets, updates versions
├── cleanup-assets.sh       # Find and delete unreferenced assets
├── css/
│   └── presentation.css    # All styles, animations, and media queries
├── js/
│   ├── preloader.js        # Asset preloading and service worker registration
│   ├── slide-config.js     # Transition configuration (edit this for transitions)
│   └── presentation.js     # Navigation, transitions, and interactivity
├── assets/
│   ├── images/             # All images (camelCase filenames, no spaces)
│   └── video/              # Background videos (camelCase filenames)
├── CLAUDE.md               # This file (AI developer context)
├── README.md               # User-facing documentation
└── LICENSE                 # MIT License
```

## Adding Slides

### HTML Pattern

Each slide is a `<section>` with a unique 1-indexed ID:

```html
<section class="slide" id="slide-N">
    <div class="slide-background">
        <!-- Video, image, or gradient background -->
        <div class="gradient-bg gradient-blue-purple"></div>
    </div>
    <div class="slide-content">
        <!-- Your content here -->
    </div>
</section>
```

### Background Options

```html
<!-- Gradient -->
<div class="gradient-bg gradient-blue-purple"></div>

<!-- Video -->
<video class="video-bg" autoplay muted loop playsinline>
    <source src="assets/video/yourVideo.mp4" type="video/mp4">
</video>

<!-- Image -->
<img src="assets/images/yourImage.jpg" class="slide-bg-img">

<!-- Solid color -->
<div class="solid-black-bg"></div>
```

### Built-in Slide Classes

- `.slide-fullscreen-image` — centers content for full-bleed images
- `.slide-footer` — positions a logo in the top-right corner

### Nav Dots

Add one `<button>` per slide in the `<nav class="slide-nav">`:

```html
<button class="nav-dot" data-slide="N" aria-label="Slide N+1"></button>
```

`data-slide` is 0-indexed internally, but `aria-label` is 1-indexed for users.

## Slide Indexing (1-INDEXED)

Slide IDs use **1-based numbering** that matches URL hash bookmarks:
- `id="slide-1"` → URL: `#1`
- `id="slide-10"` → URL: `#10`

**When adding/removing slides, renumber all subsequent slide IDs** to maintain this mapping. See "Adding/Removing Slides" section below.

## Configuring Transitions

Edit `js/slide-config.js`:

```javascript
const SlideConfig = {
    transitions: {
        'slide-1→slide-2': 'wipe',           // One-way
        'slide-3↔slide-4': 'alvaro',         // Bidirectional
    },
    groups: {
        book: ['slide-5', 'slide-6', 'slide-7'],
    },
    groupTransitions: {
        book: 'pageTurn',
    },
    slideLinks: {
        'slide-3': 'https://example.com',    // Opens URL on click
    },
};
```

### Available Transitions (11 types)

| Handler | Effect |
|---------|--------|
| `logoShrink` | Hero logo shrinks to corner position |
| `logoExpand` | Corner logo expands to hero position |
| `alvaro` | Futuristic diagonal panels close/open |
| `wipe` | Left-to-right clip-path wipe |
| `crossfade` | Fade out current to reveal next (z-index layered) |
| `dissolve` | Opacity dissolve |
| `hartzet` | Slide-in from right with bounce |
| `boxSlide` | Vertical slide on content box only |
| `pageTurn` | 3D page turn with fold/shadow |
| `cube` | 3D cube rotation |
| `circleExpand` | Circle expands from center to fill screen |

### Lifecycle Callbacks

Add to `slide-config.js` for custom behaviors:

```javascript
const SlideConfig = {
    // ... transitions, groups, etc.

    onSlideEnter(slideId) {
        if (slideId === 'slide-3') {
            document.querySelector('#slide-3 video')?.play();
        }
    },

    onSlideLeave(fromId, toId) {
        if (fromId === 'slide-3') {
            document.querySelector('#slide-3 video')?.pause();
        }
    },
};
```

### Adding a Custom Transition

1. Add handler in `presentation.js` `transitionHandlers` object:
   ```javascript
   myTransition: (index) => playMyTransition(index),
   ```

2. Create `playMyTransition(index)` that calls `performSlideChange(index)` when ready.

3. Reference it in `slide-config.js`:
   ```javascript
   'slide-X→slide-Y': 'myTransition',
   ```

## Navigation

| Input | Action |
|-------|--------|
| Arrow keys, Space, PageUp/Down | Navigate forward/back |
| Home / End | Jump to first/last slide |
| Type number + Enter | Jump to slide N (within 3 seconds) |
| Mouse wheel | Scroll to navigate |
| Click left third | Previous slide |
| Click right two-thirds | Next slide |
| Nav dots (right edge) | Jump to any slide |
| URL hash (e.g., `#5`) | Deep link to slide 5 |

## Adding/Removing Slides (REQUIRES RENUMBERING)

When adding or removing slides, **renumber all subsequent slide IDs** so `id="slide-N"` always matches bookmark `#N`.

### CRITICAL: Use Word-Boundary-Safe Patterns

When renumbering with sed or search/replace:
- `s/slide-1"/slide-2"/` — safe, matches exact `slide-1"`
- `s/slide-1/slide-2/` — UNSAFE, also matches `slide-10`, `slide-11`, etc.

### Files to update when inserting a slide:
- `index.html` — insert slide HTML, renumber subsequent IDs, add nav dot
- `js/slide-config.js` — update transition keys and group arrays
- `css/presentation.css` — update any `#slide-N` selectors

## Preloader

Shows a loading screen while preloading all `<img>` and `<video>` elements from the DOM. Video timeout: 10 seconds per video.

## Offline Support (Service Worker)

After first load, the presentation works offline.

**Updating the cache:** Run `./build.sh` after adding/removing assets. It regenerates `sw.js` with the full asset list and bumps version numbers.

## Build Script

```bash
./build.sh
```

Scans `assets/images/` and `assets/video/`, regenerates `sw.js`, and bumps `?v=N` query strings in `index.html`.

## Cleanup Script

```bash
./cleanup-assets.sh           # List unused assets
./cleanup-assets.sh --delete  # Delete unused assets
```

Always run `./build.sh` after deleting assets.

## CSS Architecture

### Brand Colors (CSS Variables)
```css
--primary-blue: #4084ef;
--cyan: #00aeef;
--blue: #2b47da;
--purple: #5438d4;
--magenta: #c41ead;
```

### Key Framework Classes
- `.slide` — base slide container
- `.slide.active` — currently visible slide
- `.slide-background` — video/image/gradient background layer
- `.slide-content` — foreground content layer
- `.video-bg` — full-cover video backgrounds
- `.slide-fullscreen-image` — full-slide image layout
- `.slide-footer` — top-right corner logo
- `.gradient-bg` — gradient background base class

### Built-in Gradient Classes
- `.gradient-blue-purple`
- `.gradient-dark`
- `.gradient-cyan-blue`
- `.gradient-purple-magenta`

## Asset Naming Convention

All asset filenames must use **camelCase with NO SPACES**:
- `arrowRight.png`, `page1.png`, `myVideo.mp4`
- NOT: `Arrow Right.png`, `Page 1.png`

## Browser Support

Modern browsers (Chrome, Firefox, Safari, Edge). Uses CSS Grid, Flexbox, Custom Properties, 3D Transforms, `clip-path`, Viewport units, and the Web Animations API.

## External Dependencies

- Google Fonts: Bitter, Open Sans (loaded via CSS)
- No JavaScript frameworks

## License

Copyright (c) 2026 NextStep Product Solutions. MIT License. See `LICENSE` file.
