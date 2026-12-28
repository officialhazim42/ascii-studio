# ASCII Studio

ASCII Studio is a browser-based image and video to ASCII converter built with React, TypeScript, Vite, the Canvas 2D API, and the HTML5 Video API. Media is decoded and processed locally in your browser; the project has no backend, account flow, API key, or third-party service calls.

**Live website:** [officialhazim42.github.io/ascii-studio](https://officialhazim42.github.io/ascii-studio/)

## Features

- Drag-and-drop or browse for JPG, JPEG, PNG, and WEBP images.
- Real pixel-to-character conversion with standard, block, minimal, dense, and custom character ramps.
- Live image adjustments for character columns, font size, brightness, contrast, tone inversion, and horizontal flipping.
- Monochrome, full-color, green-terminal, and custom text-color rendering, plus a configurable background.
- Side-by-side original and ASCII previews.
- Falling-character, wave, circular-reveal, and pixel-snowfall animations for still images, with adjustable playback speed and animation export.
- Export still image artwork as PNG or plain-text ASCII. Generated image animations can be previewed before downloading.
- Dedicated Home, Studio, Image, Video, How to Use, About, Accessibility, Privacy, Cookie Policy, Terms of Service, and Refund Policy pages.
- Load local video files, play and seek with native video controls, and render actual frames to ASCII as the video plays.
- Preview local videos in a loop, or use a browser-permitted webcam as a live ASCII source.
- Generate and export animated cosmic-eye and cyan/crimson dual-eye visuals without uploading a source file.
- Eighteen video styles: classic, dense, minimal, terminal, Matrix, amber, cyberpunk, color, negative, high-contrast, Braille, blocks, binary, edge detection, Floyd–Steinberg dithering, animated characters, animated gradient, and custom characters.
- Adjust video character density, font size, brightness, contrast, render rate, color treatment, and custom characters.
- Optional adaptive local histogram contrast, heuristic red-spot softening, and a replayable snowfall reveal.
- Generate a video export preview first; download only after explicitly confirming with the Download button.
- A persistent dark/light theme toggle.
- Search across site pages, an expandable FAQ, an informational cookie/storage notice, scroll progress, skip-to-content navigation, and a floating back-to-top control.
- Copy and print controls for policy pages, with print-friendly styles.
- A multilingual Three.js particle story with personalized messages, star, heart, galaxy, and rose scenes, pointer gestures, and heartbeat animation.
- A live animated homepage preview with minimize and full-screen controls, responsive canvas sizing, and a direct handoff to the interactive story.
- Responsive navigation and footer for mobile and desktop, with user-facing feedback for unsupported media and export errors.

## Requirements

- Node.js 20.19+ or 22.12+ and npm.
- A current browser with JavaScript and Canvas 2D support.
- Video preview/export requires a browser-supported codec. Video recording additionally requires canvas capture and `MediaRecorder` support.

## Run locally

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build and test

```powershell
npm run test
npm run build
npm run preview
```

`npm run build` type-checks the React/TypeScript application before producing the static site in `dist/`. The GitHub Pages workflow adds a `404.html` fallback so the site's separate pages work when opened directly. Deploy the contents of `dist/` to a static host; no server-side processing is needed.

## Using the studio

1. Open **Studio**, then choose the separate **Image** or **Video** workspace, or open the interactive universe from the homepage.
2. In Video Studio, load a local clip, allow webcam access, or choose a generated cosmic-eye animation.
3. Tune character density, font size, frame rate, colors, and optional rendering effects. Choose an image motion reveal or replay the video snowfall reveal as desired.
4. Download a still image as PNG or TXT. For a generated animation or video, generate and review the preview first, then choose its explicit **Download** button.

The interactive universe runs as its own route at `/universe`; enter a name to start the story, drag to rotate, tap to scatter particles, or double-tap to move to the next scene. Its Three.js dependency is bundled with the site for production rather than loaded from a CDN.

Video exports contain the ASCII canvas only, with no audio. Recording requires browser canvas capture and `MediaRecorder`; the available format is selected from those reported by the browser. Webcam recording continues until stopped; generated eye animations record for 12 seconds. The camera is stopped after recording. Longer clips create larger files and use more browser resources. For smoother performance, reduce character density, frame rate, or source video size. Red-spot softening is a color-threshold heuristic and can also affect other compact red regions.

The **How to Use** page provides image and video walkthroughs, control landmarks, export steps, and troubleshooting tips. Video renderer features are adapted from [ASCII-Video-Renderer](https://github.com/officialhazim42/ASCII-Video-Renderer); its MIT license is included in `public/ASCII-Video-Renderer-LICENSE.txt`. GitHub Pages creates direct route copies for `/studio`, `/image`, `/video`, `/universe`, `/how-to-use`, `/about`, `/privacy`, `/cookies`, `/terms`, `/refunds`, and `/accessibility`.

## Project layout

```text
.
├── index.html
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
├── public/
│   ├── favicon.svg
│   └── site-qr.png
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── src/
    ├── App.tsx
    ├── ascii.ts
    ├── ascii.test.ts
    ├── main.tsx
    ├── UniverseExperience.tsx
    ├── UniversePreview.tsx
    └── styles.css
```

## Privacy and legal pages

Selected files and webcam frames are handled locally through browser media APIs and temporary object URLs. Conversion uses Canvas in the current page; no media is uploaded or persisted by this application. Webcam access is requested only when selected and its tracks stop after recording or when the source changes. Temporary object URLs are revoked when media is replaced or the converter is unmounted. The selected light/dark theme is saved in browser local storage, and the cookie/storage notice dismissal is kept in session storage. The app does not request age data or run tracking scripts. There are no accounts or server-side media records; the privacy policy provides a contact route for privacy and data deletion requests. GitHub Pages may process basic connection information to serve the website.

The website includes separate **Privacy Policy**, **Cookie Policy**, **Terms of Service**, **Refund Policy**, **Accessibility**, and **About the Developer** pages. The operator contact currently provided is Hazim Bashir Faqeer at hazimbashir.dev@gmail.com; no registered business name or mailing address is represented. The site does not process purchases, so its refund policy explains that there are currently no payments to refund. These general policy pages are informational and should be reviewed for any jurisdiction-specific legal requirements.

The app does not use analytics, advertising, tracking cookies, or third-party runtime SDKs. Runtime dependencies are React and Three.js, bundled locally. The interface uses system fonts and local project assets rather than externally loaded fonts or stock-image services. Theme preference is kept in browser local storage, and dismissal of the cookie/storage notice is kept in session storage for the current tab session. The notice is informational, not a request for consent to tracking.

The interactive particle story is adapted from [Every Universe Says I Love You](https://github.com/officialhazim42/every-universe-says-i-love-you).
