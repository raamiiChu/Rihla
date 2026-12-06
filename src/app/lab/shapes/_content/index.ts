import { useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { ShapesContent } from "./types";

const CONTENT = { "zh-TW": zhTW, "en-GB": enGB } as const;

/** Works in Server Components only; previews get plain strings as props. */
export const useShapesContent = (): ShapesContent => CONTENT[useLabLocale()];
