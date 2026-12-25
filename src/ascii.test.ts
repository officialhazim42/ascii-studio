import { describe, expect, it } from "vitest";
import { pixelsToAscii, pixelsToVideoAscii, type AsciiOptions } from "./ascii";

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
});
