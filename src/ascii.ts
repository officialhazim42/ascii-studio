export const characterSets = {
  standard: " .:-=+*#%@",
  blocks: " ░▒▓█",
  minimal: " .oO@",
  dense: " .'`^\\\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
} as const;

export const videoStyles = [
  { value: "classic", label: "Classic ASCII" },
  { value: "dense", label: "Dense ASCII" },
  { value: "minimal", label: "Minimal ASCII" },
  { value: "terminal", label: "Monochrome terminal" },
  { value: "matrix", label: "Green Matrix" },
  { value: "amber", label: "Retro amber" },
  { value: "cyberpunk", label: "Cyberpunk" },
  { value: "color", label: "Colorful ASCII" },
  { value: "negative", label: "Negative" },
  { value: "contrast", label: "High contrast" },
  { value: "braille", label: "Braille" },
  { value: "blocks", label: "Block characters" },
  { value: "binary", label: "Binary" },
  { value: "edge", label: "Edge detection" },
  { value: "dither", label: "Floyd–Steinberg dither" },
  { value: "animated", label: "Animated characters" },
  { value: "gradient", label: "Animated gradient" },
  { value: "custom", label: "Custom characters" },
] as const;

export const videoAnimations = [
  { value: "normal", label: "None / Normal" },
  { value: "snowfall", label: "Snowfall" },
  { value: "reveal", label: "Reveal" },
  { value: "circular", label: "Circular" },
  { value: "diagonal-shine", label: "Diagonal Shine" },
  { value: "matrix-rain", label: "Matrix Rain" },
  { value: "glitch", label: "Glitch / Flicker" },
  { value: "crt-scanline", label: "CRT Scanline" },
  { value: "pulse-wave", label: "Pulse / Wave" },
] as const;

export type CharacterSet = keyof typeof characterSets | "custom";
export type RenderMode = "mono" | "color" | "terminal" | "custom";
export type VideoStyle = (typeof videoStyles)[number]["value"];
export type VideoAnimation = (typeof videoAnimations)[number]["value"];
export type VideoAnimationTiming = "intro" | "continuous";

export function getVideoAnimationForTime(
  animation: VideoAnimation,
  timing: VideoAnimationTiming,
  frameTime: number,
  introDuration: number,
): VideoAnimation {
  return timing === "continuous" || frameTime < introDuration ? animation : "normal";
}

export interface VideoAnimationCellStyle {
  alpha: number;
  offsetX: number;
  offsetY: number;
  color?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function getVideoAnimationCellStyle(
  animation: VideoAnimation,
  x: number,
  y: number,
  columns: number,
  rows: number,
  frameTime: number,
): VideoAnimationCellStyle {
  const time = Math.max(0, frameTime);
  const cellSeed = (salt: number) =>
    Math.abs(Math.sin((y * columns + x + salt) * 12.9898) * 43758.5453) % 1;
  const normalizedX = x / Math.max(1, columns - 1);
  const normalizedY = y / Math.max(1, rows - 1);
  const style: VideoAnimationCellStyle = { alpha: 1, offsetX: 0, offsetY: 0 };

  if (animation === "reveal") {
    const progress = clamp(
      ((time % 2.4) - (normalizedY * 0.25 + cellSeed(0) * 0.28)) / 0.2,
      0,
      1,
    );
    style.alpha = progress;
    style.offsetY = (1 - progress) * -4;
  } else if (animation === "circular") {
    const distance = Math.hypot(normalizedX - 0.5, normalizedY - 0.5);
    style.alpha = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin((distance * 2.4 - time * 0.75) * Math.PI * 2));
  } else if (animation === "diagonal-shine") {
    const position = (1 - normalizedX + normalizedY) / 2;
    const progress = (time % 2.8) / 2.8;
    const distance = Math.abs(position - progress);
    style.alpha = 0.45 + 0.55 * Math.exp(-(distance * distance) / 0.003);
    if (distance < 0.075) style.color = "#eafff1";
  } else if (animation === "matrix-rain") {
    const columnSeed = Math.abs(Math.sin((x + 7) * 12.9898) * 43758.5453) % 1;
    const lane = x % 5 === 0;
    const head = (time * 5 + columnSeed * rows) % (rows + 4);
    const distance = (head - y + rows + 4) % (rows + 4);
    if (lane && distance < 5) {
      style.alpha = 0.45 + (1 - distance / 5) * 0.55;
      style.color = distance < 1 ? "#c5ffd2" : "#44d76d";
    }
  } else if (animation === "glitch") {
    const flicker = cellSeed(Math.floor(time * 12));
    style.alpha = 0.72 + 0.28 * Math.sin(time * 39 + y * 0.7);
    if (flicker > 0.94) {
      style.offsetX = (flicker > 0.97 ? 1 : -1) * 1.5;
      style.color = flicker > 0.97 ? "#ff6685" : "#6de5ff";
    }
  } else if (animation === "crt-scanline") {
    style.alpha = y % 3 === 0 ? 0.72 : 1;
    const scanline = Math.floor(time * 12) % Math.max(1, rows);
    if (Math.abs(y - scanline) <= 1) {
      style.alpha = 1;
      style.color = "#b8ffd0";
    }
  } else if (animation === "pulse-wave") {
    style.alpha = 0.35 + 0.65 * (
      0.5 + 0.5 * Math.sin(normalizedX * Math.PI * 4 - time * 4 + normalizedY * Math.PI * 2)
    );
  }

  return style;
}

export interface AsciiOptions {
  columns: number;
  fontSize: number;
  brightness: number;
  contrast: number;
  characterSet: CharacterSet;
  customCharacters: string;
  mode: RenderMode;
  videoStyle: VideoStyle;
  foreground: string;
  background: string;
  invert: boolean;
  flipHorizontal: boolean;
  suppressRedSpot: boolean;
  adaptiveContrast: boolean;
  snowReveal: boolean;
  snowDuration: number;
  snowDrift: number;
}

export interface AsciiFrame {
  text: string;
  columns: number;
  rows: number;
}

export type EyeAnimation = "cosmic" | "dual";

export function renderEyePixels(
  width: number,
  height: number,
  time: number,
  animation: EyeAnimation,
): Uint8ClampedArray {
  if (width < 1 || height < 1 || !Number.isFinite(time)) {
    throw new Error("Eye animation needs valid dimensions and a finite time.");
  }
  const pixels = new Uint8ClampedArray(width * height * 4);
  const normalizedTime = Math.max(0, time);
  const lookX = 0.16 * Math.sin(normalizedTime * 0.9);
  const lookY = 0.06 * Math.cos(normalizedTime * 0.65);
  const blinkPhase = normalizedTime % 4.5;
  const lidOpen = blinkPhase > 3.9 && blinkPhase < 4.25
    ? Math.max(0.05, Math.abs(Math.cos(((blinkPhase - 3.9) / 0.35) * Math.PI)))
    : 1;
  const eyes = animation === "dual"
    ? [{ center: -1.02, halfWidth: 0.82, maxHeight: 0.42 }, { center: 1.02, halfWidth: 0.82, maxHeight: 0.42 }]
    : [{ center: 0, halfWidth: 1.18, maxHeight: 0.48 }];

  for (let y = 0; y < height; y += 1) {
    const ny = ((y + 0.5) / height) * 2 - 1;
    for (let x = 0; x < width; x += 1) {
      const nx = ((x + 0.5) / width) * 4.4 - 2.2;
      let red = 5;
      let green = 7;
      let blue = 13;
      let brightest = 0;

      for (const [eyeIndex, eye] of eyes.entries()) {
        const dx = nx - eye.center - lookX;
        const eyeX = nx - eye.center;
        const eyeHeight = eye.maxHeight * lidOpen * Math.max(0, 1 - (eyeX / eye.halfWidth) ** 2);
        const inEye = Math.abs(ny - lookY) < eyeHeight;
        const radius = Math.hypot(dx, ny - lookY);
        const pupilRadius = 0.13 + 0.02 * Math.sin(normalizedTime * 2.2);
        const iris = inEye && radius < (animation === "dual" ? 0.3 : 0.36) && radius > pupilRadius;
        const angle = Math.atan2(ny - lookY, dx);
        const fibers = 0.5 + 0.5 * Math.sin(angle * 18 + radius * 14 - normalizedTime * 3);
        const highlight = inEye && (
          Math.exp(-((dx + 0.1) ** 2 + (ny - lookY + 0.1) ** 2) / 0.0045) > 0.35 ||
          Math.exp(-((dx - 0.1) ** 2 + (ny - lookY - 0.08) ** 2) / 0.0022) > 0.35
        );
        const lidGlow = Math.abs(eyeX) < eye.halfWidth + 0.06
          ? Math.exp(-((Math.abs(ny - lookY) - eyeHeight) ** 2) / 0.0028)
          : 0;
        const auraRadius = Math.hypot(eyeX * 0.72, ny);
        const ringRadius = animation === "dual"
          ? 0.64 + 0.025 * Math.sin(normalizedTime * 1.8)
          : 0.78 + 0.03 * Math.sin(normalizedTime * 1.8);
        const ring = Math.exp(-((auraRadius - ringRadius) ** 2) / 0.002);
        const wave = 0.5 + 0.5 * Math.sin(
          auraRadius * 16 - normalizedTime * 4 + Math.atan2(ny, eyeX) * 4,
        );
        const brightness = highlight ? 1 : iris ? 0.35 + fibers * 0.55 : lidGlow > 0.25 ? lidGlow : ring * wave * 0.55;
        if (brightness > brightest) {
          brightest = brightness;
          if (highlight) {
            red = 240;
            green = 250;
            blue = 255;
          } else if (animation === "dual" && eyeIndex === 1) {
            red = Math.round(Math.min(255, 55 + brightness * 200));
            green = Math.round(Math.min(255, 15 + brightness * (iris ? 60 : 45)));
            blue = Math.round(Math.min(255, 20 + brightness * (iris ? 45 : 55)));
          } else if (iris || lidGlow > 0.25) {
            red = Math.round(Math.min(255, 20 + brightness * 105));
            green = Math.round(Math.min(255, 120 + brightness * 125));
            blue = 255;
          } else {
            red = Math.round(Math.min(255, 70 + brightness * 100));
            green = Math.round(Math.min(255, 40 + brightness * 70));
            blue = Math.round(Math.min(255, 130 + brightness * 125));
          }
        }
      }

      const offset = (y * width + x) * 4;
      pixels[offset] = red;
      pixels[offset + 1] = green;
      pixels[offset + 2] = blue;
      pixels[offset + 3] = 255;
    }
  }

  const particleCount = animation === "dual" ? 110 : 90;
  for (let index = 0; index < particleCount; index += 1) {
    const seed = Math.abs(Math.sin(index * 127.1 + 311.7) * 43758.5453) % 1;
    const particleX = Math.floor(seed * width);
    const speed = 0.08 + (index % 7) * 0.025;
    const particleY = Math.floor(
      ((seed * height + normalizedTime * speed * height) % height),
    );
    const offset = (particleY * width + particleX) * 4;
    if (pixels[offset] + pixels[offset + 1] + pixels[offset + 2] < 100) {
      pixels[offset] = animation === "dual" && particleX > width / 2 ? 145 : 60;
      pixels[offset + 1] = animation === "dual" && particleX > width / 2 ? 55 : 95;
      pixels[offset + 2] = animation === "dual" && particleX > width / 2 ? 65 : 135;
    }
  }
  return pixels;
}

function suppressRedSpots(
  pixels: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
): Uint8ClampedArray {
  const result = new Uint8ClampedArray(pixels);
  const redMask = new Uint8Array(width * height);
  let hasRed = false;

  for (let index = 0; index < redMask.length; index += 1) {
    const offset = index * 4;
    const red = pixels[offset];
    const green = pixels[offset + 1];
    const blue = pixels[offset + 2];
    const maximum = Math.max(red, green, blue);
    const minimum = Math.min(red, green, blue);
    const delta = maximum - minimum;
    if (maximum === 0 || delta === 0) continue;
    let hue = 0;
    if (maximum === red) hue = 60 * (((green - blue) / delta) % 6);
    else if (maximum === green) hue = 60 * ((blue - red) / delta + 2);
    else hue = 60 * ((red - green) / delta + 4);
    if ((hue < 12 || hue >= 348) && delta / maximum > 0.5 && maximum / 255 > 0.35) {
      redMask[index] = 1;
      hasRed = true;
    }
  }
  if (!hasRed) return result;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!redMask[index]) continue;
      let red = 0;
      let green = 0;
      let blue = 0;
      let count = 0;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const sampleX = x + dx;
          const sampleY = y + dy;
          if (sampleX < 0 || sampleX >= width || sampleY < 0 || sampleY >= height) continue;
          const offset = (sampleY * width + sampleX) * 4;
          red += pixels[offset];
          green += pixels[offset + 1];
          blue += pixels[offset + 2];
          count += 1;
        }
      }
      const offset = index * 4;
      result[offset] = pixels[offset] * 0.15 + (red / count) * 0.85;
      result[offset + 1] = pixels[offset + 1] * 0.15 + (green / count) * 0.85;
      result[offset + 2] = pixels[offset + 2] * 0.15 + (blue / count) * 0.85;
    }
  }
  return result;
}

function adaptiveHistogramEqualization(
  tones: Float32Array,
  width: number,
  height: number,
): Float32Array {
  if (width < 8 || height < 8) return tones;
  const tilesX = Math.min(8, width);
  const tilesY = Math.min(8, height);
  const maps: Float32Array[] = [];

  for (let tileY = 0; tileY < tilesY; tileY += 1) {
    const top = Math.floor((tileY * height) / tilesY);
    const bottom = Math.floor(((tileY + 1) * height) / tilesY);
    for (let tileX = 0; tileX < tilesX; tileX += 1) {
      const left = Math.floor((tileX * width) / tilesX);
      const right = Math.floor(((tileX + 1) * width) / tilesX);
      const count = (bottom - top) * (right - left);
      const histogram = new Uint32Array(256);
      let lowest = 255;
      let highest = 0;
      for (let y = top; y < bottom; y += 1) {
        for (let x = left; x < right; x += 1) {
          const value = Math.round(tones[y * width + x]);
          histogram[value] += 1;
          lowest = Math.min(lowest, value);
          highest = Math.max(highest, value);
        }
      }
      const map = Float32Array.from({ length: 256 }, (_, value) => value);
      if (highest > lowest && count > 1) {
        const clipLimit = Math.max(1, Math.round((2.2 * count) / 256));
        let excess = 0;
        for (let value = 0; value < 256; value += 1) {
          if (histogram[value] > clipLimit) {
            excess += histogram[value] - clipLimit;
            histogram[value] = clipLimit;
          }
        }
        const batch = Math.floor(excess / 256);
        const remainder = excess % 256;
        for (let value = 0; value < 256; value += 1) {
          histogram[value] += batch + (value < remainder ? 1 : 0);
        }
        let cumulative = 0;
        for (let value = 0; value < 256; value += 1) {
          cumulative += histogram[value];
          map[value] = clamp(((cumulative - histogram[lowest]) / Math.max(1, count - histogram[lowest])) * 255, 0, 255);
        }
      }
      maps.push(map);
    }
  }

  const result = new Float32Array(tones.length);
  const tileWidth = width / tilesX;
  const tileHeight = height / tilesY;
  for (let y = 0; y < height; y += 1) {
    const row = (y / tileHeight) - 0.5;
    const y0 = clamp(Math.floor(row), 0, tilesY - 1);
    const y1 = Math.min(tilesY - 1, y0 + 1);
    const yWeight = clamp(row - y0, 0, 1);
    for (let x = 0; x < width; x += 1) {
      const column = (x / tileWidth) - 0.5;
      const x0 = clamp(Math.floor(column), 0, tilesX - 1);
      const x1 = Math.min(tilesX - 1, x0 + 1);
      const xWeight = clamp(column - x0, 0, 1);
      const value = Math.round(tones[y * width + x]);
      const upperLeft = maps[y0 * tilesX + x0][value];
      const upperRight = maps[y0 * tilesX + x1][value];
      const lowerLeft = maps[y1 * tilesX + x0][value];
      const lowerRight = maps[y1 * tilesX + x1][value];
      const upper = upperLeft * (1 - xWeight) + upperRight * xWeight;
      const lower = lowerLeft * (1 - xWeight) + lowerRight * xWeight;
      result[y * width + x] = upper * (1 - yWeight) + lower * yWeight;
    }
  }
  return result;
}

const videoPalettes: Record<VideoStyle, string> = {
  classic: "",
  dense: characterSets.dense,
  minimal: characterSets.minimal,
  terminal: " .,:;!+*#%@",
  matrix: " 01:;|/\\*#$@",
  amber: " .:-=+*#%@",
  cyberpunk: " .:;=+*xX#@",
  color: "",
  negative: "",
  contrast: characterSets.dense,
  braille: "",
  blocks: characterSets.blocks,
  binary: "01",
  edge: " .:-=+*#%@",
  dither: "",
  animated: " .:-=+*#%@",
  gradient: characterSets.dense,
  custom: "",
};

function adjustedTones(
  pixels: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  options: AsciiOptions,
): Float32Array {
  const tones = new Float32Array(width * height);
  const extraContrast = options.videoStyle === "contrast" ? 45 : 0;
  const adjustedContrast = clamp(options.contrast + extraContrast, -100, 100);
  const contrastFactor =
    (259 * (adjustedContrast + 255)) / (255 * (259 - adjustedContrast));
  const amount = clamp(options.brightness, -100, 100) * 2.55;
  const invert = options.invert !== (options.videoStyle === "negative");

  const sourcePixels = options.suppressRedSpot
    ? suppressRedSpots(pixels, width, height)
    : pixels;
  for (let index = 0; index < tones.length; index += 1) {
    const offset = index * 4;
    const gray =
      sourcePixels[offset] * 0.2126 +
      sourcePixels[offset + 1] * 0.7152 +
      sourcePixels[offset + 2] * 0.0722;
    const adjusted = clamp((gray + amount - 128) * contrastFactor + 128, 0, 255);
    tones[index] = invert ? 255 - adjusted : adjusted;
  }
  return options.adaptiveContrast
    ? adaptiveHistogramEqualization(tones, width, height)
    : tones;
}

function tonesToAscii(tones: Float32Array, width: number, height: number, charset: string): string[] {
  const rows: string[] = [];
  for (let y = 0; y < height; y += 1) {
    let row = "";
    for (let x = 0; x < width; x += 1) {
      const tone = clamp(tones[y * width + x], 0, 255);
      row += charset[Math.round((tone / 255) * (charset.length - 1))];
    }
    rows.push(row);
  }
  return rows;
}

function edgeTones(tones: Float32Array, width: number, height: number): Float32Array {
  const edges = new Float32Array(tones.length);
  const sample = (x: number, y: number) =>
    tones[clamp(y, 0, height - 1) * width + clamp(x, 0, width - 1)];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const horizontal =
        -sample(x - 1, y - 1) + sample(x + 1, y - 1) -
        2 * sample(x - 1, y) + 2 * sample(x + 1, y) -
        sample(x - 1, y + 1) + sample(x + 1, y + 1);
      const vertical =
        -sample(x - 1, y - 1) - 2 * sample(x, y - 1) - sample(x + 1, y - 1) +
        sample(x - 1, y + 1) + 2 * sample(x, y + 1) + sample(x + 1, y + 1);
      edges[y * width + x] = clamp(Math.hypot(horizontal, vertical) / 4, 0, 255);
    }
  }
  return edges;
}

function ditherTones(tones: Float32Array, width: number, height: number, rampSize: number): Float32Array {
  const dithered = new Float32Array(tones);
  const levels = Math.max(2, rampSize);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      const oldValue = clamp(dithered[index], 0, 255);
      const newValue = Math.round((oldValue / 255) * (levels - 1)) * (255 / (levels - 1));
      const error = oldValue - newValue;
      dithered[index] = newValue;
      if (x + 1 < width) dithered[index + 1] += error * (7 / 16);
      if (x > 0 && y + 1 < height) dithered[index + width - 1] += error * (3 / 16);
      if (y + 1 < height) dithered[index + width] += error * (5 / 16);
      if (x + 1 < width && y + 1 < height) dithered[index + width + 1] += error * (1 / 16);
    }
  }
  for (let index = 0; index < dithered.length; index += 1) {
    dithered[index] = clamp(dithered[index], 0, 255);
  }
  return dithered;
}

function brailleRows(tones: Float32Array, width: number, height: number): string[] {
  const rows: string[] = [];
  const dotBits = [
    [0, 3],
    [1, 4],
    [2, 5],
    [6, 7],
  ];
  for (let y = 0; y < height; y += 4) {
    let row = "";
    for (let x = 0; x < width; x += 2) {
      let dots = 0;
      for (let dotY = 0; dotY < 4; dotY += 1) {
        for (let dotX = 0; dotX < 2; dotX += 1) {
          if (tones[(y + dotY) * width + x + dotX] >= 128) {
            dots |= 1 << dotBits[dotY][dotX];
          }
        }
      }
      row += String.fromCharCode(0x2800 + dots);
    }
    rows.push(row);
  }
  return rows;
}

export function pixelsToVideoAscii(
  pixels: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  options: AsciiOptions,
  frameTime = 0,
): string[] {
  if (width < 1 || height < 1 || pixels.length < width * height * 4) {
    throw new Error("ASCII conversion needs a complete pixel buffer and valid dimensions.");
  }
  if (options.videoStyle === "braille") {
    if (width % 2 !== 0 || height % 4 !== 0) {
      throw new Error("Braille rendering requires pixel dimensions divisible by 2 × 4.");
    }
    const tones = adjustedTones(pixels, width, height, options);
    return brailleRows(tones, width, height);
  }

  let charset = options.videoStyle === "custom"
    ? options.customCharacters
    : videoPalettes[options.videoStyle] || (
      options.characterSet === "custom"
        ? options.customCharacters
        : characterSets[options.characterSet]
    );
  if (!charset.length) {
    throw new Error("Add at least one character to the custom character set.");
  }

  const tones = adjustedTones(pixels, width, height, options);
  if (options.videoStyle === "edge") {
    return tonesToAscii(edgeTones(tones, width, height), width, height, charset);
  }
  if (options.videoStyle === "dither") {
    return tonesToAscii(ditherTones(tones, width, height, charset.length), width, height, charset);
  }
  if (options.videoStyle === "animated") {
    const shift = Math.floor(Math.max(0, frameTime) * 5) % charset.length;
    charset = charset.slice(shift) + charset.slice(0, shift);
  }
  return tonesToAscii(tones, width, height, charset);
}

export function pixelsToAscii(
  pixels: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number,
  charset: string,
  brightness = 0,
  contrast = 0,
  invert = false,
): string[] {
  if (width < 1 || height < 1 || charset.length < 1) {
    throw new Error("ASCII conversion needs pixels, dimensions, and characters.");
  }
  if (pixels.length < width * height * 4) {
    throw new Error("The pixel buffer is smaller than the requested dimensions.");
  }

  const rows: string[] = [];
  const amount = clamp(brightness, -100, 100) * 2.55;
  const adjustedContrast = clamp(contrast, -100, 100);
  const contrastFactor =
    (259 * (adjustedContrast + 255)) / (255 * (259 - adjustedContrast));

  for (let y = 0; y < height; y += 1) {
    let row = "";
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      const gray =
        pixels[offset] * 0.2126 +
        pixels[offset + 1] * 0.7152 +
        pixels[offset + 2] * 0.0722;
      const value = clamp((gray + amount - 128) * contrastFactor + 128, 0, 255);
      const tone = invert ? 255 - value : value;
      const index = Math.round((tone / 255) * (charset.length - 1));
      row += charset[index];
    }
    rows.push(row);
  }

  return rows;
}

export function drawAsciiFrame(
  source: CanvasImageSource,
  sourceWidth: number,
  sourceHeight: number,
  outputCanvas: HTMLCanvasElement,
  sampleCanvas: HTMLCanvasElement,
  options: AsciiOptions,
  frameTime = 0,
  revealTime = frameTime,
  animation: VideoAnimation = "normal",
  animationTiming: VideoAnimationTiming = "continuous",
  introDuration = 3,
): AsciiFrame {
  if (!sourceWidth || !sourceHeight) {
    throw new Error("The media does not have a usable frame yet.");
  }

  const animationWindowOpen = animationTiming === "continuous" || frameTime < introDuration;
  const activeAnimation = getVideoAnimationForTime(animation, animationTiming, frameTime, introDuration);
  const columns = clamp(Math.round(options.columns), 32, 180);
  const rows = clamp(Math.round((columns * sourceHeight * 0.52) / sourceWidth), 12, 160);
  const isBraille = options.videoStyle === "braille";
  const sampleWidth = columns * (isBraille ? 2 : 1);
  const sampleHeight = rows * (isBraille ? 4 : 1);
  if (sampleCanvas.width !== sampleWidth) sampleCanvas.width = sampleWidth;
  if (sampleCanvas.height !== sampleHeight) sampleCanvas.height = sampleHeight;

  const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!sampleContext) {
    throw new Error("This browser could not create a canvas for image sampling.");
  }
  sampleContext.clearRect(0, 0, sampleWidth, sampleHeight);
  sampleContext.save();
  if (options.flipHorizontal) {
    sampleContext.translate(sampleWidth, 0);
    sampleContext.scale(-1, 1);
  }
  sampleContext.drawImage(source, 0, 0, sampleWidth, sampleHeight);
  sampleContext.restore();
  const image = sampleContext.getImageData(0, 0, sampleWidth, sampleHeight);
  const colorPixels = options.suppressRedSpot
    ? suppressRedSpots(image.data, sampleWidth, sampleHeight)
    : image.data;
  const textRows = pixelsToVideoAscii(
    colorPixels,
    sampleWidth,
    sampleHeight,
    options.suppressRedSpot ? { ...options, suppressRedSpot: false } : options,
    frameTime,
  );

  const outputRows = textRows.length;
  const outputColumns = textRows[0]?.length ?? columns;
  const cellWidth = options.fontSize * (isBraille ? 1 : 0.62);
  const lineHeight = options.fontSize * (isBraille ? 2 : 1.18);
  const width = Math.ceil((outputColumns * cellWidth) / 2) * 2;
  const height = Math.ceil((outputRows * lineHeight) / 2) * 2;
  if (outputCanvas.width !== width) outputCanvas.width = width;
  if (outputCanvas.height !== height) outputCanvas.height = height;

  const outputContext = outputCanvas.getContext("2d");
  if (!outputContext) {
    throw new Error("This browser could not create a canvas for ASCII rendering.");
  }
  outputContext.fillStyle = options.background;
  outputContext.fillRect(0, 0, width, height);
  outputContext.font = `${options.fontSize}px "SFMono-Regular", Consolas, "Liberation Mono", monospace`;
  outputContext.textBaseline = "top";

  const style = options.videoStyle;
  const outputMode = style === "color"
    ? "color"
    : style === "terminal" || style === "matrix"
      ? "terminal"
      : options.mode;
  const specialPalette = ["amber", "cyberpunk", "gradient", "matrix"].includes(style);
  const snowDuration = clamp(options.snowDuration, 1, 8);
  const selectedSnowfall = activeAnimation === "snowfall";
  const snowfallTime = selectedSnowfall ? revealTime % snowDuration : revealTime;
  const snowfall = animationWindowOpen && (
    selectedSnowfall ||
    (activeAnimation === "normal" && options.snowReveal && revealTime < snowDuration)
  );
  if (outputMode !== "color" && !specialPalette && !snowfall && activeAnimation === "normal") {
    outputContext.fillStyle = outputMode === "terminal" ? "#69f0ae" : options.foreground;
    for (let y = 0; y < outputRows; y += 1) {
      outputContext.fillText(textRows[y], 0, y * lineHeight);
    }
    return { text: textRows.join("\n"), columns, rows };
  }

  const getColor = (x: number, y: number) => {
    const hue = (x / Math.max(1, outputColumns) * 300 + Math.max(0, frameTime) * 35) % 360;
    if (style === "amber") return "#ffb347";
    if (style === "cyberpunk") return `hsl(${(x + y) % 2 === 0 ? 190 : 315} 90% 65%)`;
    if (style === "gradient") return `hsl(${hue} 85% 65%)`;
    if (style === "matrix") {
      const offset = (Math.min(sampleHeight - 1, y * (isBraille ? 4 : 1)) * sampleWidth) +
        Math.min(sampleWidth - 1, x * (isBraille ? 2 : 1));
      const luminance = colorPixels[offset] * 0.2126 + colorPixels[offset + 1] * 0.7152 + colorPixels[offset + 2] * 0.0722;
      return `rgb(40, ${Math.round(75 + luminance * 0.7)}, ${Math.round(45 + luminance * 0.12)})`;
    }

    let red = 0;
    let green = 0;
    let blue = 0;
    const startX = x * (isBraille ? 2 : 1);
    const startY = y * (isBraille ? 4 : 1);
    const colorWidth = isBraille ? 2 : 1;
    const colorHeight = isBraille ? 4 : 1;
    let count = 0;
    for (let pixelY = 0; pixelY < colorHeight; pixelY += 1) {
      for (let pixelX = 0; pixelX < colorWidth; pixelX += 1) {
        const offset = ((startY + pixelY) * sampleWidth + startX + pixelX) * 4;
        red += colorPixels[offset];
        green += colorPixels[offset + 1];
        blue += colorPixels[offset + 2];
        count += 1;
      }
    }
    const colorChannels = style === "negative"
      ? [255 - red / count, 255 - green / count, 255 - blue / count]
      : [red / count, green / count, blue / count];
    return `rgb(${Math.round(colorChannels[0])}, ${Math.round(colorChannels[1])}, ${Math.round(colorChannels[2])})`;
  };

  for (let y = 0; y < outputRows; y += 1) {
    for (let x = 0; x < outputColumns; x += 1) {
      const character = textRows[y][x];
      if (character === " " || character === "\u2800") continue;
      const animationStyle = getVideoAnimationCellStyle(
        activeAnimation,
        x,
        y,
        outputColumns,
        outputRows,
        frameTime,
      );
      const seed = Math.abs(Math.sin((y * outputColumns + x + 1) * 12.9898) * 43758.5453) % 1;
      const rowDelay = ((1 - y / Math.max(1, outputRows - 1)) * 0.55 + seed * 0.45) * 0.55;
      const progress = snowfall
        ? clamp((snowfallTime / snowDuration - rowDelay) / 0.4, 0, 1)
        : 1;
      if (progress === 0 || animationStyle.alpha === 0) continue;
      const eased = 1 - (1 - progress) ** 2.6;
      const drawX = x * cellWidth + (
        snowfall
          ? Math.sin(snowfallTime * 8 + seed * Math.PI * 2) * (1 - eased) * cellWidth * clamp(options.snowDrift, 0, 1) * 3
          : 0
      ) + animationStyle.offsetX * cellWidth;
      const drawY = y * lineHeight + (
        snowfall ? -lineHeight * 2 + (y * lineHeight + lineHeight * 2) * eased - y * lineHeight : 0
      ) + animationStyle.offsetY;
      outputContext.globalAlpha = (snowfall ? 0.35 + eased * 0.65 : 1) * animationStyle.alpha;
      outputContext.fillStyle = animationStyle.color ?? (outputMode === "color" || specialPalette
        ? getColor(x, y)
        : outputMode === "terminal"
          ? "#69f0ae"
          : options.foreground);
      outputContext.fillText(character, drawX, drawY);
    }
  }
  outputContext.globalAlpha = 1;
  if (activeAnimation === "crt-scanline") {
    outputContext.fillStyle = "rgba(0, 0, 0, 0.13)";
    for (let y = 1; y < height; y += 3) outputContext.fillRect(0, y, width, 1);
  }

  return { text: textRows.join("\n"), columns: outputColumns, rows: outputRows };
}
