import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit14Content } from "./types";

const CONTENT: Localised<Unit14Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/** Unit 14's notes in the current locale. Server Components only. */
const useUnit14Content = () => CONTENT[useLabLocale()];

export { useUnit14Content };
