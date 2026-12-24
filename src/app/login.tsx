import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { MIN_AGE, readBirthday } from "../lib/birthday";
import { useFonts } from "expo-font";
import {
  Cairo_400Regular,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import { SpaceGrotesk_700Bold } from "@expo-google-fonts/space-grotesk";
import { PTSerif_400Regular, PTSerif_700Bold } from "@expo-google-fonts/pt-serif";
import { LinearGradient } from "expo-linear-gradient";
import MaskedView from "@react-native-masked-view/masked-view";
import * as Linking from "expo-linking";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Animated,
  Image,
  KeyboardAvoidingView,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import {
  API_BASE_URL,
  apiLogin,
  apiRegister,
  MfaRequiredError,
  pickTokenFromResponse,
  saveBirthday,
  verifyMfaLogin,
} from "../lib/api/authApi";
import { setStoredToken } from "../lib/api/authStorage";
import { queryClient } from "../lib/queryClient";

import LanguagePicker from "../components/LanguagePicker";
import { useTranslation } from "../i18n/useTranslation";

const LOGO_SOURCE = require("../../assets/corelogo.png");

type Mode = "signin" | "signup";


/** "YYYY-MM-DD" for a real date, or "" — and the age it gives today. */
function FadeInUp({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) {
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 420,
      delay,
      useNativeDriver: true,
    }).start();
  }, []);

  const translateY = progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] });

  return (
    <Animated.View style={{ opacity: progress, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

function GoogleIcon() {
  return (
    <Svg viewBox="0 0 48 48" width={18} height={18}>
      <Path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
      <Path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
      <Path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
      <Path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </Svg>
  );
}

function MicrosoftIcon() {
  return (
    <Svg viewBox="0 0 23 23" width={16} height={16}>
      <Rect x={1} y={1} width={10} height={10} fill="#f25022" />
      <Rect x={12} y={1} width={10} height={10} fill="#7fba00" />
      <Rect x={1} y={12} width={10} height={10} fill="#00a4ef" />
      <Rect x={12} y={12} width={10} height={10} fill="#ffb900" />
    </Svg>
  );
}

function AppleIcon() {
  return (
    <Svg viewBox="0 0 24 24" width={17} height={17}>
      <Path
        fill="#ffffff"
        d="M16.365 1.43c0 1.14-.417 2.19-1.09 2.98-.803.94-2.11 1.67-3.19 1.58-.14-1.1.41-2.24 1.06-2.97.79-.9 2.17-1.58 3.22-1.59zM20.5 17.15c-.55 1.27-.81 1.84-1.51 2.96-1 1.57-2.4 3.53-4.14 3.55-1.55.02-1.95-1.01-4.05-1-2.1.01-2.54 1.02-4.09 1-1.74-.02-3.06-1.79-4.06-3.36-2.78-4.35-3.08-9.47-1.36-12.19 1.22-1.93 3.15-3.06 4.96-3.06 1.85 0 3.01 1.02 4.54 1.02 1.48 0 2.38-1.02 4.52-1.02 1.61 0 3.32.88 4.53 2.4-3.98 2.18-3.34 7.86.66 9.7z"
      />
    </Svg>
  );
}

export default function LoginScreen() {
  const router = useRouter();
  const { t, language } = useTranslation();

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

  // 🔧 الصفحة دي بالذات (اللوجين) بتستخدم PT Serif للإنجليزي (بدل
  // Plus Jakarta المستخدمة في باقي التطبيق) -- هوية مميزة لشاشة
  // الدخول تحديدًا. العربي فضل Cairo زي كل مكان تاني (PT Serif مش
  // بيدعم عربي أصلاً).
  const isArabicUI = language === "ar";
  const fontRegular = isArabicUI ? "Cairo_400Regular" : "PTSerif_400Regular";
  const fontSemibold = isArabicUI ? "Cairo_600SemiBold" : "PTSerif_700Bold";
  const fontBold = isArabicUI ? "Cairo_700Bold" : "PTSerif_700Bold";

  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  // date of birth (sign-up): three small fields work the same on every phone
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);
  // two-step verification: set when the account asks for a code
  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  // arriving back from the sign-in link page (auth-callback) with a reason or a code request
  const linkParams = useLocalSearchParams<{ auth_error?: string; mfa?: string }>();
  useEffect(() => {
    if (linkParams.mfa) {
      setMfaChallenge(String(linkParams.mfa));
      setMfaCode("");
      setErrorMsg(null);
    } else if (linkParams.auth_error) {
      const code = String(linkParams.auth_error);
      setErrorMsg(
        code === "NO_EMAIL" ? t("oauth_no_email")
        : code === "SERVER_ERROR" ? t("oauth_server_error")
        : code === "ACCOUNT_DISABLED" ? t("oauth_account_disabled")
        : t("oauth_failed")
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkParams.auth_error, linkParams.mfa]);

  async function finishSignIn(token: string) {
    await setStoredToken(token);
    queryClient.clear();
    router.replace("/chat");
  }

  async function handleVerifyMfa() {
    setErrorMsg(null);
    const code = mfaCode.replace(/\s+/g, "");
    if (!mfaChallenge || code.length < 6) {
      setErrorMsg(t("error_missing_fields"));
      return;
    }
    try {
      setSubmitting(true);
      const data = await verifyMfaLogin(mfaChallenge, code);
      const token = pickTokenFromResponse(data);
      if (!token) throw new Error(t("oauth_failed"));
      setMfaChallenge(null);
      setMfaCode("");
      await finishSignIn(token);
    } catch (err: any) {
      setErrorMsg(err?.message || t("error_generic"));
    } finally {
      setSubmitting(false);
    }
  }

  const isSignin = mode === "signin";

  async function handleSubmit() {
    setErrorMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg(t("error_missing_fields"));
      return;
    }

    if (!isSignin) {
      if (password.length < 8) {
        setErrorMsg(t("error_password_too_short"));
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg(t("error_password_mismatch"));
        return;
      }
      const { iso, age } = readBirthday(birthDay, birthMonth, birthYear);
      if (!iso) {
        setErrorMsg(t("error_birthday_invalid"));
        return;
      }
      if (age < MIN_AGE) {
        setErrorMsg(t("error_birthday_too_young"));
        return;
      }
    }

    try {
      setSubmitting(true);

      const data = isSignin
        ? await apiLogin(cleanEmail, password)
        : await apiRegister(cleanEmail, password, fullName.trim());

      const token = pickTokenFromResponse(data);
      if (!token) throw new Error(t("oauth_failed"));

      if (!isSignin) {
        // the date of birth lives on the person's settings (same as the website)
        const { iso } = readBirthday(birthDay, birthMonth, birthYear);
        if (iso) await saveBirthday(token, iso);
      }
      // a fresh cache, so nothing from a previous account shows
      await finishSignIn(token);
    } catch (err: any) {
      if (err instanceof MfaRequiredError) {
        setMfaChallenge(err.challengeId);
        setMfaCode("");
        return;
      }
      setErrorMsg(err?.message || t("error_generic"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleOAuth(provider: "google" | "microsoft" | "apple") {
    if (provider === "apple") {
      Alert.alert("Coming soon", `Apple ${t("oauth_coming_soon")}`);
      return;
    }

    const redirectUri = Linking.createURL("auth-callback");
    const paths = {
      google: "/api/v1/auth/oauth/google/start",
      microsoft: "/api/v1/auth/oauth/outlook/start",
    };
    const params = new URLSearchParams({ return_to: redirectUri, next: "/" });
    const authUrl = `${API_BASE_URL}${paths[provider]}?${params.toString()}`;

    try {
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);

      if (result.type === "success" && result.url) {
        const q = Linking.parse(result.url).queryParams ?? {};
        const pick = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
        if (pick("token")) {
          await finishSignIn(pick("token"));
        } else if (pick("mfa_challenge")) {
          setErrorMsg(null);
          setMfaChallenge(pick("mfa_challenge"));
          setMfaCode("");
        } else if (pick("signup")) {
          setMode("signup");
          setErrorMsg(t("oauth_no_email"));
        } else {
          const code = pick("auth_error");
          setErrorMsg(
            code === "SERVER_ERROR" ? t("oauth_server_error")
            : code === "ACCOUNT_DISABLED" ? t("oauth_account_disabled")
            : t("oauth_failed")
          );
        }
      }
    } catch (err: any) {
      setErrorMsg(err?.message || t("oauth_failed"));
    }
  }

  if (!fontsLoaded) return <View style={styles.flex} />;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <LanguagePicker />
      <LinearGradient
        colors={["#05070f", "#12101a", "#05070f"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <FadeInUp delay={0}>
          <Image source={LOGO_SOURCE} style={styles.logo} resizeMode="contain" />
        </FadeInUp>

        <FadeInUp delay={60}>
          {/* 🔧 "Q CHAT" اسم البراند -- ثابت بالإنجليزي دايمًا (مش
              بيتترجم)، فخطه (PT Serif) ثابت بغض النظر عن لغة الواجهة.
              بس "welcome_to" جزء مترجم فعليًا، فبيتبع الخط الديناميكي. */}
          {/* ✅ Matches ChatQXT web's SidebarHeader.tsx logo mark's
              gold gradient exactly — MaskedView + LinearGradient
              applied just to the "Q", same as ChatHeader.tsx/
              SidebarLogoHeader.tsx in the chat screens. */}
          <View style={styles.headingRow}>
            <Text style={[styles.heading, { fontFamily: fontBold }]}>
              {t("welcome_to")}{" "}
            </Text>
            {/* ✅ FIX: height was 26*1.15 (~30px) — too short for a
                serif "Q" whose descender (the tail below the
                baseline) needs real room, so it was getting clipped
                into looking like an "O". lineHeight on the mask
                Text ensures the glyph is measured with its full
                natural box, and the taller 40px container gives the
                descender space without clipping. marginBottom nudges
                the whole thing down to sit on the same baseline as
                the plain text beside it. */}
            <MaskedView
              style={styles.qMaskWrap}
              maskElement={
                <Text
                  style={[styles.headingQ, { fontFamily: "PTSerif_700Bold" }]}
                >
                  Q
                </Text>
              }
            >
              <LinearGradient
                colors={["#fff3d6", "#f5c563", "#c8891f"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={styles.qGradient}
              />
            </MaskedView>
            <Text style={[styles.heading, styles.headingChat, { fontFamily: fontBold }]}>CHAT</Text>
          </View>
        </FadeInUp>

        {mfaChallenge ? (
          <FadeInUp delay={0}>
            <View style={styles.mfaCard}>
              <Text style={[styles.mfaTitle, { fontFamily: fontBold }]}>{t("mfa_title")}</Text>
              <Text style={[styles.mfaHint, { fontFamily: fontRegular }]}>{t("mfa_hint")}</Text>
              <TextInput
                value={mfaCode}
                onChangeText={(v) => setMfaCode(v.replace(/[^0-9a-zA-Z-]/g, "").slice(0, 16))}
                placeholder={t("mfa_code_placeholder")}
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={[styles.mfaInput, { fontFamily: fontSemibold }]}
                keyboardType="default"
                autoCapitalize="none"
                autoCorrect={false}
                autoFocus
                textContentType="oneTimeCode"
                autoComplete="one-time-code"
                returnKeyType="done"
                onSubmitEditing={handleVerifyMfa}
              />
              {errorMsg && (
                <View style={styles.errorBox}>
                  <Text style={[styles.errorText, { fontFamily: fontRegular }]}>{errorMsg}</Text>
                </View>
              )}
              <TouchableOpacity
                style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
                onPress={handleVerifyMfa}
                disabled={submitting}
              >
                <Text style={[styles.submitText, { fontFamily: fontBold }]}>
                  {submitting ? t("submit_pending") : t("mfa_verify")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.mfaBack}
                onPress={() => { setMfaChallenge(null); setMfaCode(""); setErrorMsg(null); }}
              >
                <Text style={[styles.forgotText, { fontFamily: fontRegular }]}>{t("mfa_back")}</Text>
              </TouchableOpacity>
            </View>
          </FadeInUp>
        ) : (
          <>
        <FadeInUp delay={120}>
          <View style={styles.segment}>
            {(["signin", "signup"] as Mode[]).map((m) => (
              <TouchableOpacity
                key={m}
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setMode(m);
                  setErrorMsg(null);
                }}
                style={[styles.segmentBtn, mode === m && styles.segmentBtnActive]}
              >
                <Text style={[styles.segmentText, { fontFamily: fontSemibold }, mode === m && styles.segmentTextActive]}>
                  {m === "signin" ? t("sign_in") : t("sign_up")}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FadeInUp>

        <FadeInUp delay={180}>
          <View style={styles.oauthRow}>
            <TouchableOpacity style={styles.oauthCircle} onPress={() => handleOAuth("google")}>
              <GoogleIcon />
            </TouchableOpacity>
            <TouchableOpacity style={styles.oauthCircle} onPress={() => handleOAuth("microsoft")}>
              <MicrosoftIcon />
            </TouchableOpacity>
            <TouchableOpacity style={styles.oauthCircle} onPress={() => handleOAuth("apple")}>
              <AppleIcon />
            </TouchableOpacity>
          </View>
        </FadeInUp>

        <FadeInUp delay={220}>
          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={[styles.dividerText, { fontFamily: fontRegular }]}>{t("or_continue_with_email")}</Text>
            <View style={styles.dividerLine} />
          </View>
        </FadeInUp>

        {!isSignin && (
          <FadeInUp delay={260}>
            <View style={styles.field}>
              <TextInput
                value={fullName}
                onChangeText={setFullName}
                placeholder={t("full_name_placeholder")}
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={[styles.input, { fontFamily: fontRegular }]}
                autoCapitalize="words"
              />
            </View>
          </FadeInUp>
        )}

        {!isSignin && (
          <FadeInUp delay={280}>
            <View style={styles.field}>
              <Text style={[styles.birthLabel, { fontFamily: fontRegular }]}>{t("birthday_label")}</Text>
              <View style={[styles.birthRow, isArabicUI && { flexDirection: "row-reverse" }]}>
                <TextInput
                  value={birthDay}
                  onChangeText={(v) => {
                    const n = v.replace(/\D/g, "").slice(0, 2);
                    setBirthDay(n);
                    if (n.length === 2) monthRef.current?.focus();
                  }}
                  placeholder={t("birthday_day")}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  style={[styles.input, styles.birthPart, { fontFamily: fontRegular }]}
                  keyboardType="number-pad"
                  maxLength={2}
                  textContentType="none"
                  accessibilityLabel={`${t("birthday_label")} ${t("birthday_day")}`}
                />
                <Text style={styles.birthSep}>/</Text>
                <TextInput
                  ref={monthRef}
                  value={birthMonth}
                  onChangeText={(v) => {
                    const n = v.replace(/\D/g, "").slice(0, 2);
                    setBirthMonth(n);
                    if (n.length === 2) yearRef.current?.focus();
                  }}
                  placeholder={t("birthday_month")}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  style={[styles.input, styles.birthPart, { fontFamily: fontRegular }]}
                  keyboardType="number-pad"
                  maxLength={2}
                  accessibilityLabel={`${t("birthday_label")} ${t("birthday_month")}`}
                />
                <Text style={styles.birthSep}>/</Text>
                <TextInput
                  ref={yearRef}
                  value={birthYear}
                  onChangeText={(v) => setBirthYear(v.replace(/\D/g, "").slice(0, 4))}
                  placeholder={t("birthday_year")}
                  placeholderTextColor="rgba(255,255,255,0.3)"
                  style={[styles.input, styles.birthYear, { fontFamily: fontRegular }]}
                  keyboardType="number-pad"
                  maxLength={4}
                  accessibilityLabel={`${t("birthday_label")} ${t("birthday_year")}`}
                />
              </View>
              <Text style={[styles.birthHint, { fontFamily: fontRegular }]}>{t("birthday_hint")}</Text>
            </View>
          </FadeInUp>
        )}

        <FadeInUp delay={300}>
          <View style={styles.field}>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={t("email_placeholder")}
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={[styles.input, { fontFamily: fontRegular }]}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </FadeInUp>

        <FadeInUp delay={340}>
          <View style={styles.field}>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t("password_placeholder")}
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={[styles.input, { fontFamily: fontRegular }]}
              secureTextEntry
            />
          </View>
        </FadeInUp>

        {!isSignin && (
          <FadeInUp delay={380}>
            <View style={styles.field}>
              <TextInput
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder={t("confirm_password_placeholder")}
                placeholderTextColor="rgba(255,255,255,0.3)"
                style={[styles.input, { fontFamily: fontRegular }]}
                secureTextEntry
              />
            </View>
          </FadeInUp>
        )}

        {isSignin && (
          <FadeInUp delay={420}>
            <TouchableOpacity disabled style={styles.forgotWrap}>
              <Text style={[styles.forgotText, { fontFamily: fontRegular }]}>{t("forgot_password")}</Text>
            </TouchableOpacity>
          </FadeInUp>
        )}

        {errorMsg && (
          <View style={styles.errorBox}>
            <Text style={[styles.errorText, { fontFamily: fontRegular }]}>{errorMsg}</Text>
          </View>
        )}

        <FadeInUp delay={460}>
          <TouchableOpacity
            style={[styles.submitBtn, submitting && styles.submitBtnDisabled]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            <Text style={[styles.submitText, { fontFamily: fontBold }]}>
              {submitting ? t("submit_pending") : isSignin ? t("sign_in") : t("submit_create_account")}
            </Text>
          </TouchableOpacity>
        </FadeInUp>

          </>
        )}

        <FadeInUp delay={500}>
          <Text style={[styles.footer, { fontFamily: fontRegular }]}>{t("footer_copyright")}</Text>
        </FadeInUp>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: "#05070f" },
  scroll: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 28,
    paddingTop: 60,
    paddingBottom: 40,
  },
  logo: { width: 64, height: 64, marginBottom: 12 },
  heading: {
    fontSize: 20,
    lineHeight: 26,
    color: "#fff",
    marginBottom: 24,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
  },
  // ✅ FIX: the "Q" was rendering at a completely different lineHeight
  // (38) than the plain text beside it (heading's implicit ~24),
  // which is why no amount of marginBottom fiddling lined them up —
  // that was patching a symptom, not the mismatch itself. Both now
  // share the exact same 26px lineHeight/box height, with
  // alignItems: "center" (not "baseline", which MaskedView doesn't
  // report a real baseline for) doing the actual vertical alignment.
  qMaskWrap: {
    height: 26,
    width: 22,
  },
  qGradient: {
    height: 26,
    width: 22,
  },
  headingQ: {
    fontSize: 24,
    lineHeight: 26,
    color: "#000",
  },
  headingChat: {
    marginLeft: -1,
  },
  segment: {
    marginTop: 20,
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 999,
    padding: 4,
    marginBottom: 20,
    width: "100%",
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 999,
    alignItems: "center",
  },
  segmentBtnActive: {
    backgroundColor: "#ffffff",
  },
  segmentText: {
    fontSize: 13,
    color: "rgba(255,255,255,0.5)",
  },
  segmentTextActive: {
    color: "#0a0e1a",
  },
  oauthRow: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 20,
  },
  oauthCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  dividerText: {
    fontSize: 11,
    color: "rgba(255,255,255,0.3)",
    marginHorizontal: 10,
  },
  field: {
    width: "100%",
    marginBottom: 16,
  },
  birthLabel: { color: "rgba(255,255,255,0.55)", fontSize: 12.5, marginBottom: 2 },
  birthRow: { flexDirection: "row", alignItems: "flex-end", width: "100%" },
  // flexBasis 0 + minWidth 0: the three boxes share the row's width on any
  // screen instead of growing to their natural size
  birthPart: { flexGrow: 2, flexShrink: 1, flexBasis: 0, minWidth: 0, width: 0, textAlign: "center", textAlignVertical: "center", includeFontPadding: false },
  birthYear: { flexGrow: 3, flexShrink: 1, flexBasis: 0, minWidth: 0, width: 0, textAlign: "center", textAlignVertical: "center", includeFontPadding: false },
  birthSep: { color: "rgba(255,255,255,0.25)", fontSize: 16, paddingHorizontal: 8, paddingBottom: 10 },
  birthHint: { color: "rgba(255,255,255,0.38)", fontSize: 11.5, marginTop: 6 },
  mfaCard: { width: "100%", marginTop: 8 },
  mfaTitle: { color: "#fff", fontSize: 19, textAlign: "center", marginBottom: 8 },
  mfaHint: { color: "rgba(255,255,255,0.55)", fontSize: 13.5, lineHeight: 20, textAlign: "center", marginBottom: 22 },
  mfaInput: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 14,
    paddingVertical: 14,
    fontSize: 22,
    letterSpacing: 6,
    textAlign: "center",
    color: "#fff",
    marginBottom: 16,
  },
  mfaBack: { alignSelf: "center", marginTop: 16, padding: 6 },
  input: {
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255,255,255,0.15)",
    paddingVertical: 10,
    fontSize: 15,
    color: "#fff",
  },
  forgotWrap: {
    alignSelf: "flex-end",
    marginBottom: 16,
  },
  forgotText: {
    fontSize: 12,
    color: "rgba(255,255,255,0.25)",
  },
  errorBox: {
    width: "100%",
    borderWidth: 1,
    borderColor: "rgba(255,80,80,0.3)",
    backgroundColor: "rgba(255,80,80,0.08)",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    fontSize: 12,
    color: "#ffb3b3",
  },
  submitBtn: {
    width: "100%",
    backgroundColor: "#f0e6d2",
    borderRadius: 999,
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitText: {
    fontSize: 15,
    color: "#0a0e1a",
  },
  footer: {
    fontSize: 11,
    color: "rgba(255,255,255,0.2)",
    marginTop: "auto",
  },
});
