import { describe, expect, it } from "vitest";
import { pixelsToAscii } from "./ascii";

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
});
