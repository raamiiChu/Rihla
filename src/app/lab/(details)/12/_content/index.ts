import { type Localised, useLabLocale } from "@/app/lab/_i18n";
import enGB from "./notes.en-GB";
import zhTW from "./notes.zh-TW";
import type { Unit12Content } from "./types";

const CONTENT: Localised<Unit12Content> = {
  "en-GB": enGB,
  "zh-TW": zhTW,
};

/** Unit 12's notes in the current locale. Server Components only. */
const useUnit12Content = () => CONTENT[useLabLocale()];

export {
  getApiTable,
  getOverlapTable,
  getToneCaseTable,
  getToneMappingTable,
} from "./tables";
export { useUnit12Content };
