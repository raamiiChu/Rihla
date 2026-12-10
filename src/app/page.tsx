import { getTranslations } from "next-intl/server";
import { LocaleSwitcher, SmoothScroll } from "@/components";
import {
  JumpMask,
  SceneLoader,
  ScrollHint,
  SkipButton,
  StationNav,
  StationStops,
} from "./_components";
import { JumpMaskProvider } from "./_contexts/JumpMaskProvider";

/**
 * The journey's scroll length, in screen heights. A first guess, to be tuned
 * with the timeline's weights once the scenes exist.
 */
const SCROLL_LENGTH_SCREENS = 30;

export default async function Home() {
  const t = await getTranslations("home");

  return (
    <>
      <header className="pointer-events-none fixed inset-x-6 top-10 z-20 flex items-start justify-between sm:inset-x-[4vw]">
        <h1 className="flex flex-col">
          <i lang="en" className="text-2xl">
            Rihla
          </i>
          <span className="text-sm text-muted-foreground">{t("subtitle")}</span>
        </h1>
        <div className="pointer-events-auto">
          <LocaleSwitcher />
        </div>
      </header>

      <main style={{ height: `${SCROLL_LENGTH_SCREENS * 100}dvh` }}>
        <JumpMaskProvider>
          <SceneLoader />
          <ScrollHint />
          <StationStops />
          <SkipButton />
          <StationNav />
          <JumpMask />
        </JumpMaskProvider>
      </main>

      <SmoothScroll />
    </>
  );
}
