import { useRef } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

// =====================================================================
// One motion language for the whole app: things rise softly into place,
// lists arrive one after another, buttons give a small press, and layout
// changes glide instead of jumping. Everything follows the phone's
// "Reduce motion" setting automatically.
// =====================================================================

const EASE = Easing.bezier(0.22, 1, 0.36, 1);

/** a message, card or block appearing */
export const enterUp = (delay = 0) =>
  FadeInDown.duration(380).delay(delay).easing(EASE).withInitialValues({ transform: [{ translateY: 12 }] }).reduceMotion(ReduceMotion.System);

/** something arriving from below the content (sheets' footers, toasts) */
export const enterFromBelow = (delay = 0) => FadeInUp.duration(360).delay(delay).easing(EASE).reduceMotion(ReduceMotion.System);

/** a quiet fade, for overlays and states */
export const enterFade = (delay = 0) => FadeIn.duration(260).delay(delay).easing(EASE).reduceMotion(ReduceMotion.System);

export const exitFade = FadeOut.duration(180).reduceMotion(ReduceMotion.System);

/** items of a list arriving one after another (capped so long lists stay quick) */
export const stagger = (index: number, step = 45) => enterUp(Math.min(index, 10) * step);

/** layout changes (rows added / removed, cards expanding) glide into place */
export const glide = LinearTransition.duration(260).easing(EASE).reduceMotion(ReduceMotion.System);

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A Pressable that dips slightly when pressed and springs back, like native controls. */
export function PressableScale({
  style,
  scaleTo = 0.97,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: PressableProps & { style?: StyleProp<ViewStyle>; scaleTo?: number; children?: React.ReactNode }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        scale.value = withTiming(scaleTo, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.value = withSpring(1, { damping: 14, stiffness: 260 });
        onPressOut?.(e);
      }}
      style={[style, animated]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** true only for things created after this screen mounted: history loads
 *  instantly, new messages animate in */
export function useIsNew() {
  const mountedAt = useRef(Date.now()).current;
  return (createdAt?: number) => !!createdAt && createdAt >= mountedAt - 500;
}
