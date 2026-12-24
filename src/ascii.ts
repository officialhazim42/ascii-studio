export const characterSets = {
  standard: " .:-=+*#%@",
  blocks: " ░▒▓█",
  minimal: " .oO@",
  dense: " .'`^\\\",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
} as const;

export type CharacterSet = keyof typeof characterSets | "custom";
export type RenderMode = "mono" | "color" | "terminal" | "custom";

export interface AsciiOptions {
  columns: number;
  fontSize: number;
  brightness: number;
  contrast: number;
  characterSet: CharacterSet;
  customCharacters: string;
  mode: RenderMode;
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
): AsciiFrame {
  if (!sourceWidth || !sourceHeight) {
    throw new Error("The media does not have a usable frame yet.");
  }

  const columns = clamp(Math.round(options.columns), 32, 180);
  const rows = clamp(Math.round((columns * sourceHeight * 0.52) / sourceWidth), 12, 160);
  if (sampleCanvas.width !== columns) sampleCanvas.width = columns;
  if (sampleCanvas.height !== rows) sampleCanvas.height = rows;

  const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
  if (!sampleContext) {
    throw new Error("This browser could not create a canvas for image sampling.");
  }
  const charset = options.characterSet === "custom"
    ? options.customCharacters
    : characterSets[options.characterSet];
  if (!charset.length) {
    throw new Error("Add at least one character to the custom character set.");
  }
  sampleContext.clearRect(0, 0, columns, rows);
  sampleContext.save();
  if (options.flipHorizontal) {
    sampleContext.translate(columns, 0);
    sampleContext.scale(-1, 1);
  }
  sampleContext.drawImage(source, 0, 0, columns, rows);
  sampleContext.restore();
  const image = sampleContext.getImageData(0, 0, columns, rows);
  const textRows = pixelsToAscii(
    image.data,
    columns,
    rows,
    charset,
    options.brightness,
    options.contrast,
    options.invert,
  );

  const cellWidth = options.fontSize * 0.62;
  const lineHeight = options.fontSize * 1.18;
  const width = Math.ceil(columns * cellWidth);
  const height = Math.ceil(rows * lineHeight);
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

  if (options.mode !== "color") {
    outputContext.fillStyle = options.mode === "terminal" ? "#69f0ae" : options.foreground;
    for (let y = 0; y < rows; y += 1) {
      outputContext.fillText(textRows[y], 0, y * lineHeight);
    }
    return { text: textRows.join("\n"), columns, rows };
  }

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < columns; x += 1) {
      const character = textRows[y][x];
      if (character === " ") continue;

      const offset = (y * columns + x) * 4;
      outputContext.fillStyle = `rgb(${image.data[offset]}, ${image.data[offset + 1]}, ${image.data[offset + 2]})`;

      outputContext.fillText(character, x * cellWidth, y * lineHeight);
    }
  }

  return { text: textRows.join("\n"), columns, rows };
}
