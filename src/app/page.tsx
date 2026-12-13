import { SmoothScroll } from "@/components";
import {
  Header,
  JumpMask,
  ReducedFade,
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
  return (
    <>
      <Header />

      <main style={{ height: `${SCROLL_LENGTH_SCREENS * 100}dvh` }}>
        <JumpMaskProvider>
          <SceneLoader />
          <ReducedFade />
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
