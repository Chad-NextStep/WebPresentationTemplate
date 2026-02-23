// ===========================================
// SLIDE TRANSITION CONFIG
// ===========================================
// Edit this file to configure transitions, groups, links, and callbacks.
// No need to touch presentation.js for most presentation changes.
//
// AVAILABLE TRANSITIONS:
// ----------------------
// logoShrink    — Hero logo shrinks from center to corner position
// logoExpand    — Corner logo expands back to hero center position
// alvaro        — Futuristic diagonal panels close inward, then open to reveal next slide
// wipe          — Left-to-right clip-path wipe with shimmer effect
// crossfade     — Current slide fades out to reveal next slide underneath (z-index layered)
// dissolve      — Opacity dissolve (similar to crossfade but different timing)
// hartzet       — Slide-in from right with bounce effect on content
// boxSlide      — Vertical slide transition on content box only (background stays)
// pageTurn      — 3D page turn with fold/shadow (best for book-like content)
// cube          — 3D cube rotation between slides
// circleExpand  — Circle expands from center to fill screen, revealing next slide
// flip          — Horizontal flip transition between slides

const SlideConfig = {
    // -----------------------------------------
    // TRANSITIONS
    // -----------------------------------------
    // Keys use slide IDs: 'from→to' for one-way, 'a↔b' for bidirectional
    // Values are transition handler names (see list above)
    //
    // Example one-way:     'slide-1→slide-2': 'wipe',
    // Example bidirectional: 'slide-3↔slide-4': 'alvaro',
    transitions: {
        'slide-1→slide-2': 'wipe',
        'slide-2→slide-3': 'crossfade',
        'slide-3→slide-4': 'hartzet',
        // Slides 4→5 use the default transition (no entry needed)
    },

    // -----------------------------------------
    // SLIDE GROUPS
    // -----------------------------------------
    // Groups of slides that share a transition when navigating between them.
    // Useful for sequences like book pages or multi-part sections.
    //
    // Example:
    //   book: ['slide-5', 'slide-6', 'slide-7', 'slide-8'],
    groups: {
        // Add your groups here
    },

    // -----------------------------------------
    // GROUP TRANSITIONS
    // -----------------------------------------
    // Define what transition to use within each group (forward navigation).
    //
    // Example:
    //   book: 'pageTurn',
    groupTransitions: {
        // Add your group transitions here
    },

    // -----------------------------------------
    // SLIDE LINKS
    // -----------------------------------------
    // Clicking foreground content on these slides opens the URL in a new tab
    // and auto-advances to the next slide.
    //
    // Example:
    //   'slide-3': 'https://example.com',
    slideLinks: {
        // Add your slide links here
    },

    // -----------------------------------------
    // LIFECYCLE CALLBACKS
    // -----------------------------------------
    // Called during slide transitions. Use for custom behaviors like
    // playing/pausing video, starting animations, tracking analytics, etc.
    //
    // onSlideEnter(slideId)          — called when arriving at a slide
    // onSlideLeave(fromId, toId)     — called when leaving a slide

    // onSlideEnter(slideId) {
    //     // Example: play a video when entering slide-3
    //     if (slideId === 'slide-3') {
    //         document.querySelector('#slide-3 video')?.play();
    //     }
    // },

    // onSlideLeave(fromId, toId) {
    //     // Example: pause video when leaving slide-3
    //     if (fromId === 'slide-3') {
    //         const video = document.querySelector('#slide-3 video');
    //         if (video) { video.pause(); video.currentTime = 0; }
    //     }
    // },
};
