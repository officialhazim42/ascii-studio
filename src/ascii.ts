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

export type CharacterSet = keyof typeof characterSets | "custom";
export type RenderMode = "mono" | "color" | "terminal" | "custom";
export type VideoStyle = (typeof videoStyles)[number]["value"];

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
}

export interface AsciiFrame {
  text: string;
  columns: number;
  rows: number;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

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

  for (let index = 0; index < tones.length; index += 1) {
    const offset = index * 4;
    const gray =
      pixels[offset] * 0.2126 +
      pixels[offset + 1] * 0.7152 +
      pixels[offset + 2] * 0.0722;
    const adjusted = clamp((gray + amount - 128) * contrastFactor + 128, 0, 255);
    tones[index] = invert ? 255 - adjusted : adjusted;
  }
  return tones;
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
): AsciiFrame {
  if (!sourceWidth || !sourceHeight) {
    throw new Error("The media does not have a usable frame yet.");
  }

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
  const textRows = pixelsToVideoAscii(
    image.data,
    sampleWidth,
    sampleHeight,
    options,
    frameTime,
  );

  const outputRows = textRows.length;
  const outputColumns = textRows[0]?.length ?? columns;
  const cellWidth = options.fontSize * (isBraille ? 1 : 0.62);
  const lineHeight = options.fontSize * (isBraille ? 2 : 1.18);
  const width = Math.ceil(outputColumns * cellWidth);
  const height = Math.ceil(outputRows * lineHeight);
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
  if (outputMode !== "color" && !specialPalette) {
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
      const luminance = image.data[offset] * 0.2126 + image.data[offset + 1] * 0.7152 + image.data[offset + 2] * 0.0722;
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
        red += image.data[offset];
        green += image.data[offset + 1];
        blue += image.data[offset + 2];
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
      outputContext.fillStyle = getColor(x, y);
      outputContext.fillText(character, x * cellWidth, y * lineHeight);
    }
  }

  return { text: textRows.join("\n"), columns: outputColumns, rows: outputRows };
}
