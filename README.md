# Every Universe Says I Love You

An interactive 3D love message made with HTML, CSS, JavaScript, and Three.js. Thousands of “I love you” phrases in different languages move through a sequence of scenes before forming a personalized message.

![Opening screen with multilingual text particles](screenshots/opening-screen.png)

## Contents

- [Project overview](#project-overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [How it works](#how-it-works)
- [Run locally](#run-locally)
- [Usage and controls](#usage-and-controls)
- [Customization](#customization)
- [Project structure](#project-structure)
- [Technologies](#technologies)
- [Deployment](#deployment)
- [Browser support and troubleshooting](#browser-support-and-troubleshooting)
- [Known limitations](#known-limitations)
- [Credits and license](#credits-and-license)

## Project overview

The page begins with a field of phrases saying “I love you” in more than 100 languages. After the visitor enters a name, animated particles transition through a star field, heart, galaxy, rose, and personalized closing message.

The project is a single-page static website. The markup, styles, animation logic, and scene data are all in `index.html`; there is no build step or package installation.

## Features

- Thousands of animated text particles rendered as a 3D scene.
- Multilingual phrases displayed across the opening scene.
- Animated star, heart, galaxy, rose, name, and final-message scenes.
- A personalized name in the closing scenes.
- Pointer and touch gestures for rotating and interacting with the scene.
- Responsive particle count and rendering settings for smaller screens.
- Heartbeat sound effect during selected scenes, when browser audio is available.
- Static-site deployment; Three.js is loaded from a CDN.

## Screenshots

| Opening screen | Heart scene after entering a name |
| --- | --- |
| ![Opening screen](screenshots/opening-screen.png) | ![Personalized animated scene](screenshots/personalized-scene.png) |

| Galaxy scene |
| --- |
| ![Galaxy scene](screenshots/galaxy-scene.png) |

## How it works

1. The browser loads Three.js from the CDN.
2. The page draws the multilingual phrases into a texture atlas.
3. Three.js renders the phrases as instanced particles using custom shaders.
4. When a name is submitted, the scene transitions animate the particles into each shape.
5. Pointer and touch events rotate the group, scatter particles, or advance to the next scene.

## Run locally

You need a modern browser with WebGL enabled and an internet connection to load the Three.js CDN.

1. Open PowerShell in the project directory.
2. Start a local static server:

   ```powershell
   python -m http.server 4173
   ```

3. Visit [http://127.0.0.1:4173](http://127.0.0.1:4173).

You can also open the folder in VS Code and use the Live Server extension. A local server is recommended instead of opening the HTML file directly.

## Usage and controls

1. Enter a name (up to 16 characters) and select **Open it**. Leaving the field empty uses “You.”
2. Drag with a mouse or swipe with a finger to rotate the scene.
3. Tap or click to scatter the particles.
4. Double-tap or double-click to advance to the next scene.

The animation proceeds automatically. The final message remains on screen until the visitor advances the scene.

## Customization

All settings and behavior are in `index.html`.

- **Opening text and name input:** edit the `<form id="start">` markup.
- **Language phrases:** edit the `L` phrase list in the script.
- **Particle count:** adjust `N`, which uses a smaller count on touch-oriented or narrow screens.
- **Scene sequence and captions:** edit the `build()` function.
- **Colors and layout:** adjust the CSS rules in the `<style>` block and the scene color values.
- **Portfolio credit:** edit the link and label in the `#credit` element.
- **Browser tab icon:** replace `favicon.svg` and update its `<link rel="icon">` reference in `index.html` if you use another file.

## Project structure

```text
.
├── index.html
├── favicon.svg
├── README.md
└── screenshots/
    ├── galaxy-scene.png
    ├── opening-screen.png
    └── personalized-scene.png
```

## Technologies

- HTML5 and CSS3
- JavaScript
- SVG favicon
- [Three.js r128](https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js)
- WebGL for 3D rendering
- Canvas 2D API for text textures
- Web Audio API for the heartbeat effect

## Deployment

This is a static website. Deploy the project folder to a static host such as GitHub Pages, Vercel, Netlify, or Cloudflare Pages. Set the project root (the directory containing `index.html`) as the site root. No build command is required.

## Browser support and troubleshooting

Use an up-to-date version of Chrome, Edge, Firefox, or Safari with hardware acceleration and WebGL enabled.

### The scene is blank or Three.js does not load

- Check your internet connection; the page loads Three.js from Cloudflare's CDN.
- Confirm that WebGL is enabled and supported by your browser.
- Try a current browser version and reload the page.

### The animation is slow

Rendering performance depends on the device and browser. Close other graphics-heavy tabs, and lower `N` in `index.html` if needed.

### The heartbeat is not audible

Some browsers only allow audio after a user gesture, and some devices or browser settings may disable it. The animation does not depend on audio.

## Known limitations

- Requires an internet connection to load the Three.js CDN dependency.
- Audio availability depends on browser policies and device settings.
- There is no automated test suite or build process in this project.
- Rendering speed varies with device, browser, and WebGL support.

## Credits and license

Created by [Hazim](https://haxim.vercel.app).

Three.js is provided by its respective authors and contributors. See the [Three.js project](https://threejs.org/) for details.

