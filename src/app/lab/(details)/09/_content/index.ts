import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit09Content } from "./types";

const CONTENT: Localised<Unit09Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/**
 * Unit 09's notes in the current locale. Server Components only: client
 * components get their strings through props, so the notes stay out of the
 * browser bundle.
 */
const useUnit09Content = () => CONTENT[useLabLocale()];

export { getMeasurementTable } from "./tables";
export { useUnit09Content };
