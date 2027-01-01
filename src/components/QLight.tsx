import { useId } from "react";
import Animated, { interpolate, useAnimatedProps, type SharedValue } from "react-native-reanimated";
import Svg, { ClipPath, Defs, G, Path } from "react-native-svg";
import { Q_BOX, Q_PATH } from "./QMark";

// The light that runs round the gold Q: once round the bowl, then out along
// the tail, always inside the letter. Laid exactly over a Q of the same
// height; `p` goes from 0 to 1. The opening and the header both use it.

// the line the light follows: down the middle of the bowl, once round from
// the lower right, then out along the tail
const LIGHT_PATH =
  "M300 -18 C170 -50 122 -180 122 -350 C122 -550 220 -682 377 -682 C534 -682 630 -550 630 -350 C630 -150 540 -18 377 -18 C300 -18 230 20 190 64 C330 40 470 90 590 150 C660 176 720 150 774 104";
const LIGHT_LEN = 2645;
const TAIL = 760;

const AnimatedPath = Animated.createAnimatedComponent(Path);

function Comet({ p, length, width, color, opacity }: { p: SharedValue<number>; length: number; width: number; color: string; opacity: number }) {
  const props = useAnimatedProps(() => ({
    // the head of every layer is at the same point; longer layers trail behind
    strokeDashoffset: length - p.value * (LIGHT_LEN + TAIL),
    strokeOpacity: opacity * interpolate(p.value, [0, 0.08, 0.86, 1], [0, 1, 1, 0]),
  }));
  return (
    <AnimatedPath
      animatedProps={props}
      d={LIGHT_PATH}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray={[length, LIGHT_LEN * 2]}
    />
  );
}

export function QLight({ p, height }: { p: SharedValue<number>; height: number }) {
  // its own name, so two lights on screen never share one clip
  const clip = `q-shape-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <Svg width={(height * Q_BOX.w) / Q_BOX.h} height={height} viewBox={`${Q_BOX.x} ${Q_BOX.y} ${Q_BOX.w} ${Q_BOX.h}`}>
      <Defs>
        <ClipPath id={clip}>
          <Path d={Q_PATH} />
        </ClipPath>
      </Defs>
      <G clipPath={`url(#${clip})`}>
        <Comet p={p} length={TAIL} width={170} color="#fff0c4" opacity={0.3} />
        <Comet p={p} length={500} width={96} color="#fff6dc" opacity={0.5} />
        <Comet p={p} length={250} width={40} color="#ffffff" opacity={1} />
      </G>
    </Svg>
  );
}
