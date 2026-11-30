import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit10Content } from "./types";

const CONTENT: Localised<Unit10Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/**
 * Unit 10's notes in the current locale. Server Components only: client
 * components get their strings through props, so the notes stay out of the
 * browser bundle.
 */
const useUnit10Content = () => CONTENT[useLabLocale()];

export { getContourTable } from "./tables";
export { useUnit10Content };
