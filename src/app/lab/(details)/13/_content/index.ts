import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit13Content } from "./types";

const CONTENT: Localised<Unit13Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/** Unit 13's notes in the current locale. Server Components only. */
const useUnit13Content = () => CONTENT[useLabLocale()];

export { useUnit13Content };
