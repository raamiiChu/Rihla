import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit15Content } from "./types";

const CONTENT: Localised<Unit15Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/** Unit 15's notes in the current locale. Server Components only. */
const useUnit15Content = () => CONTENT[useLabLocale()];

export { useUnit15Content };
