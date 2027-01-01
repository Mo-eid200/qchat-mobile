import { View, Text } from "@/components/ui/Dir";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { useEffect, useState } from "react";
import { Alert, StyleSheet } from "react-native";
import { useColors } from "../../constants/colors";
import { useCurrentUserQuery } from "../../hooks/useCurrentUserQuery";
import { useTranslation } from "../../i18n/useTranslation";
import {
  changePassword,
  listDevices,
  mfaConfirm,
  mfaDisable,
  mfaSetup,
  mfaStatus,
  passwordStatus,
  revokeDevice,
  saveDisplayName,
} from "../../lib/api/accountSettings";
import { useAppFont } from "../../lib/useAppFont";
import { Button, Field, Group, Note, Row, Sheet } from "../ui/Sheet";

/**
 * Account, like the website's Account & Security pages: your name and email,
 * password (change, or add one if you signed up with Google / Microsoft),
 * two-step verification (set up in your authenticator app on this phone),
 * where you're signed in (sign other devices out), sign out, delete account.
 */
export default function AccountSheet({
  visible,
  onClose,
  onSignOut,
  onDeleteAccount,
}: {
  visible: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onDeleteAccount: () => void;
}) {
  const colors = useColors();
  const { t, language } = useTranslation();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const qc = useQueryClient();
  const user = useCurrentUserQuery();

  const [name, setName] = useState("");
  const [nameMsg, setNameMsg] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const pw = useQuery({ queryKey: ["pw-status"], queryFn: passwordStatus, enabled: visible });
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [pwMsg, setPwMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  const mfa = useQuery({ queryKey: ["mfa-status"], queryFn: mfaStatus, enabled: visible });
  const [setup, setSetup] = useState<{ secret: string; otpauth_uri: string } | null>(null);
  const [code, setCode] = useState("");
  const [backup, setBackup] = useState<string[] | null>(null);
  const [mfaMsg, setMfaMsg] = useState<string | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);
  const [disableSecret, setDisableSecret] = useState("");

  const devices = useQuery({ queryKey: ["devices"], queryFn: listDevices, enabled: visible });

  useEffect(() => {
    if (visible) {
      setName(user.data?.fullName || "");
      setNameMsg(null);
      setPwMsg(null);
      setSetup(null);
      setBackup(null);
      setMfaMsg(null);
      setCode("");
    }
  }, [visible, user.data?.fullName]);

  async function saveName() {
    setSavingName(true);
    setNameMsg(null);
    try {
      await saveDisplayName(name.trim());
      qc.invalidateQueries({ queryKey: ["currentUser"] });
      qc.invalidateQueries({ queryKey: ["bootstrap"] });
      setNameMsg(t("acct_saved"));
    } catch (e: any) {
      setNameMsg(e?.message || t("error_generic"));
    } finally {
      setSavingName(false);
    }
  }

  async function savePassword() {
    if (newPw.length < 8) {
      setPwMsg({ text: t("acct_password_short"), ok: false });
      return;
    }
    setSavingPw(true);
    setPwMsg(null);
    try {
      await changePassword(pw.data?.has_password ? curPw : null, newPw);
      setCurPw("");
      setNewPw("");
      setPwMsg({ text: t("acct_password_changed"), ok: true });
      pw.refetch();
    } catch (e: any) {
      setPwMsg({ text: e?.message || t("error_generic"), ok: false });
    } finally {
      setSavingPw(false);
    }
  }

  async function startMfa() {
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      setSetup(await mfaSetup());
    } catch (e: any) {
      setMfaMsg(e?.message || t("error_generic"));
    } finally {
      setMfaBusy(false);
    }
  }

  async function confirmMfa() {
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      const r = await mfaConfirm(code.trim());
      setBackup(r.backup_codes || []);
      setSetup(null);
      setCode("");
      mfa.refetch();
    } catch (e: any) {
      setMfaMsg(e?.message || t("error_generic"));
    } finally {
      setMfaBusy(false);
    }
  }

  async function turnOffMfa() {
    setMfaBusy(true);
    setMfaMsg(null);
    try {
      const v = disableSecret.trim();
      await mfaDisable(/^\d{6,8}$/.test(v) ? { code: v } : { password: v });
      setDisableSecret("");
      mfa.refetch();
    } catch (e: any) {
      setMfaMsg(e?.message || t("error_generic"));
    } finally {
      setMfaBusy(false);
    }
  }

  function signOutDevice(id: string) {
    Alert.alert(t("acct_devices"), "", [
      { text: t("prompt_cancel"), style: "cancel" },
      {
        text: t("acct_revoke"),
        style: "destructive",
        onPress: async () => {
          try {
            await revokeDevice(id);
            devices.refetch();
          } catch (e: any) {
            Alert.alert(t("acct_devices"), e?.message || t("error_generic"));
          }
        },
      },
    ]);
  }

  const initial = (user.data?.fullName || user.data?.email || "?").trim().charAt(0).toUpperCase();

  return (
    <Sheet visible={visible} title={t("acct_title")} onClose={onClose}>
      <View style={styles.profile}>
        <View style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}>
          <Text style={[styles.avatarText, { fontFamily: fontBold, color: colors.textPrimary }]}>{initial}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.profileName, { fontFamily: fontBold, color: colors.textPrimary }]} numberOfLines={1}>
            {user.data?.fullName || user.data?.email}
          </Text>
          <Text style={[styles.profileEmail, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={1}>
            {user.data?.email}
          </Text>
        </View>
      </View>

      <Group title={t("acct_name")}>
        <View style={{ paddingVertical: 12 }}>
          <Field value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" />
          <Field label={t("acct_email")} value={user.data?.email ?? ""} editable={false} />
          {!!nameMsg && <Note text={nameMsg} tone={nameMsg === t("acct_saved") ? "ok" : "error"} />}
          <Button label={t("acct_save")} onPress={saveName} busy={savingName} disabled={!name.trim() || name.trim() === (user.data?.fullName || "")} />
        </View>
      </Group>

      <Group title={t("acct_password")} hint={pw.data && !pw.data.has_password ? t("acct_no_password_hint") : undefined}>
        <View style={{ paddingVertical: 12 }}>
          {pw.data?.has_password && <Field placeholder={t("acct_current_password")} secureTextEntry value={curPw} onChangeText={setCurPw} />}
          <Field placeholder={t("acct_new_password")} secureTextEntry value={newPw} onChangeText={setNewPw} />
          {!!pwMsg && <Note text={pwMsg.text} tone={pwMsg.ok ? "ok" : "error"} />}
          <Button
            label={pw.data?.has_password ? t("acct_change_password") : t("acct_add_password")}
            onPress={savePassword}
            busy={savingPw}
            disabled={!newPw || (pw.data?.has_password && !curPw)}
          />
        </View>
      </Group>

      <Group title={t("acct_2fa")}>
        <Row label={t("acct_2fa")} detail={mfa.data?.enabled ? t("acct_2fa_on") : t("acct_2fa_off")} last={!setup && !backup && !mfa.data?.enabled && false} />
        <View style={{ paddingBottom: 12 }}>
          {backup ? (
            <>
              <Note text={t("acct_2fa_backup")} />
              <View style={[styles.codes, { backgroundColor: colors.bg, borderColor: colors.border }]}>
                {backup.map((c) => (
                  <Text key={c} style={[styles.code, { color: colors.textPrimary }]}>{c}</Text>
                ))}
              </View>
              <Button
                kind="secondary"
                label={t("acct_2fa_copy_key")}
                onPress={() => {
                  Clipboard.setStringAsync(backup.join("\n"));
                  Alert.alert(t("acct_copied"));
                }}
              />
            </>
          ) : mfa.data?.enabled ? (
            <>
              <Note text={t("acct_2fa_disable_hint")} />
              <Field value={disableSecret} onChangeText={setDisableSecret} secureTextEntry />
              <Button kind="secondary" label={t("acct_2fa_disable")} onPress={turnOffMfa} busy={mfaBusy} disabled={!disableSecret.trim()} />
            </>
          ) : setup ? (
            <>
              <Note text={t("acct_2fa_step1")} />
              <Button label={t("acct_2fa_open_app")} onPress={() => Linking.openURL(setup.otpauth_uri).catch(() => {})} />
              <Button
                kind="secondary"
                label={t("acct_2fa_copy_key")}
                onPress={() => {
                  Clipboard.setStringAsync(setup.secret);
                  Alert.alert(t("acct_copied"));
                }}
              />
              <Note text={t("acct_2fa_step2")} />
              <Field value={code} onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))} keyboardType="number-pad" textContentType="oneTimeCode" />
              <Button label={t("acct_2fa_confirm")} onPress={confirmMfa} busy={mfaBusy} disabled={code.length !== 6} />
            </>
          ) : (
            <Button label={t("acct_2fa_enable")} onPress={startMfa} busy={mfaBusy} />
          )}
          {!!mfaMsg && <Note text={mfaMsg} tone="error" />}
        </View>
      </Group>

      <Group title={t("acct_devices")}>
        {(devices.data ?? []).map((d, i, all) => {
          const seen = d.last_seen_at || d.created_at;
          const when = seen ? new Date(seen).toLocaleDateString(language, { day: "numeric", month: "short" }) : "";
          const label = [d.browser, d.os].filter(Boolean).join(" · ") || d.device_type || "Device";
          return (
            <Row
              key={d.id}
              label={label}
              detail={d.is_current ? t("acct_this_device") : [d.ip_address, when && t("acct_last_active").replace("{date}", when)].filter(Boolean).join(" · ")}
              onPress={d.is_current ? undefined : () => signOutDevice(d.id)}
              right={d.is_current ? undefined : <Text style={[styles.revoke, { color: colors.destructive }]}>{t("acct_revoke")}</Text>}
              last={i === all.length - 1}
            />
          );
        })}
        {!devices.data?.length && <Row label="—" last />}
      </Group>

      <Group>
        <Row label={t("acct_signout")} onPress={onSignOut} />
        <Row label={t("privacy_delete_account")} destructive onPress={onDeleteAccount} last />
      </Group>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  profile: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 22 },
  avatar: { width: 56, height: 56, borderRadius: 28, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 22 },
  profileName: { fontSize: 18 },
  profileEmail: { fontSize: 13.5, marginTop: 2 },
  codes: { borderWidth: StyleSheet.hairlineWidth, borderRadius: 12, padding: 12, flexDirection: "row", flexWrap: "wrap", gap: 10, marginVertical: 8 },
  code: { fontFamily: "monospace", fontSize: 14, width: "45%" },
  revoke: { fontSize: 13, fontWeight: "600" },
});
