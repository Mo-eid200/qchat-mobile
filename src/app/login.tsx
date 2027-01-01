import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import { ActivityIndicator } from "@/components/ink";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { AppState, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, type TextInputProps } from "react-native";
import { TextInput } from "../components/ui/AppText";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Rect, Stop } from "react-native-svg";
import { GoldQLogo } from "../components/GoldQLogo";
import LanguagePicker from "../components/LanguagePicker";
import { LegalSheet } from "../components/settings/HelpSheets";
import { useTranslation } from "../i18n/useTranslation";
import {
  API_BASE_URL,
  apiLogin,
  apiRegister,
  MfaRequiredError,
  pickTokenFromResponse,
  requestPasswordReset,
  saveBirthday,
  verifyMfaLogin,
} from "../lib/api/authApi";
import { getStoredToken, setStoredToken } from "../lib/api/authStorage";
import { MIN_AGE, readBirthday } from "../lib/birthday";
import { enterUp, PressableScale } from "../lib/motion";
import { queryClient } from "../lib/queryClient";
import { useAppFont } from "../lib/useAppFont";

// =====================================================================
// Sign in / sign up. One calm screen in the spirit of the best AI apps:
// the gold QChat wordmark, "Continue with Google / Microsoft", then email.
// Sign-up asks for a name and date of birth (13+). Two-step verification
// and "Forgot password" open in place. Whichever way the token arrives
// (this screen, or the qchat://auth-callback page), the app moves on to
// the chat by itself.
// =====================================================================

type Mode = "signin" | "signup";
type View_ = "main" | "forgot" | "mfa";

const BG = "#0a0a0b";
const FIELD_BG = "#141416";
const BORDER = "rgba(255,255,255,0.09)";
const GOLD = "#f5c563";

function GoogleIcon() {
  return (
    <Svg viewBox="0 0 48 48" width={19} height={19}>
      <Path fill="#FFC107" d="M43.611,20.083H42V20H24v8h11.303c-1.649,4.657-6.08,8-11.303,8c-6.627,0-12-5.373-12-12s5.373-12,12-12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C12.955,4,4,12.955,4,24s8.955,20,20,20s20-8.955,20-20C44,22.659,43.862,21.35,43.611,20.083z" />
      <Path fill="#FF3D00" d="M6.306,14.691l6.571,4.819C14.655,15.108,18.961,12,24,12c3.059,0,5.842,1.154,7.961,3.039l5.657-5.657C34.046,6.053,29.268,4,24,4C16.318,4,9.656,8.337,6.306,14.691z" />
      <Path fill="#4CAF50" d="M24,44c5.166,0,9.86-1.977,13.409-5.192l-6.19-5.238C29.211,35.091,26.715,36,24,36c-5.202,0-9.619-3.317-11.283-7.946l-6.522,5.025C9.505,39.556,16.227,44,24,44z" />
      <Path fill="#1976D2" d="M43.611,20.083H42V20H24v8h11.303c-0.792,2.237-2.231,4.166-4.087,5.571c0.001-0.001,0.002-0.001,0.003-0.002l6.19,5.238C36.971,39.205,44,34,44,24C44,22.659,43.862,21.35,43.611,20.083z" />
    </Svg>
  );
}

function MicrosoftIcon() {
  return (
    <Svg viewBox="0 0 23 23" width={17} height={17}>
      <Rect x={1} y={1} width={10} height={10} fill="#f25022" />
      <Rect x={12} y={1} width={10} height={10} fill="#7fba00" />
      <Rect x={1} y={12} width={10} height={10} fill="#00a4ef" />
      <Rect x={12} y={12} width={10} height={10} fill="#ffb900" />
    </Svg>
  );
}

/** a soft gold light behind the wordmark */
function TopGlow({ width }: { width: number }) {
  return (
    <Svg width={width} height={420} style={styles.glow} pointerEvents="none">
      <Defs>
        <RadialGradient id="g" cx="50%" cy="18%" rx="62%" ry="48%">
          <Stop offset="0%" stopColor="#f5b041" stopOpacity={0.16} />
          <Stop offset="45%" stopColor="#c8891f" stopOpacity={0.05} />
          <Stop offset="100%" stopColor="#000" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x={0} y={0} width={width} height={420} fill="url(#g)" />
    </Svg>
  );
}

const Field = forwardRef<TextInput, TextInputProps & { icon: keyof typeof Feather.glyphMap; secure?: boolean; font: string }>(function Field(
  { icon, secure, font, ...rest },
  ref
) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  return (
    <View style={[styles.field, focused && styles.fieldFocused]}>
      <View style={styles.fieldIcon}><Feather name={icon} size={17} color={focused ? GOLD : "rgba(255,255,255,0.38)"} /></View>
      <TextInput
        ref={ref}
        placeholderTextColor="rgba(255,255,255,0.32)"
        selectionColor={GOLD}
        cursorColor={GOLD}
        {...rest}
        secureTextEntry={secure ? hidden : false}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        style={[styles.fieldInput, { fontFamily: font }]}
      />
      {secure && (
        <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? "Show password" : "Hide password"}>
          <Feather name={hidden ? "eye" : "eye-off"} size={17} color="rgba(255,255,255,0.45)" />
        </Pressable>
      )}
    </View>
  );
});

export default function LoginScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { t, language } = useTranslation();
  const isArabicUI = language === "ar";
  const fontRegular = useAppFont("regular");
  const fontSemibold = useAppFont("semibold");
  const fontBold = useAppFont("bold");

  const [view, setView] = useState<View_>("main");
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [birthDay, setBirthDay] = useState("");
  const [birthMonth, setBirthMonth] = useState("");
  const [birthYear, setBirthYear] = useState("");
  const monthRef = useRef<TextInput>(null);
  const yearRef = useRef<TextInput>(null);
  const passwordRef = useRef<TextInput>(null);
  const [submitting, setSubmitting] = useState(false);
  const [oauthBusy, setOauthBusy] = useState<"google" | "microsoft" | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [mfaChallenge, setMfaChallenge] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [legal, setLegal] = useState<"privacy" | "terms" | null>(null);
  const [legalPage, setLegalPage] = useState<"privacy" | "terms">("terms");
  const leaving = useRef(false);

  const isSignin = mode === "signin";

  // ── always move on once a token exists (from here or from the link page)
  const goToChat = useCallback(() => {
    if (leaving.current) return;
    leaving.current = true;
    // close the keyboard first, so the chat doesn't measure itself squeezed
    Keyboard.dismiss();
    router.replace("/chat");
  }, [router]);

  const checkToken = useCallback(async () => {
    if (await getStoredToken()) goToChat();
  }, [goToChat]);

  useFocusEffect(
    useCallback(() => {
      leaving.current = false;
      checkToken();
    }, [checkToken])
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setTimeout(checkToken, 300);
    });
    return () => sub.remove();
  }, [checkToken]);

  async function finishSignIn(token: string) {
    await setStoredToken(token);
    queryClient.clear();
    goToChat();
  }

  // arriving back from the link page with a reason or a code request
  const linkParams = useLocalSearchParams<{ auth_error?: string; mfa?: string }>();
  useEffect(() => {
    if (linkParams.mfa) {
      openMfa(String(linkParams.mfa));
    } else if (linkParams.auth_error) {
      setErrorMsg(reasonFor(String(linkParams.auth_error)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkParams.auth_error, linkParams.mfa]);

  function reasonFor(code: string) {
    return code === "SESSION_ENDED" ? t("session_ended")
      : code === "NO_EMAIL" ? t("oauth_no_email")
      : code === "SERVER_ERROR" ? t("oauth_server_error")
      : code === "ACCOUNT_DISABLED" ? t("oauth_account_disabled")
      : t("oauth_failed");
  }

  function openMfa(challenge: string) {
    setMfaChallenge(challenge);
    setMfaCode("");
    setErrorMsg(null);
    setView("mfa");
  }

  function switchMode(m: Mode) {
    setMode(m);
    setErrorMsg(null);
    setInfoMsg(null);
  }

  // ── email sign-in / sign-up
  async function handleSubmit() {
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) return setErrorMsg(t("error_missing_fields"));

    if (!isSignin) {
      if (password.length < 8) return setErrorMsg(t("error_password_too_short"));
      if (password !== confirmPassword) return setErrorMsg(t("error_password_mismatch"));
      const { iso, age } = readBirthday(birthDay, birthMonth, birthYear);
      if (!iso) return setErrorMsg(t("error_birthday_invalid"));
      if (age < MIN_AGE) return setErrorMsg(t("error_birthday_too_young"));
    }

    try {
      setSubmitting(true);
      const data = isSignin ? await apiLogin(cleanEmail, password) : await apiRegister(cleanEmail, password, fullName.trim());
      const token = pickTokenFromResponse(data);
      if (!token) throw new Error(t("oauth_failed"));
      if (!isSignin) {
        // the date of birth lives on the person's settings (same as the website)
        const { iso } = readBirthday(birthDay, birthMonth, birthYear);
        if (iso) await saveBirthday(token, iso);
      }
      await finishSignIn(token);
    } catch (err: any) {
      if (err instanceof MfaRequiredError) return openMfa(err.challengeId);
      setErrorMsg(err?.message || t("error_generic"));
    } finally {
      setSubmitting(false);
    }
  }

  // ── two-step code
  async function handleVerifyMfa() {
    setErrorMsg(null);
    const code = mfaCode.replace(/\s+/g, "");
    if (!mfaChallenge || code.length < 6) return setErrorMsg(t("error_missing_fields"));
    try {
      setSubmitting(true);
      const token = pickTokenFromResponse(await verifyMfaLogin(mfaChallenge, code));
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

  // ── forgot password: the email link sets a new password
  async function handleForgot() {
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) return setErrorMsg(t("error_missing_fields"));
    try {
      setSubmitting(true);
      await requestPasswordReset(cleanEmail);
      setInfoMsg(t("forgot_sent"));
    } catch (err: any) {
      setErrorMsg(err?.message || t("error_generic"));
    } finally {
      setSubmitting(false);
    }
  }

  // ── Google / Microsoft
  async function handleOAuth(provider: "google" | "microsoft") {
    setErrorMsg(null);
    const redirectUri = Linking.createURL("auth-callback");
    const path = provider === "google" ? "/api/v1/auth/oauth/google/start" : "/api/v1/auth/oauth/outlook/start";
    const authUrl = `${API_BASE_URL}${path}?${new URLSearchParams({ return_to: redirectUri, next: "/" })}`;
    try {
      setOauthBusy(provider);
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUri);
      if (result.type === "success" && result.url) {
        const q = Linking.parse(result.url).queryParams ?? {};
        const pick = (k: string) => (typeof q[k] === "string" ? (q[k] as string) : "");
        if (pick("token")) await finishSignIn(pick("token"));
        else if (pick("mfa_challenge")) openMfa(pick("mfa_challenge"));
        else if (pick("signup")) {
          switchMode("signup");
          setErrorMsg(t("oauth_no_email"));
        } else setErrorMsg(reasonFor(pick("auth_error")));
      } else {
        // some phones hand the link to the app instead: the link page signs in
        await checkToken();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || t("oauth_failed"));
    } finally {
      setOauthBusy(null);
    }
  }

  const contentWidth = Math.min(width - 48, 420);
  const busy = submitting || !!oauthBusy;

  function primaryButton(label: string, onPress: () => void) {
    return (
      <PressableScale onPress={onPress} disabled={busy} style={[styles.primary, busy && { opacity: 0.6 }]} accessibilityRole="button">
        {submitting ? <ActivityIndicator color="#0a0a0b" /> : <Text style={[styles.primaryText, { fontFamily: fontBold }]}>{label}</Text>}
      </PressableScale>
    );
  }

  function messages() {
    return (
      <>
        {!!errorMsg && (
          <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={styles.errorBox}>
            <Feather name="alert-circle" size={15} color="#fca5a5" />
            <Text style={[styles.errorText, { fontFamily: fontRegular }]}>{errorMsg}</Text>
          </Animated.View>
        )}
        {!!infoMsg && (
          <Animated.View entering={FadeIn.duration(200)} style={styles.infoBox}>
            <Feather name="check-circle" size={15} color="#6ee7b7" />
            <Text style={[styles.infoText, { fontFamily: fontRegular }]}>{infoMsg}</Text>
          </Animated.View>
        )}
      </>
    );
  }

  return (
    <View style={styles.root}>
      <LinearGradient colors={["#0d0c0a", BG, BG]} style={StyleSheet.absoluteFill} />
      <TopGlow width={width} />
      <LanguagePicker />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ width: contentWidth }}>
            {/* wordmark */}
            <Animated.View entering={enterUp(0)} style={styles.brand}>
              <GoldQLogo size={52} />
              <Text style={[styles.tagline, { fontFamily: fontRegular }]}>
                {view === "forgot" ? t("forgot_title") : view === "mfa" ? t("mfa_title") : isSignin ? t("login_tagline_signin") : t("login_tagline_signup")}
              </Text>
            </Animated.View>

            {view === "mfa" && (
              <Animated.View key="mfa" entering={enterUp(40)}>
                <Text style={[styles.hint, { fontFamily: fontRegular }]}>{t("mfa_hint")}</Text>
                <Field
                  icon="shield"
                  font={fontSemibold}
                  value={mfaCode}
                  onChangeText={(v) => setMfaCode(v.replace(/[^0-9a-zA-Z-]/g, "").slice(0, 16))}
                  placeholder={t("mfa_code_placeholder")}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoFocus
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                  returnKeyType="done"
                  onSubmitEditing={handleVerifyMfa}
                />
                {messages()}
                {primaryButton(t("mfa_verify"), handleVerifyMfa)}
                <Pressable
                  onPress={() => {
                    setMfaChallenge(null);
                    setMfaCode("");
                    setErrorMsg(null);
                    setView("main");
                  }}
                  style={styles.linkBtn}
                >
                  <Text style={[styles.link, { fontFamily: fontSemibold }]}>{t("mfa_back")}</Text>
                </Pressable>
              </Animated.View>
            )}

            {view === "forgot" && (
              <Animated.View key="forgot" entering={enterUp(40)}>
                <Text style={[styles.hint, { fontFamily: fontRegular }]}>{t("forgot_hint")}</Text>
                <Field
                  icon="mail"
                  font={fontRegular}
                  value={email}
                  onChangeText={setEmail}
                  placeholder={t("email_placeholder")}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  textContentType="emailAddress"
                  returnKeyType="send"
                  onSubmitEditing={handleForgot}
                />
                {messages()}
                {primaryButton(t("forgot_send"), handleForgot)}
                <Pressable
                  onPress={() => {
                    setView("main");
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  style={styles.linkBtn}
                >
                  <Text style={[styles.link, { fontFamily: fontSemibold }]}>{t("back_to_sign_in")}</Text>
                </Pressable>
              </Animated.View>
            )}

            {view === "main" && (
              <Animated.View key="main">
                {/* Google / Microsoft */}
                <Animated.View entering={enterUp(80)} style={{ gap: 10 }}>
                  {(["google", "microsoft"] as const).map((p) => (
                    <PressableScale
                      key={p}
                      onPress={() => handleOAuth(p)}
                      disabled={busy}
                      style={styles.social}
                      accessibilityRole="button"
                    >
                      {oauthBusy === p ? <ActivityIndicator color="#fff" /> : p === "google" ? <GoogleIcon /> : <MicrosoftIcon />}
                      <Text style={[styles.socialText, { fontFamily: fontSemibold }]}>
                        {p === "google" ? t("continue_with_google") : t("continue_with_microsoft")}
                      </Text>
                    </PressableScale>
                  ))}
                </Animated.View>

                <Animated.View entering={enterUp(120)} style={styles.divider}>
                  <View style={styles.dividerLine} />
                  <Text style={[styles.dividerText, { fontFamily: fontRegular }]}>{t("login_or")}</Text>
                  <View style={styles.dividerLine} />
                </Animated.View>

                <View style={{ gap: 10 }}>
                  {!isSignin && (
                    <View>
                      <Field icon="user" font={fontRegular} value={fullName} onChangeText={setFullName} placeholder={t("full_name_placeholder")} autoCapitalize="words" autoComplete="name" textContentType="name" />
                    </View>
                  )}

                  <Field
                    icon="mail"
                    font={fontRegular}
                    value={email}
                    onChangeText={setEmail}
                    placeholder={t("email_placeholder")}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    textContentType="emailAddress"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                  />
                  <Field
                    ref={passwordRef}
                    icon="lock"
                    secure
                    font={fontRegular}
                    value={password}
                    onChangeText={setPassword}
                    placeholder={t("password_placeholder")}
                    autoComplete={isSignin ? "current-password" : "new-password"}
                    textContentType={isSignin ? "password" : "newPassword"}
                    returnKeyType={isSignin ? "go" : "next"}
                    onSubmitEditing={isSignin ? handleSubmit : undefined}
                  />

                  {!isSignin && (
                    <View style={{ gap: 10 }}>
                      <Field icon="lock" secure font={fontRegular} value={confirmPassword} onChangeText={setConfirmPassword} placeholder={t("confirm_password_placeholder")} autoComplete="new-password" textContentType="newPassword" />
                      <View>
                        <Text style={[styles.label, { fontFamily: fontSemibold }]}>{t("birthday_label")}</Text>
                        <View style={[styles.birthRow, isArabicUI && { flexDirection: "row-reverse" }]}>
                          <TextInput
                            value={birthDay}
                            onChangeText={(v) => {
                              const n = v.replace(/\D/g, "").slice(0, 2);
                              setBirthDay(n);
                              if (n.length === 2) monthRef.current?.focus();
                            }}
                            placeholder={t("birthday_day")}
                            placeholderTextColor="rgba(255,255,255,0.32)"
                            cursorColor={GOLD}
                            keyboardType="number-pad"
                            maxLength={2}
                            style={[styles.birthBox, { flex: 1, fontFamily: fontSemibold }]}
                            accessibilityLabel={`${t("birthday_label")} ${t("birthday_day")}`}
                          />
                          <TextInput
                            ref={monthRef}
                            value={birthMonth}
                            onChangeText={(v) => {
                              const n = v.replace(/\D/g, "").slice(0, 2);
                              setBirthMonth(n);
                              if (n.length === 2) yearRef.current?.focus();
                            }}
                            placeholder={t("birthday_month")}
                            placeholderTextColor="rgba(255,255,255,0.32)"
                            cursorColor={GOLD}
                            keyboardType="number-pad"
                            maxLength={2}
                            style={[styles.birthBox, { flex: 1, fontFamily: fontSemibold }]}
                            accessibilityLabel={`${t("birthday_label")} ${t("birthday_month")}`}
                          />
                          <TextInput
                            ref={yearRef}
                            value={birthYear}
                            onChangeText={(v) => setBirthYear(v.replace(/\D/g, "").slice(0, 4))}
                            placeholder={t("birthday_year")}
                            placeholderTextColor="rgba(255,255,255,0.32)"
                            cursorColor={GOLD}
                            keyboardType="number-pad"
                            maxLength={4}
                            style={[styles.birthBox, { flex: 1.5, fontFamily: fontSemibold }]}
                            accessibilityLabel={`${t("birthday_label")} ${t("birthday_year")}`}
                          />
                        </View>
                        <Text style={[styles.birthHint, { fontFamily: fontRegular }]}>{t("birthday_hint")}</Text>
                      </View>
                    </View>
                  )}

                  {isSignin && (
                    <Pressable
                      onPress={() => {
                        setView("forgot");
                        setErrorMsg(null);
                        setInfoMsg(null);
                      }}
                      style={styles.forgot}
                      hitSlop={8}
                    >
                      <Text style={[styles.link, { fontFamily: fontSemibold }]}>{t("forgot_password")}</Text>
                    </Pressable>
                  )}

                  {messages()}
                  {primaryButton(isSignin ? t("sign_in") : t("submit_create_account"), handleSubmit)}
                </View>

                <View style={styles.switchRow}>
                  <Text style={[styles.switchText, { fontFamily: fontRegular }]}>{isSignin ? t("no_account") : t("have_account")}</Text>
                  <Pressable onPress={() => switchMode(isSignin ? "signup" : "signin")} hitSlop={8}>
                    <Text style={[styles.switchLink, { fontFamily: fontBold }]}>{isSignin ? t("sign_up") : t("sign_in")}</Text>
                  </Pressable>
                </View>
              </Animated.View>
            )}

            <View>
              <Text style={[styles.legal, { fontFamily: fontRegular }]}>
                {t("login_legal_prefix")}{" "}
                <Text
                  style={styles.legalLink}
                  onPress={() => {
                    setLegalPage("terms");
                    setLegal("terms");
                  }}
                >
                  {t("legal_terms")}
                </Text>{" "}
                {t("login_legal_and")}{" "}
                <Text
                  style={styles.legalLink}
                  onPress={() => {
                    setLegalPage("privacy");
                    setLegal("privacy");
                  }}
                >
                  {t("privacy_policy")}
                </Text>
                .
              </Text>
              <Text style={[styles.copyright, { fontFamily: fontRegular }]}>{t("footer_copyright")}</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <LegalSheet visible={!!legal} page={legalPage} onClose={() => setLegal(null)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: BG },
  glow: { position: "absolute", top: 0, left: 0 },
  scroll: { flexGrow: 1, alignItems: "center" },
  brand: { alignItems: "center", marginBottom: 34 },
  tagline: { color: "rgba(255,255,255,0.6)", fontSize: 15.5, lineHeight: 22, marginTop: 10, textAlign: "center" },
  hint: { color: "rgba(255,255,255,0.55)", fontSize: 14, lineHeight: 21, textAlign: "center", marginBottom: 16 },
  social: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: "#121214",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  socialText: { color: "#f3f1ec", fontSize: 15 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 22 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "rgba(255,255,255,0.14)" },
  dividerText: { color: "rgba(255,255,255,0.4)", fontSize: 12.5, letterSpacing: 0.4 },
  field: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: FIELD_BG,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 15,
  },
  fieldFocused: { borderColor: "rgba(245,197,99,0.55)", backgroundColor: "#16150f" },
  fieldIcon: { width: 18, flexShrink: 0, alignItems: "center" },
  fieldInput: {
    flex: 1,
    minWidth: 0,
    height: "100%",
    color: "#f3f1ec",
    fontSize: 15.5,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: "center",
  },
  label: { color: "rgba(255,255,255,0.55)", fontSize: 12.5, marginBottom: 8, marginTop: 2 },
  birthRow: { flexDirection: "row", gap: 10 },
  birthBox: {
    height: 52,
    width: 0,
    minWidth: 0,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: FIELD_BG,
    color: "#f3f1ec",
    fontSize: 16,
    textAlign: "center",
    textAlignVertical: "center",
    includeFontPadding: false,
    paddingVertical: 0,
  },
  birthHint: { color: "rgba(255,255,255,0.38)", fontSize: 11.5, marginTop: 7 },
  forgot: { alignSelf: "flex-end", paddingVertical: 2 },
  link: { color: GOLD, fontSize: 13.5 },
  linkBtn: { alignSelf: "center", paddingVertical: 14 },
  primary: {
    height: 52,
    borderRadius: 14,
    backgroundColor: "#f3f1ec",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  primaryText: { color: "#0a0a0b", fontSize: 15.5 },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    padding: 12,
    backgroundColor: "rgba(239,68,68,0.1)",
    borderWidth: 1,
    borderColor: "rgba(239,68,68,0.25)",
    marginTop: 4,
  },
  errorText: { flex: 1, color: "#fecaca", fontSize: 13, lineHeight: 19 },
  infoBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderRadius: 12,
    padding: 12,
    backgroundColor: "rgba(16,185,129,0.1)",
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.25)",
    marginTop: 4,
  },
  infoText: { flex: 1, color: "#bbf7d0", fontSize: 13, lineHeight: 19 },
  switchRow: { flexDirection: "row", columnGap: 5, justifyContent: "center", alignItems: "center", marginTop: 22, flexWrap: "wrap" },
  switchText: { color: "rgba(255,255,255,0.55)", fontSize: 14 },
  switchLink: { color: "#f3f1ec", fontSize: 14 },
  legal: { color: "rgba(255,255,255,0.38)", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 34 },
  legalLink: { color: "rgba(255,255,255,0.7)", textDecorationLine: "underline" },
  copyright: { color: "rgba(255,255,255,0.25)", fontSize: 11.5, textAlign: "center", marginTop: 10 },
});
