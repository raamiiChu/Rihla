import { useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { PatternsContent } from "./types";

const CONTENT = { "zh-TW": zhTW, "en-GB": enGB } as const;

/** Works in Server Components only, like the units' content hooks. */
export const usePatternsContent = (): PatternsContent =>
  CONTENT[useLabLocale()];
