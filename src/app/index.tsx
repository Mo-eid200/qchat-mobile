import * as Updates from "expo-updates";
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { PTSerif_400Regular, PTSerif_700Bold } from "@expo-google-fonts/pt-serif";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import { useFonts } from "expo-font";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  View,
  type ViewStyle,
} from "react-native";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { LOGO_SIZE } from "../constants/sizes";
import { getStoredToken } from "../lib/api/authStorage";
import { GoldQLogo } from "../components/GoldQLogo";

const LOGO_SOURCE = require("../../assets/corelogo.png");
const WORD = "QCHAT".split("");
const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

type StarDef = {
  id: string;
  x: number;
  y: number;
  radius: number;
  color: string;
  phase: number;
  speed: number;
};

const STAR_COLORS = ["#60a5fa", "#a78bfa", "#f472b6", "#fbbf24", "#34d399"];

function makeStars(count: number): StarDef[] {
  const stars: StarDef[] = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      id: `s${i}`,
      x: Math.random() * SCREEN_W,
      // 🔧 كانت النجوم بتتوزّع بس في أعلى 60% من الشاشة، فربع
      // الشاشة السفلي كان بيبان فاضي/سادة. دلوقتي بتغطي الشاشة كلها.
      y: Math.random() * SCREEN_H,
      radius: 0.8 + Math.random() * 1.2,
      color: STAR_COLORS[i % STAR_COLORS.length],
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.4,
    });
  }
  return stars;
}

const STARS = makeStars(35);

function twinkle(star: StarDef, t: number): number {
  return 0.6 + Math.sin(t * star.speed + star.phase) * 0.3;
}

function AnimatedLetter({
  char,
  index,
  isSpecial,
}: {
  char: string;
  index: number;
  isSpecial?: boolean;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(600 + index * 60),
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: true,
        friction: 6,
        tension: 75,
      }),
    ]).start();
  }, [index]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-16, 0],
  });

  const scale = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1.5, 0.95, 1],
  });

  return (
    <Animated.Text
      style={[
        styles.letter,
        isSpecial && styles.letterQ,
        {
          opacity: progress,
          transform: [{ translateY }, { scale }],
        },
      ]}
    >
      {char}
    </Animated.Text>
  );
}

function WelcomeText() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 600,
      delay: 300,
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <Animated.Text
      style={[
        styles.welcome,
        {
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      Welcome to
    </Animated.Text>
  );
}

function SubtitleText() {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 600,
      delay: 200,
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  return (
    <Animated.Text
      style={[
        styles.subtitle,
        {
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      Meet Quark
    </Animated.Text>
  );
}

/** Fetch a published update (waits at most 3.5s) and restart into it. */
async function applyPublishedUpdate(): Promise<boolean> {
  if (__DEV__ || !Updates.isEnabled) return false;
  try {
    const fetched = await Promise.race([
      (async () => {
        const check = await Updates.checkForUpdateAsync();
        if (!check.isAvailable) return false;
        const result = await Updates.fetchUpdateAsync();
        return result.isNew;
      })(),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3500)),
    ]);
    if (fetched) {
      await Updates.reloadAsync();
      return true;
    }
  } catch {
    // offline or no update server: carry on with what's installed
  }
  return false;
}

export default function LoaderScreen() {
  const router = useRouter();

  const [fontsLoaded] = useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    Cairo_400Regular,
    Cairo_600SemiBold,
    Cairo_700Bold,
    SpaceGrotesk_700Bold,
    PTSerif_700Bold,
    PTSerif_400Regular,
  });

  const [, setTick] = useState(0);
  const tRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    function loop() {
      tRef.current += 0.016;
      setTick(tRef.current);
      frameRef.current = requestAnimationFrame(loop);
    }
    frameRef.current = requestAnimationFrame(loop);
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  useEffect(() => {
    async function checkAuthAndNavigate() {
      const started = Date.now();
      // a fix we published is put in right here, during this start screen,
      // instead of on the launch after next
      const [token, reloading] = await Promise.all([getStoredToken(), applyPublishedUpdate()]);
      if (reloading) return;
      setTimeout(() => {
        if (token) {
          router.replace("/chat");
        } else {
          router.replace("/login");
        }
      }, Math.max(0, 2000 - (Date.now() - started)));
    }
    checkAuthAndNavigate();
  }, [router]);

  if (!fontsLoaded) return <View style={styles.container} />;

  const t = tRef.current;

  return (
    <View style={styles.container}>
      {/* Background Gradient */}
            <LinearGradient
        colors={["#05070f", "#12101a", "#05070f"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Starfield */}
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          {STARS.map((star) => (
            <RadialGradient
              key={star.id}
              id={`glow-${star.id}`}
              cx="50%"
              cy="50%"
              r="50%"
            >
              <Stop offset="0%" stopColor={star.color} stopOpacity={0.8} />
              <Stop offset="100%" stopColor={star.color} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>

        {/* Glow halos */}
        {STARS.map((star) => {
          const o = twinkle(star, t);
          return (
            <Circle
              key={`glow-${star.id}`}
              cx={star.x}
              cy={star.y}
              r={star.radius * 3.5}
              fill={`url(#glow-${star.id})`}
              opacity={o * 0.5}
            />
          );
        })}

        {/* Star cores */}
        {STARS.map((star) => {
          const o = twinkle(star, t);
          return (
            <Circle
              key={`core-${star.id}`}
              cx={star.x}
              cy={star.y}
              r={star.radius}
              fill={star.color}
              opacity={o}
            />
          );
        })}
      </Svg>

      {/* Content */}
            <View style={styles.content}>
        <WelcomeText />
        <SubtitleText />

        <View style={styles.logoWrap}>
          <Image
            source={LOGO_SOURCE}
            style={styles.logoImage}
            resizeMode="contain"
          />
        </View>
        <View style={styles.word}>
          <GoldQLogo size={60} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#05070f",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  } as ViewStyle,
  content: {
    alignItems: "center",
    justifyContent: "center",
  },
  welcome: {
    fontFamily: "PTSerif_700Bold",
    fontSize: 42,
    color: "#f1f5f9",
    marginBottom: 2,
    letterSpacing: 0.5,
    lineHeight: 52,
  },
  headingQ: {
    color: "#d4af37",
  },
  subtitle: {
    fontFamily: "PTSerif_400Regular",
    fontSize: 14,
    color: "#64748b",
    marginTop: 14,
    letterSpacing: 0.3,
    lineHeight: 20,
  },
  logoWrap: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoImage: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
  },
  word: {
    flexDirection: "row",
    alignItems: "flex-end",
    marginTop: 12,
  },
  // 🔧 كلمة "QCHAT" بخط PT Serif (نفس خط اسم البراند في الهيدر) --
  // إحساس متسق للحظة ظهور الاسم في كل مكان في التطبيق.
  // 🔧 اللون الدهبي بقى على "QCHAT" كلها مش بس حرف الـ Q. وlineHeight
  // اتزوّد عشان يستوعب حرف الـ Q في PT Serif (ذيله طويل وكان بيتقصّ).
  letter: {
    fontFamily: "PTSerif_700Bold",
    fontSize: 44,
    color: "#e2e8f0",
    letterSpacing: 2,
    lineHeight: 64,
  },
  letterQ: {
    fontSize: 56,
    color: "#d4af37",
    marginRight: 4,
    lineHeight: 72,
  },
});