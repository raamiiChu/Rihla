import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit16Content } from "./types";

const CONTENT: Localised<Unit16Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/** Unit 16's notes in the current locale. Server Components only. */
const useUnit16Content = () => CONTENT[useLabLocale()];

export { useUnit16Content };
