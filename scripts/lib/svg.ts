import { DOMParser, type Element, type Node } from "@xmldom/xmldom";
import svgpath from "svgpath";

/** Containers whose paths are never drawn as they stand. */
const NOT_DRAWN = new Set(["defs", "clipPath"]);

/** `display: none` in a `style`, among any other properties, any spacing. */
const STYLE_DISPLAY_NONE = /(?:^|;)\s*display\s*:\s*none\s*(?:;|$)/;

const isElement = (node: Node | null): node is Element => node?.nodeType === 1;

const isHidden = (element: Element) =>
  element.getAttribute("display") === "none" ||
  STYLE_DISPLAY_NONE.test(element.getAttribute("style") ?? "");

/**
 * The transforms from the root down to `path`, as one string ready for
 * svgpath, or `null` when the path is not drawn at all.
 *
 * Walks up from the path, putting each transform in front of those already
 * found: the result reads outermost first, and since `transform="A B"` is
 * A · B, the innermost acts on the point first, as nesting means.
 */
const getTransformChain = (path: Element): string | null => {
  const transforms: string[] = [];

  for (
    let element: Node | null = path;
    isElement(element);
    element = element.parentNode
  ) {
    if (NOT_DRAWN.has(element.localName ?? "") || isHidden(element)) {
      return null;
    }

    const transform = element.getAttribute("transform");
    if (transform) {
      transforms.unshift(transform);
    }
  }

  return transforms.join(" ");
};

/**
 * Every visible `<path>` in an SVG, with each one's transforms baked into its
 * coordinates: the other way into the glyph pipeline, alongside fontkit's
 * `layoutText`, for compositions laid out by hand in Figma.
 *
 * - Transforms: each `<g>` between the root and the path, and the path's
 *   own, are combined outermost first (an SVG `transform="A B"` means A · B,
 *   so B acts on the point first), then baked in with `svgpath`.
 * - Commands come back absolute: `splitContours` rejects a relative `m`.
 * - Coordinates stay as SVG has them, Y down, like `layoutText`'s; the one
 *   flip happens when the JSON is written.
 * - Paths come back in document order. Nothing here sorts them: the
 *   pipeline sorts contours right to left after splitting.
 * - Skipped: anything inside `<defs>` or `<clipPath>`, and anything hidden
 *   by `display:none` on itself or an ancestor, as a `style` or an attribute.
 *
 * @param svg The SVG file's text.
 * @returns One `d` per path, absolute, with no transform left to apply.
 * @throws {Error} When a `<text>` is left: the text was not converted to
 *   paths (Path → Object to Path).
 * @throws {RangeError} When there is no visible path at all.
 */
export const readSvgPaths = (svg: string): string[] => {
  const document = new DOMParser().parseFromString(svg, "image/svg+xml");

  // Checked first: live text means the composition was saved before being
  // turned into outlines, and its paths, if any, are not the whole of it.
  if (document.getElementsByTagName("text").length > 0) {
    throw new Error(
      "readSvgPaths: the SVG still has <text>; convert it with Path → Object to Path before saving",
    );
  }

  const paths: string[] = [];

  for (const path of Array.from(document.getElementsByTagName("path"))) {
    const transform = getTransformChain(path);
    if (transform === null) {
      continue;
    }

    paths.push(
      svgpath(path.getAttribute("d") ?? "")
        .transform(transform)
        .abs()
        .toString(),
    );
  }

  if (paths.length === 0) {
    throw new RangeError("readSvgPaths: the SVG has no visible <path>");
  }

  return paths;
};
