import * as Updates from "expo-updates";
import Constants from "expo-constants";
import { useEffect, useState } from "react";
import { ContactSheet, HelpCenterSheet, LegalSheet, WhatsNewSheet } from "./settings/HelpSheets";
import AccountSheet from "./settings/AccountSheet";
import DataSheet from "./settings/DataSheet";
import StorageSheet from "./settings/StorageSheet";
import ConnectedAppsSheet from "./settings/ConnectedAppsSheet";
import PersonalizationSheet from "./settings/PersonalizationSheet";
import { getDefaultModel, saveDefaultModel } from "../lib/prefs";
import PlanCard from "./settings/PlanCard";
import { exportMyData } from "../lib/api/account";
import DeleteAccountSheet from "./settings/DeleteAccountSheet";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, saveSettings } from "../lib/api/settings";
import { Alert, Image, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Text } from "./ui/AppText";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { moderateScale, verticalScale } from "react-native-size-matters";
import { useColors } from "../constants/colors";
import { SPACE_MD, SPACE_SM } from "../constants/sizes";
import { LANGUAGES, useLanguage } from "../context/LanguageContext";
import { useTheme } from "../context/ThemeContext";
import { useTranslation } from "../i18n/useTranslation";
import { useAppFont } from "../lib/useAppFont";
import { useCurrentUserQuery } from "../hooks/useCurrentUserQuery";
import { useUnreadCountQuery } from "../hooks/useNotificationsQuery";
import { useSound } from "../context/SoundContext";
import { useSecurity } from "../context/SecurityContext";
import SecuritySection from "./settings/SecuritySection";
import { LanguagePickerOverlay } from "./LanguagePicker";
import ModelSelectSheet from "./ModelSelectSheet";
import { useModelsQuery } from "../hooks/useModelsQuery";
import AccountCard from "./settings/AccountCard";
import AIBehaviorSection from "./settings/AIBehaviorSection";
import AppearanceSection from "./settings/AppearanceSection";
import HelpSection from "./settings/HelpSection";
import MemoryManagerSheet from "./settings/MemoryManagerSheet";
import NotificationsSection from "./settings/NotificationsSection";
import NotificationsFeedSheet from "./settings/NotificationsFeedSheet";
import PrivacySection from "./settings/PrivacySection";

const SETTINGS_SOURCE = require("../../assets/setting.png");
const ICON_SIZE = moderateScale(20);
const TITLE_SIZE = moderateScale(16);

export default function SettingsPanel({
  bottomInset = 0,
  onSignOut,
}: {
  bottomInset?: number;
  onSignOut?: () => void;
}) {
  const { data: currentUser } = useCurrentUserQuery();
  const userName = currentUser?.fullName || currentUser?.email || "...";
  const userEmail = currentUser?.email ?? "";
  const insets = useSafeAreaInsets();
  const fontBold = useAppFont("bold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();

  const { mode: appearanceMode, setMode: setAppearanceMode } = useTheme();
  const modelsQuery = useModelsQuery(null, null);
  const models = modelsQuery.data ?? [];
  const [defaultModelId, setDefaultModelIdState] = useState<string | null>(null);
  useEffect(() => {
    getDefaultModel().then((id) => id && setDefaultModelIdState(id));
  }, []);
  const setDefaultModelId = (id: string) => {
    setDefaultModelIdState(id);
    saveDefaultModel(id);
  };
  const [modelSheetOpen, setModelSheetOpen] = useState(false);
  const [thinkingByDefault, setThinkingByDefault] = useState(true);
  // memory on/off lives on the account (same switch as the website)
  const settingsQuery = useQuery({ queryKey: ["me-settings"], queryFn: getSettings });
  const qc = useQueryClient();
  const memoryEnabled = settingsQuery.data?.memory?.enabled ?? true;
  const setMemoryEnabled = (enabled: boolean) => {
    const before = qc.getQueryData(["me-settings"]);
    qc.setQueryData(["me-settings"], (old: any) => (old ? { ...old, memory: { ...old.memory, enabled } } : old));
    saveSettings({ memory: { enabled } })
      .then((s) => qc.setQueryData(["me-settings"], s))
      .catch(() => qc.setQueryData(["me-settings"], before));
  };
  const [memorySheetOpen, setMemorySheetOpen] = useState(false);
  const [storageOpen, setStorageOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [personalizationOpen, setPersonalizationOpen] = useState(false);
  const [appsOpen, setAppsOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [dataOpen, setDataOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [whatsNewOpen, setWhatsNewOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [legal, setLegal] = useState<"privacy" | "terms" | null>(null);
  const [legalPage, setLegalPage] = useState<"privacy" | "terms">("privacy");
  const [replyNotifications, setReplyNotifications] = useState(true);
  const { soundsEnabled, setSoundsEnabled } = useSound();
  const { biometricLockEnabled, setBiometricLockEnabled, biometricAvailable } = useSecurity();
  const [notificationsFeedOpen, setNotificationsFeedOpen] = useState(false);
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);
  const { language } = useLanguage();
  const activeLanguageNative = LANGUAGES.find((l) => l.code === language)?.native ?? "English";

  // 🔧 عدد الإشعارات غير المقروءة -- بيبان جمب صف "Activity" في
  // الإعدادات، ونفس الكاش (React Query) بيتزامن مع القائمة نفسها.
  const { data: unreadCount } = useUnreadCountQuery();

  if (!defaultModelId && models.length > 0) setDefaultModelId(models[0].id);
  const defaultModelName = models.find((m) => m.id === defaultModelId)?.name ?? "...";

  return (
    <View style={[styles.wrap, { paddingTop: insets.top }]}>
      <View style={styles.logoHeader}>
        <Image source={SETTINGS_SOURCE} style={{ width: ICON_SIZE, height: ICON_SIZE }} resizeMode="contain" />
        <Text style={[styles.logoText, { fontFamily: "PTSerif_700Bold", color: colors.textPrimary }]}>
          {t("settings_title")}
        </Text>
      </View>

      <ScrollView
        style={styles.scrollFlex}
        contentContainerStyle={[styles.scroll, { paddingBottom: verticalScale(16) }]}
        showsVerticalScrollIndicator={false}
      >
        <AccountCard name={userName} email={userEmail} onPress={() => setAccountOpen(true)} />

        <PlanCard />

        <AppearanceSection
          mode={appearanceMode}
          onChangeMode={setAppearanceMode}
          languageLabel={activeLanguageNative}
          onPressLanguage={() => setLanguagePickerOpen(true)}
        />

        <AIBehaviorSection
          defaultModelLabel={defaultModelName}
          onPressDefaultModel={() => setModelSheetOpen(true)}
          thinkingByDefault={thinkingByDefault}
          onToggleThinking={setThinkingByDefault}
          memoryEnabled={memoryEnabled}
          onPressMemory={() => setMemorySheetOpen(true)}
          onPressPersonalization={() => setPersonalizationOpen(true)}
          onPressApps={() => setAppsOpen(true)}
        />

        <NotificationsSection
          replyNotifications={replyNotifications}
          onToggleReply={setReplyNotifications}
          sounds={soundsEnabled}
          onToggleSounds={setSoundsEnabled}
          unreadCount={unreadCount}
          onOpenFeed={() => setNotificationsFeedOpen(true)}
        />

        <SecuritySection
          biometricEnabled={biometricLockEnabled}
          onToggleBiometric={setBiometricLockEnabled}
          biometricAvailable={biometricAvailable}
        />

        <PrivacySection
          onStorage={() => setStorageOpen(true)}
          onExportData={() => setDataOpen(true)}
          onDeleteAllData={() => setDeleteOpen(true)}
          onPrivacyPolicy={() => {
            setLegalPage("privacy");
            setLegal("privacy");
          }}
        />

        <HelpSection
          onHelpCenter={() => setHelpOpen(true)}
          onWhatsNew={() => setWhatsNewOpen(true)}
          onContact={() => setContactOpen(true)}
        />

        <Pressable style={styles.signOutBtn} onPress={onSignOut}>
          <Text style={[styles.signOutText, { fontFamily: fontBold, color: colors.destructive }]}>
            {t("settings_sign_out")}
          </Text>
        </Pressable>

        {/* which version is running: the app, and the update it's on */}
        <Text style={[styles.versionLine, { fontFamily: fontRegular, color: colors.textDisabled }]}>
          {`QChat ${Constants.expoConfig?.version ?? ""} · ${Updates.isEmbeddedLaunch || !Updates.updateId ? "built-in" : Updates.updateId.slice(0, 8)}`}
        </Text>
      </ScrollView>

      <ModelSelectSheet
        visible={modelSheetOpen}
        onClose={() => setModelSheetOpen(false)}
        models={models}
        selectedId={defaultModelId ?? ""}
        onSelect={(id) => {
          setDefaultModelId(id);
          setModelSheetOpen(false);
        }}
      />

      <PersonalizationSheet visible={personalizationOpen} onClose={() => setPersonalizationOpen(false)} />
      <AccountSheet
        visible={accountOpen}
        onClose={() => setAccountOpen(false)}
        onSignOut={() => {
          setAccountOpen(false);
          onSignOut?.();
        }}
        onDeleteAccount={() => {
          setAccountOpen(false);
          setTimeout(() => setDeleteOpen(true), 350);
        }}
      />
      <DataSheet visible={dataOpen} onClose={() => setDataOpen(false)} />
      <StorageSheet
        visible={storageOpen}
        onClose={() => setStorageOpen(false)}
        onOpenMemory={() => {
          setStorageOpen(false);
          setTimeout(() => setMemorySheetOpen(true), 350);
        }}
      />
      <HelpCenterSheet
        visible={helpOpen}
        onClose={() => setHelpOpen(false)}
        onContact={() => {
          setHelpOpen(false);
          setTimeout(() => setContactOpen(true), 350);
        }}
      />
      <WhatsNewSheet visible={whatsNewOpen} onClose={() => setWhatsNewOpen(false)} />
      <ContactSheet visible={contactOpen} onClose={() => setContactOpen(false)} />
      <LegalSheet visible={!!legal} page={legalPage} onClose={() => setLegal(null)} />
      <ConnectedAppsSheet visible={appsOpen} onClose={() => setAppsOpen(false)} />

      <DeleteAccountSheet
        visible={deleteOpen}
        email={userEmail}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          setDeleteOpen(false);
          onSignOut?.();
        }}
      />

      <MemoryManagerSheet
        visible={memorySheetOpen}
        onClose={() => setMemorySheetOpen(false)}
        memoryEnabled={memoryEnabled}
        onToggleMemoryEnabled={setMemoryEnabled}
      />

      <NotificationsFeedSheet
        visible={notificationsFeedOpen}
        onClose={() => setNotificationsFeedOpen(false)}
      />

      <LanguagePickerOverlay
        visible={languagePickerOpen}
        onClose={() => setLanguagePickerOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  versionLine: { textAlign: "center", fontSize: 11, marginTop: 6, marginBottom: 4 },
  logoHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACE_SM,
    paddingHorizontal: SPACE_MD,
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(8),
  },
  logoText: {
    fontSize: TITLE_SIZE,
    lineHeight: ICON_SIZE,
  },
  scrollFlex: { flex: 1 },
  scroll: { paddingHorizontal: moderateScale(10), paddingTop: moderateScale(4) },
  signOutBtn: {
    alignItems: "center",
    paddingVertical: moderateScale(14),
    marginTop: moderateScale(4),
  },
  signOutText: { fontSize: moderateScale(13.5) },
});
