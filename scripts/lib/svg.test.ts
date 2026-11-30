import { describe, expect, it } from "vitest";
import { readSvgPaths } from "./svg";

/** Wraps markup in a root `<svg>`, as every file has. */
const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${body}</svg>`;

/**
 * Whether `d` has a relative (lower-case) command. Leaves out the `e` of
 * `1e-16`. Letters are not counted: svgpath writes a repeated command once
 * (`L15 20 15 25`), as SVG allows.
 */
const hasRelative = (d: string) => /[mlhvcsqtaz]/.test(d);

/** Every number in `d`, in order, however svgpath spaces or signs them. */
const numbersOf = (d: string) =>
  (d.match(/-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? []).map(Number);

/**
 * Checks one path against the numbers it should have, within rounding:
 * rotating by 90° leaves values like 6e-16 where 0 is meant.
 */
const expectNumbers = (d: string, expected: number[]) => {
  const actual = numbersOf(d);
  expect(actual).toHaveLength(expected.length);
  actual.forEach((value, i) => {
    expect(value).toBeCloseTo(expected[i], 6);
  });
};

describe("readSvgPaths", () => {
  describe("without transforms", () => {
    it("returns a single path's coordinates as they are", () => {
      const [d, ...rest] = readSvgPaths(
        svg(`<path d="M10 20L30 20L30 40Z" />`),
      );

      expect(rest).toEqual([]);
      expect(d.startsWith("M")).toBe(true);
      expect(d.endsWith("Z")).toBe(true);
      expectNumbers(d, [10, 20, 30, 20, 30, 40]);
    });

    it("turns relative commands absolute, for splitContours", () => {
      const [d] = readSvgPaths(svg(`<path d="m10 20 l5 0 l0 5 z" />`));

      expect(hasRelative(d)).toBe(false);
      expectNumbers(d, [10, 20, 15, 20, 15, 25]);
    });

    it("keeps paths in document order", () => {
      const paths = readSvgPaths(
        svg(
          `<path d="M1 1L2 2" /><g><path d="M3 3L4 4" /></g><path d="M5 5L6 6" />`,
        ),
      );

      expect(paths.map((d) => numbersOf(d)[0])).toEqual([1, 3, 5]);
    });
  });

  describe("transforms", () => {
    it("applies a group's transform", () => {
      const [d] = readSvgPaths(
        svg(`<g transform="translate(100, 0)"><path d="M10 0L20 0" /></g>`),
      );

      expectNumbers(d, [110, 0, 120, 0]);
    });

    it("applies the path's own transform", () => {
      const [d] = readSvgPaths(
        svg(`<path transform="scale(2)" d="M10 5L20 5" />`),
      );

      expectNumbers(d, [20, 10, 40, 10]);
    });

    it("applies the inner transform first: rotate, then translate", () => {
      // (10, 0) → rotate 90° → (0, 10) → translate → (100, 10)
      const [d] = readSvgPaths(
        svg(
          `<g transform="translate(100, 0)"><g transform="rotate(90)"><path d="M10 0" /></g></g>`,
        ),
      );

      expectNumbers(d, [100, 10]);
    });

    it("applies the inner transform first: translate, then rotate", () => {
      // The same two, nested the other way:
      // (10, 0) → translate → (110, 0) → rotate 90° → (0, 110)
      const [d] = readSvgPaths(
        svg(
          `<g transform="rotate(90)"><g transform="translate(100, 0)"><path d="M10 0" /></g></g>`,
        ),
      );

      expectNumbers(d, [0, 110]);
    });

    it("combines the groups' transforms with the path's own", () => {
      // (10, 0) → scale 2 → (20, 0) → rotate 90° → (0, 20) → translate → (100, 20)
      const [d] = readSvgPaths(
        svg(
          `<g transform="translate(100, 0)"><g transform="rotate(90)"><path transform="scale(2)" d="M10 0" /></g></g>`,
        ),
      );

      expectNumbers(d, [100, 20]);
    });

    it("passes over groups with no transform", () => {
      const [d] = readSvgPaths(
        svg(
          `<g transform="translate(100, 0)"><g><g transform="translate(0, 50)"><path d="M10 0" /></g></g></g>`,
        ),
      );

      expectNumbers(d, [110, 50]);
    });

    it("reads several transforms in one attribute, left one outermost", () => {
      // "translate(100, 0) rotate(90)" is translate · rotate: rotate acts first.
      const [d] = readSvgPaths(
        svg(
          `<g transform="translate(100, 0) rotate(90)"><path d="M10 0" /></g>`,
        ),
      );

      expectNumbers(d, [100, 10]);
    });

    it("reads matrix(), as Inkscape often writes", () => {
      // matrix(a b c d e f): x' = a·x + c·y + e, y' = b·x + d·y + f
      const [d] = readSvgPaths(
        svg(`<g transform="matrix(2 0 0 3 10 20)"><path d="M1 1" /></g>`),
      );

      expectNumbers(d, [12, 23]);
    });

    it("leaves a path with no transform anywhere where it is", () => {
      const [d] = readSvgPaths(svg(`<g><g><path d="M7 8L9 10" /></g></g>`));

      expectNumbers(d, [7, 8, 9, 10]);
    });
  });

  describe("what is left out", () => {
    it("skips paths inside <defs>", () => {
      const paths = readSvgPaths(
        svg(`<defs><path d="M0 0L1 1" /></defs><path d="M5 5L6 6" />`),
      );

      expect(paths).toHaveLength(1);
      expectNumbers(paths[0], [5, 5, 6, 6]);
    });

    it("skips paths inside <clipPath>", () => {
      const paths = readSvgPaths(
        svg(
          `<clipPath id="c"><path d="M0 0L1 1" /></clipPath><path d="M5 5L6 6" />`,
        ),
      );

      expect(paths).toHaveLength(1);
    });

    it("skips a hidden layer, hidden with style as Inkscape does", () => {
      const paths = readSvgPaths(
        svg(
          `<g style="display:none"><path d="M0 0L1 1" /></g><path d="M5 5L6 6" />`,
        ),
      );

      expect(paths).toHaveLength(1);
      expectNumbers(paths[0], [5, 5, 6, 6]);
    });

    it("skips a hidden ancestor further up, hidden with an attribute", () => {
      const paths = readSvgPaths(
        svg(
          `<g display="none"><g><path d="M0 0L1 1" /></g></g><path d="M5 5L6 6" />`,
        ),
      );

      expect(paths).toHaveLength(1);
    });

    it("skips a hidden path, with other style properties around it", () => {
      const paths = readSvgPaths(
        svg(
          `<path style="fill:#000; display : none;stroke:none" d="M0 0L1 1" /><path d="M5 5L6 6" />`,
        ),
      );

      expect(paths).toHaveLength(1);
    });

    it("keeps a path whose style shows it", () => {
      const paths = readSvgPaths(
        svg(`<g style="display:inline"><path d="M5 5L6 6" /></g>`),
      );

      expect(paths).toHaveLength(1);
    });
  });

  describe("an Inkscape file", () => {
    // Cut down from what Inkscape saves: namespaces, a namedview, a layer
    // with its own transform, and the text as a group of paths.
    const inkscape = `<?xml version="1.0" encoding="UTF-8"?>
<svg
   xmlns="http://www.w3.org/2000/svg"
   xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
   xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
   width="210mm" height="297mm" viewBox="0 0 210 297">
  <sodipodi:namedview id="namedview1" pagecolor="#ffffff" />
  <defs id="defs1" />
  <g inkscape:label="Layer 1" inkscape:groupmode="layer" id="layer1"
     transform="translate(0, 10)">
    <g id="text1" aria-label="رحلة" transform="rotate(90)">
      <path d="m 10,0 h 5 v 5 z" id="path1" />
      <path d="M 20,0 L 25,0" id="path2" />
    </g>
  </g>
</svg>`;

    it("reads every path through the layer and the text group", () => {
      const paths = readSvgPaths(inkscape);

      expect(paths).toHaveLength(2);
      // (10, 0) → rotate 90° → (0, 10) → translate → (0, 20)
      expect(numbersOf(paths[0]).slice(0, 2)[0]).toBeCloseTo(0, 6);
      expect(numbersOf(paths[0]).slice(0, 2)[1]).toBeCloseTo(20, 6);
      // (20, 0) → (0, 20) → (0, 30); (25, 0) → (0, 25) → (0, 35)
      expectNumbers(paths[1], [0, 30, 0, 35]);
    });

    it("turns Inkscape's relative h and v into absolute commands", () => {
      const [d] = readSvgPaths(inkscape);

      expect(hasRelative(d)).toBe(false);
    });
  });

  describe("errors", () => {
    it("throws when text was not converted to paths", () => {
      expect(() => readSvgPaths(svg(`<text x="0" y="0">رحلة</text>`))).toThrow(
        /Object to Path/,
      );
    });

    it("throws on a <text> even beside paths", () => {
      expect(() =>
        readSvgPaths(svg(`<path d="M0 0L1 1" /><text>رحلة</text>`)),
      ).toThrow(/Object to Path/);
    });

    it("throws a RangeError when there is no path at all", () => {
      expect(() => readSvgPaths(svg(""))).toThrow(RangeError);
    });

    it("throws a RangeError when every path is hidden", () => {
      expect(() =>
        readSvgPaths(svg(`<g style="display:none"><path d="M0 0" /></g>`)),
      ).toThrow(RangeError);
    });
  });
});
