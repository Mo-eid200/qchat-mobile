import { BlurView } from "expo-blur";
import { useEffect, useRef, useState } from "react";
import { Platform, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  cancelAnimation,
  runOnJS,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";
import { useColors } from "../constants/colors";
import { useTheme } from "../context/ThemeContext";

const AnimatedPath = Animated.createAnimatedComponent(Path);

const DEFAULT_ICON_SIZE = 24;
const DEFAULT_WAVE_SCALE = 1.9;
// 90% of a phone; on tablets a comfortable side panel, not the whole screen
const panelWidthFor = (screenW: number) => Math.min(screenW * 0.9, 440);

const BULGE_DRAG_DISTANCE = 40;
const OPEN_DRAG_DISTANCE = 140;
const CLOSE_DRAG_DISTANCE = 150;
// settles softly with no bounce; closing eases out instead of stopping hard
const SETTLE_SPRING = { damping: 26, stiffness: 220, mass: 0.9, overshootClamping: true };
const CLOSE_TIMING = { duration: 320, easing: Easing.bezier(0.4, 0, 0.2, 1) };

const PARALLAX_FACTOR = 0.03;

type Side = "left" | "right";

function buildWavePath(
  side: Side,
  bulge: number,
  touchY: number,
  waveHalf: number,
  screenW: number,
  screenH: number
): string {
  "worklet";
  const top = Math.max(0, touchY - waveHalf);
  const bottom = Math.min(screenH, touchY + waveHalf);

  if (side === "left") {
    return `M0,0 L0,${top} Q${bulge},${touchY} 0,${bottom} L0,${screenH} Z`;
  }
  return `M${screenW},0 L${screenW},${top} Q${screenW - bulge},${touchY} ${screenW},${bottom} L${screenW},${screenH} Z`;
}

function buildInnerWavePath(
  side: Side,
  bulge: number,
  touchY: number,
  panelH: number,
  waveHalf: number,
  panelW: number
): string {
  "worklet";
  const top = Math.max(0, touchY - waveHalf);
  const bottom = Math.min(panelH, touchY + waveHalf);
  const edgeX = side === "left" ? panelW : 0;
  const controlX = side === "left" ? panelW - bulge : bulge;

  if (side === "left") {
    return `M${panelW},0 L${edgeX},0 L${edgeX},${top} Q${controlX},${touchY} ${edgeX},${bottom} L${edgeX},${panelH} L${panelW},${panelH} Z`;
  }
  return `M0,0 L${edgeX},0 L${edgeX},${top} Q${controlX},${touchY} ${edgeX},${bottom} L${edgeX},${panelH} L0,${panelH} Z`;
}

export default function LiquidEdgeTab({
  side,
  icon,
  panelContent,
  iconSize = DEFAULT_ICON_SIZE,
  waveScale = DEFAULT_WAVE_SCALE,
  curveHeight,
  disabled = false,
  onOpenChange,
  bottomInset = 0,
  topInset = 0,
  screenHeight,
  compact = false,
}: {
  side: Side;
  icon: React.ReactNode;
  panelContent: React.ReactNode;
  iconSize?: number;
  waveScale?: number;
  curveHeight?: number;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
  // 🔧 مضافة -- ارتفاع بالبكسل بيتقتطع من أسفل منطقة سحب اللسان (edge
  // zone) عشان متتداخلش أبدًا مع منطقة الفوتر، مهما كان ارتفاعه على
  // كل جهاز. بيتبعت من الشاشة نفسها (chat.tsx) عن طريق onLayout.
  bottomInset?: number;
  // 🔧 مضافة -- نفس فكرة bottomInset بالظبط بس من فوق، عشان منطقة
  // سحب اللسان توقف تحت الهيدر ومتتداخلش مع لمسات أزراره.
  topInset?: number;
  // 🔧 مضافة -- الارتفاع الحقيقي المقاس للحاوية (مش windowH الثابتة)
  // عشان حسبة القائمة تبقى دقيقة 100% بغض النظر عن الجهاز.
  screenHeight?: number;
  /** while reading a conversation: a slim edge with no icon, so it never
   *  covers the text; it still opens with the same swipe */
  compact?: boolean;
}) {
  const colors = useColors();
  // read live, so a turned tablet or an opened foldable gets the right shape
  const { width: screenW, height: windowH } = useWindowDimensions();
  const panelW = panelWidthFor(screenW);
  const defaultTouchY = windowH * 0.15;
  const { scheme } = useTheme();
  // 🔧 لو الارتفاع الحقيقي المقاس لسه مايوصلش (أول رندر قبل onLayout)،
  // نستخدم windowH كـ fallback مؤقت بس -- بمجرد ما يوصل الرقم الحقيقي
  // من الشاشة، بيبقى هو المستخدم دايمًا.
  const effectiveScreenH = screenHeight && screenHeight > 0 ? screenHeight : windowH;
  const iconWrapSize = iconSize + 10;
  const restBulge = compact ? 12 : iconWrapSize / 2 + 12;
  const restIcon = compact ? 0 : 1;
  const waveHalf = curveHeight ?? iconWrapSize * waveScale;

  const bulge = useSharedValue(restBulge);
  const touchY = useSharedValue(defaultTouchY);
  const reveal = useSharedValue(0);
  const dragging = useSharedValue(false);

  const closeBulge = useSharedValue(0);
  // 🔧 مضاف -- إشارة صريحة بتتفعّل بس لما الـ Spring يخلّص فعليًا
  // (مش تخمين رقمي زي reveal.value >= 0.999 اللي ممكن ميتحققش أبدًا
  // لو الـ Spring استقر عند رقم قريب من 1 بس مش 1 بالظبط).
  const settled = useSharedValue(false);

  const iconOpacity = useSharedValue(restIcon);
  const waveOpacity = useSharedValue(1);

  const [isOpen, setIsOpenState] = useState(false);
  const closingRef = useRef(false);

  function openJS() {
    closingRef.current = false;
    setIsOpenState(true);
    onOpenChange?.(true);
    iconOpacity.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.ease) });
    waveOpacity.value = withTiming(0, { duration: 250, easing: Easing.out(Easing.ease) });
  }

  function closeJS() {
    if (closingRef.current) return;
    closingRef.current = true;

    cancelAnimation(reveal);
    cancelAnimation(bulge);
    cancelAnimation(closeBulge);

    setIsOpenState(false);
    onOpenChange?.(false);
    touchY.value = defaultTouchY;
    settled.value = false;

    iconOpacity.value = withTiming(restIcon, { duration: 250, easing: Easing.out(Easing.ease) });
    waveOpacity.value = withTiming(1, { duration: 250, easing: Easing.out(Easing.ease) });
  }

  // reading mode on/off: glide to the new resting shape
  useEffect(() => {
    if (isOpen) return;
    bulge.value = withSpring(restBulge, SETTLE_SPRING);
    iconOpacity.value = withTiming(restIcon, { duration: 260, easing: Easing.out(Easing.ease) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compact]);

  // the screen changed size: put the tab back at its height
  useEffect(() => {
    if (!isOpen) touchY.value = defaultTouchY;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultTouchY]);

  useEffect(() => {
    if (disabled && isOpen) {
      cancelAnimation(reveal);
      cancelAnimation(bulge);
      cancelAnimation(closeBulge);
      cancelAnimation(iconOpacity);
      cancelAnimation(waveOpacity);

      reveal.value = 0;
      bulge.value = restBulge;
      closeBulge.value = 0;
      dragging.value = false;
      touchY.value = defaultTouchY;
      iconOpacity.value = restIcon;
      waveOpacity.value = 1;
      closingRef.current = false;
      setIsOpenState(false);
    }
  }, [disabled]);

  const openGesture = Gesture.Pan()
    .onBegin((e) => {
      cancelAnimation(reveal);
      cancelAnimation(bulge);
      touchY.value = e.absoluteY;
    })
    .onUpdate((e) => {
      touchY.value = e.absoluteY;

      const dragDistance = side === "left" ? e.translationX : -e.translationX;
      if (dragDistance <= 0) return;

      if (!dragging.value) {
        dragging.value = true;
        settled.value = false;
        runOnJS(openJS)();
      }

      bulge.value = restBulge + Math.min(dragDistance, BULGE_DRAG_DISTANCE);

      const openDrag = dragDistance - BULGE_DRAG_DISTANCE;
      reveal.value = Math.max(0, Math.min(1, openDrag / OPEN_DRAG_DISTANCE));
    })
    .onEnd(() => {
      // 🔧 مضافة -- لو اللمسة أصلاً ماعملتش سحب حقيقي (تاب عادي أو
      // لمسة عابرة)، رجّع اللسان لمكانه الافتراضي بدل ما يفضل واقف
      // في مكان آخر لمسة حصلت فيه بالغلط.
      if (!dragging.value) {
        touchY.value = withTiming(defaultTouchY, {
          duration: 200,
          easing: Easing.out(Easing.ease),
        });
        return;
      }

      if (reveal.value > 0.5) {
        reveal.value = withSpring(1, SETTLE_SPRING, (finished) => {
          if (finished) settled.value = true;
        });
        bulge.value = withSpring(restBulge, SETTLE_SPRING);
        dragging.value = false;
      } else {
        cancelAnimation(reveal);
        cancelAnimation(bulge);
        settled.value = false;

        reveal.value = withTiming(0, CLOSE_TIMING, (finished) => {
          if (finished) {
            runOnJS(closeJS)();
            bulge.value = restBulge;
            closeBulge.value = 0;
            dragging.value = false;
          }
        });
      }
    })
    .onFinalize((e, success) => {
      if (!success && dragging.value) {
        cancelAnimation(reveal);
        cancelAnimation(bulge);
        settled.value = false;
        reveal.value = withTiming(0, CLOSE_TIMING, (finished) => {
          if (finished) runOnJS(closeJS)();
        });
        bulge.value = restBulge;
        dragging.value = false;
      }
    })
    .activeOffsetX(side === "left" ? [-1000, 3] : [-3, 1000]);

  const closeGesture = Gesture.Pan()
    // 🔧 الحل الجذري -- كان الشريط ده (44px عند حافة القائمة) بياخد
    // أي لمسة عادية (تاب) قبل ما توصل للزرار اللي تحته، حتى من غير
    // سحب خالص. إضافة activeOffsetX هنا (بالظبط زي منطق openGesture)
    // بتخلي الـ Gesture مايتفعّلش إلا لو فيه سحب حقيقي بمسافة 8px
    // على الأقل في اتجاه القفل -- أي تاب عادي بيعدي عادي للعنصر
    // اللي تحته من غير ما يتاخد منه.
    .activeOffsetX(side === "left" ? [-3, 1000] : [-1000, 3])
    .onUpdate((e) => {
      const dragIn = side === "left" ? -e.translationX : e.translationX;
      if (dragIn <= 0) {
        closeBulge.value = 0;
        return;
      }
      settled.value = false;
      closeBulge.value = Math.min(dragIn, 70);
      reveal.value = Math.max(0, 1 - Math.min(dragIn, CLOSE_DRAG_DISTANCE) / CLOSE_DRAG_DISTANCE);
    })
    .onEnd(() => {
      if (reveal.value < 0.5) {
        cancelAnimation(reveal);
        cancelAnimation(closeBulge);
        settled.value = false;

        reveal.value = withTiming(0, CLOSE_TIMING, (finished) => {
          if (finished) {
            runOnJS(closeJS)();
            bulge.value = restBulge;
            closeBulge.value = 0;
            dragging.value = false;
          }
        });
      } else {
        reveal.value = withSpring(1, SETTLE_SPRING, (finished) => {
          if (finished) settled.value = true;
        });
        closeBulge.value = withTiming(0, { duration: 180 });
      }
    });

  function closeOnBackdropTap() {
    if (closingRef.current) return;

    cancelAnimation(reveal);
    cancelAnimation(bulge);
    cancelAnimation(closeBulge);
    settled.value = false;

    reveal.value = withTiming(0, CLOSE_TIMING, (finished) => {
      if (finished) {
        runOnJS(closeJS)();
        bulge.value = restBulge;
        closeBulge.value = 0;
        dragging.value = false;
      }
    });
  }

  const waveProps = useAnimatedProps(() => ({
    d: buildWavePath(side, bulge.value, touchY.value, waveHalf, screenW, windowH),
  }));

  const closeWaveProps = useAnimatedProps(() => ({
    d: buildInnerWavePath(side, closeBulge.value, defaultTouchY, windowH, waveHalf, panelW),
  }));

  const iconStyle = useAnimatedStyle(() => {
    const offset = bulge.value - iconWrapSize / 2;
    return {
      top: touchY.value - iconWrapSize / 2,
      ...(side === "left" ? { left: offset } : { right: offset }),
      transform: [
        {
          // at rest the mark sits exactly in the middle of its curve
          translateY: (touchY.value - defaultTouchY) * PARALLAX_FACTOR,
        },
      ],
    };
  });

  const waveStyle = useAnimatedStyle(() => ({
    opacity: waveOpacity.value,
  }));

  const iconWrapStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
  }));

  // 🔧 قبل كده كانت height/top بتوصل لـ windowH/0 بالظبط لما القائمة
  // تتفتح خالص (تغطي الشاشة كلها من فوق لتحت)، من غير ما تاخد بالها
  // من topInset/bottomInset خالص. دلوقتي بتوقف بالظبط عند حدود
  // الهيدر (topInset) والفوتر (bottomInset) -- المسار وهي بتتفتح
  // (من نقطة اللمس) فضل زي ما هو تمامًا، بس النقطة النهائية بس اتغيّرت.
  // 🔧 دمج الطريقتين: طول فترة الحركة (reveal من 0 لحد ~1) بنستخدم
  // height (زي الأصل بالظبط) -- ده اللي بيضمن صفر مضبوط 100% وهي
  // مقفولة، بغض النظر عن أي فرق بسيط بين windowH المخزّن والارتفاع
  // الحقيقي. بس عند الاستقرار الكامل (القائمة مفتوحة بالكامل ووقفت)
  // بنحوّل لـ top+bottom عشان نضمن محاذاة دقيقة 100% مع الهيدر
  // والفوتر الفعليين مهما كان الجهاز.
  const panelStyle = useAnimatedStyle(() => {
    const width = 80 + reveal.value * (panelW - 80);
    const borderRadius = 22 + 18 * (1 - reveal.value);

    // 🔧 دلوقتي الاتنين (أثناء الحركة وعند الاستقرار) بيستخدموا نفس
    // المصدر الدقيق (effectiveScreenH المقاس فعليًا) بدل windowH
    // الثابتة -- فمفيش تضارب بين حالتين بيحسبوا بطريقتين مختلفتين.
    return {
      width,
      height: reveal.value * (effectiveScreenH - topInset - bottomInset),
      top: touchY.value * (1 - reveal.value) + topInset * reveal.value,
      borderRadius,
    };
  });

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
  }));

  if (disabled && !isOpen) {
    return null;
  }

  return (
    <>
      <GestureDetector gesture={openGesture}>
        <View
          style={[
            styles.edgeZone,
            side === "left" ? styles.edgeLeft : styles.edgeRight,
            // 🔧 كانت منطقة اللمس ممتدة من الهيدر لحد الفوتر كامل --
            // تمام وقت شاشة الترحيب (مفيهاش حاجة عند الحواف)، بس في
            // شاشة الشات بقت بتتلخبط مع أزرار الرسايل (Copy/لايك..)
            // وزرار "..." في الهيدر. دلوقتي بقت شريط ضيّق (140px) حوالين
            // مكان الأيقونة الفعلي بس (defaultTouchY) -- المستخدم
            // لازم يمسك من نفس المكان اللي شايف الأيقونة فيه بالظبط،
            // وأي حتة تانية في الشاشة تفضل شغالة عادي من غير أي تعارض.
            {
              top: Math.max(topInset, defaultTouchY - 70),
              height: 140,
            },
          ]}
          pointerEvents={isOpen ? "none" : "auto"}
        >
          <Animated.View style={[{ position: "absolute", width: "100%", height: "100%" }, waveStyle]}>
            <Svg
              width={screenW}
              height={windowH}
              style={[
                { position: "absolute", top: 0, bottom: 0 },
                side === "left" ? { left: 0 } : { right: 0 },
              ]}
              pointerEvents="none"
            >
              <AnimatedPath animatedProps={waveProps} fill={`${colors.accentBlue}52`} />
            </Svg>
          </Animated.View>

          <Animated.View
            style={[
              styles.iconWrap,
              { width: iconWrapSize, height: iconWrapSize, borderRadius: iconWrapSize / 2 },
              iconWrapStyle,
              iconStyle,
            ]}
            pointerEvents="none"
          >
            {icon}
          </Animated.View>
        </View>
      </GestureDetector>

      <Animated.View
        style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, backdropStyle]}
        pointerEvents={isOpen ? "auto" : "none"}
        onTouchStart={closeOnBackdropTap}
      >
        <View style={[{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }, styles.backdrop]} />
      </Animated.View>

      <Animated.View
        style={[styles.panelWrap, side === "left" ? { left: 0 } : { right: 0 }, panelStyle]}
        pointerEvents={isOpen ? "auto" : "none"}
      >
        {Platform.OS === "ios" ? (
          <BlurView intensity={40} tint={scheme === "light" ? "light" : "dark"} style={styles.blur}>
            <View style={[styles.panelTint, { backgroundColor: colors.panelTint }]}>
              <View style={{ width: panelW, height: Math.max(0, effectiveScreenH - topInset - bottomInset) }}>{panelContent}</View>
            </View>
          </BlurView>
        ) : (
          <View style={[styles.panelTint, { backgroundColor: colors.panelTint }]}>
            <View style={{ width: panelW, height: Math.max(0, effectiveScreenH - topInset - bottomInset) }}>{panelContent}</View>
          </View>
        )}

        <GestureDetector gesture={closeGesture}>
          <View style={[styles.closeZone, side === "left" ? styles.closeZoneLeft : styles.closeZoneRight]}>
            <Svg
              width={panelW}
              height={windowH}
              style={[
                { position: "absolute", top: 0, bottom: 0 },
                side === "left" ? { left: 0 } : { right: 0 },
              ]}
              pointerEvents="none"
            >
              <AnimatedPath animatedProps={closeWaveProps} fill={`${colors.textPrimary}1A`} />
            </Svg>
          </View>
        </GestureDetector>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  edgeZone: {
    position: "absolute",
    width: 44,
    overflow: "visible",
    zIndex: 40,
  },
  edgeLeft: { left: 0 },
  edgeRight: { right: 0 },
  iconWrap: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  backdrop: {
    backgroundColor: "rgba(5,7,15,0.5)",
  },
  panelWrap: {
    position: "absolute",
    overflow: "hidden",
    zIndex: 50,
  },
  blur: { flex: 1 },
  // 🔧 كانت 0.35 -- شفافة جدًا فبيبان محتوى الشاشة اللي وراها ويلغبط
  // النظر. رفعناها قريب من صلب عشان تبقى واضحة ومريحة للقراءة.
  panelTint: {
    flex: 1,
    backgroundColor: "rgba(10,11,15,0.94)",
  },
  closeZone: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 44,
    zIndex: 60,
  },
  closeZoneLeft: { right: 0 },
  closeZoneRight: { left: 0 },
});
