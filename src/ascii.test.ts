import { describe, expect, it } from "vitest";
import {
  getVideoAnimationForTime,
  getVideoAnimationCellStyle,
  pixelsToAscii,
  pixelsToVideoAscii,
  renderEyePixels,
  type AsciiOptions,
} from "./ascii";

const videoOptions = (videoStyle: AsciiOptions["videoStyle"]): AsciiOptions => ({
  columns: 40,
  fontSize: 12,
  brightness: 0,
  contrast: 0,
  characterSet: "standard",
  customCharacters: " .:-=+*#%@",
  mode: "mono",
  videoStyle,
  foreground: "#d8f6df",
  background: "#080d0a",
  invert: false,
  flipHorizontal: false,
  suppressRedSpot: false,
  adaptiveContrast: false,
  snowReveal: false,
  snowDuration: 3,
  snowDrift: 0.35,
});

describe("pixelsToAscii", () => {
  it("maps darker pixels to lighter-density characters than bright pixels", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
    ]);

    expect(pixelsToAscii(pixels, 2, 1, " .#")[0]).toBe(" #");
  });

  it("changes the character mapping when brightness and contrast change", () => {
    const middleGray = new Uint8ClampedArray([128, 128, 128, 255]);
    const normal = pixelsToAscii(middleGray, 1, 1, " .#")[0];
    const bright = pixelsToAscii(middleGray, 1, 1, " .#", 100)[0];

    expect(normal).toBe(".");
    expect(bright).toBe("#");
  });

  it("reverses the character mapping when tone inversion is enabled", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
    ]);

    expect(pixelsToAscii(pixels, 2, 1, " .#", 0, 0, true)[0]).toBe("# ");
  });

  it("preserves row boundaries for multi-line pixel buffers", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255, 255, 255, 255, 255,
      255, 255, 255, 255, 0, 0, 0, 255,
    ]);

    expect(pixelsToAscii(pixels, 2, 2, " .#")).toEqual([" #", "# "]);
  });

  it("reports invalid dimensions and incomplete pixel buffers", () => {
    expect(() => pixelsToAscii(new Uint8Array(), 0, 1, "#")).toThrow(/dimensions/);
    expect(() => pixelsToAscii(new Uint8Array(4), 2, 1, "#")).toThrow(/buffer/);
  });

  it("maps binary video tones to actual zero and one characters", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
    ]);

    expect(pixelsToVideoAscii(pixels, 2, 1, videoOptions("binary"))).toEqual(["01"]);
  });

  it("encodes each 2-by-4 sample as an actual Braille character", () => {
    const brightPixels = new Uint8ClampedArray(2 * 4 * 4).fill(255);
    expect(pixelsToVideoAscii(brightPixels, 2, 4, videoOptions("braille"))).toEqual(["\u28ff"]);
  });

  it("applies a video-time-dependent character ramp in animated mode", () => {
    const middleGray = new Uint8ClampedArray([128, 128, 128, 255]);
    const options = videoOptions("animated");

    expect(pixelsToVideoAscii(middleGray, 1, 1, options, 0))
      .not.toEqual(pixelsToVideoAscii(middleGray, 1, 1, options, 1));
  });

  it("produces edge-map and dithered results from frame luminance", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255,
      0, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 255,
      0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255,
    ]);
    const midtonePixels = new Uint8ClampedArray([
      100, 100, 100, 255,
      100, 100, 100, 255,
    ]);
    const twoToneOptions = videoOptions("classic");
    twoToneOptions.customCharacters = " #";
    twoToneOptions.characterSet = "custom";
    const edge = pixelsToVideoAscii(pixels, 3, 3, videoOptions("edge"));
    const dither = pixelsToVideoAscii(midtonePixels, 2, 1, {
      ...twoToneOptions,
      videoStyle: "dither",
    });
    const classic = pixelsToVideoAscii(pixels, 3, 3, videoOptions("classic"));
    const undithered = pixelsToVideoAscii(midtonePixels, 2, 1, twoToneOptions);

    expect(edge).not.toEqual(classic);
    expect(dither).not.toEqual(undithered);
  });

  it("softens concentrated red pixels only when suppression is enabled", () => {
    const pixels = new Uint8ClampedArray(3 * 3 * 4);
    for (let index = 0; index < 9; index += 1) {
      pixels.set([0, 0, 0, 255], index * 4);
    }
    pixels.set([255, 0, 0, 255], 4 * 4);
    const plain = pixelsToVideoAscii(pixels, 3, 3, {
      ...videoOptions("classic"),
      customCharacters: " .:-=+*#%@",
      characterSet: "custom",
    });
    const softened = pixelsToVideoAscii(pixels, 3, 3, {
      ...videoOptions("classic"),
      customCharacters: " .:-=+*#%@",
      characterSet: "custom",
      suppressRedSpot: true,
    });

    expect(plain[1][1]).toBe(":");
    expect(softened[1][1]).toBe(" ");
  });

  it("enhances local contrast without changing the disabled renderer", () => {
    const pixels = new Uint8ClampedArray(16 * 16 * 4);
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        const value = x % 2 === 0 ? 110 : 120;
        pixels.set([value, value, value, 255], (y * 16 + x) * 4);
      }
    }
    const options = { ...videoOptions("classic"), customCharacters: " .:-=+*#%@", characterSet: "custom" as const };
    const plain = pixelsToVideoAscii(pixels, 16, 16, options);
    const enhanced = pixelsToVideoAscii(pixels, 16, 16, { ...options, adaptiveContrast: true });

    expect(enhanced).not.toEqual(plain);
  });

  it("generates moving cosmic and dual-eye pixel frames", () => {
    const cosmic = renderEyePixels(120, 50, 0, "cosmic");
    const later = renderEyePixels(120, 50, 1, "cosmic");
    const dual = renderEyePixels(120, 50, 0, "dual");
    const hasRed = Array.from({ length: dual.length / 4 }, (_, index) => {
      const offset = index * 4;
      return dual[offset] > dual[offset + 2] * 1.5;
    }).some(Boolean);
    const hasCyan = Array.from({ length: dual.length / 4 }, (_, index) => {
      const offset = index * 4;
      return dual[offset + 2] > dual[offset] * 1.5 && dual[offset + 1] > dual[offset];
    }).some(Boolean);

    expect(cosmic).not.toEqual(later);
    expect(hasRed).toBe(true);
    expect(hasCyan).toBe(true);
  });
});

describe("video animation effects", () => {
  it("limits intro animations to the configured duration while keeping continuous animations active", () => {
    expect(getVideoAnimationForTime("circular", "intro", 2.99, 3)).toBe("circular");
    expect(getVideoAnimationForTime("circular", "intro", 3, 3)).toBe("normal");
    expect(getVideoAnimationForTime("circular", "continuous", 30, 3)).toBe("circular");
  });

  it("keeps normal rendering unchanged and animates circular waves over time", () => {
    expect(getVideoAnimationCellStyle("normal", 5, 5, 10, 10, 1)).toEqual({
      alpha: 1,
      offsetX: 0,
      offsetY: 0,
    });
    expect(getVideoAnimationCellStyle("circular", 5, 5, 10, 10, 0).alpha)
      .not.toBe(getVideoAnimationCellStyle("circular", 5, 5, 10, 10, 0.5).alpha);
  });

  it("sweeps the diagonal shine from the top-right toward the bottom-left", () => {
    const topRight = getVideoAnimationCellStyle("diagonal-shine", 39, 0, 40, 40, 0);
    const bottomLeft = getVideoAnimationCellStyle("diagonal-shine", 0, 39, 40, 40, 2.73);

    expect(topRight.color).toBe("#eafff1");
    expect(bottomLeft.color).toBe("#eafff1");
  });
});
