# ASCII Studio

ASCII Studio is a browser-based image and video to ASCII converter built with React, TypeScript, Vite, the Canvas 2D API, and the HTML5 Video API. Media is decoded and processed locally in your browser; the project has no backend, account flow, API key, or external runtime dependency.

## Features

- Drag-and-drop or browse for JPG, JPEG, PNG, and WEBP images.
- Real pixel-to-character conversion with standard, block, minimal, and dense character sets.
- Live image adjustments for character columns, font size, brightness, and contrast.
- Monochrome, full-color, green-terminal, and custom text-color rendering, plus a configurable background.
- Side-by-side original and ASCII previews.
- Export image artwork as PNG or plain-text ASCII.
- Load local video files, play and seek with native video controls, and render actual frames to ASCII as the video plays.
- Adjust video character density, color treatment, font size, brightness, contrast, and rendering rate.
- Record the rendered ASCII canvas to WebM or MP4 when the browser's `MediaRecorder` reports that format as supported.
- Responsive dark interface, local-file handling, and user-facing feedback for unsupported media and export errors.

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

`npm run build` type-checks the React/TypeScript application before producing the static site in `dist/`. Deploy the contents of `dist/` to a static host; no server-side processing is needed.

## Using the studio

1. Select **Image converter** or **Video converter**.
2. Drop a supported local file into the upload area or browse to select it.
3. Tune the render settings. For video, press play to see continuously converted frames.
4. Download the image as PNG or TXT. For a video, choose **Record ASCII video**; the browser records the rendered canvas while playback runs. It downloads the captured result when playback ends or when you stop and save.

The video export contains the ASCII canvas only, with no audio. Export is shown only when the browser exposes canvas capture and MediaRecorder; the available recording format is selected from the formats reported by the browser. Longer clips create larger files and use more browser resources. For smoother performance, reduce character density, frame rate, or source video size.

## Project layout

```text
.
├── index.html
├── favicon.svg
├── package.json
├── vite.config.ts
├── vitest.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
└── src/
    ├── App.tsx
    ├── ascii.ts
    ├── ascii.test.ts
    ├── main.tsx
    └── styles.css
```

## Privacy

Selected files are handled through browser file APIs and temporary object URLs. Conversion uses Canvas in the current page; no media is uploaded or persisted by this application. Temporary object URLs are revoked when media is replaced or the converter is unmounted.

## Developer

Created by [Hazim Bashir Faqeer](https://haxim.vercel.app/), Android Developer & Software Creator.

- [GitHub](https://github.com/officialhazim42)
- [Portfolio](https://haxim.vercel.app/)
- [Email](mailto:hazimbashir.dev@gmail.com)
