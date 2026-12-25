import { Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import type { WorkspaceSummary } from "../../types/sidebar";

export default function ScopeSwitcher({
  environment,
  onChangeEnvironment,
  activeWorkspace,
  onPressWorkspaceName,
}: {
  environment: "personal" | "workspace";
  onChangeEnvironment: (env: "personal" | "workspace") => void;
  activeWorkspace: WorkspaceSummary | null;
  onPressWorkspaceName?: () => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontBold = useAppFont("bold");
  const { t } = useTranslation();
  const colors = useColors();

  return (
    <View style={styles.wrap}>
      <View style={[styles.toggle, { backgroundColor: `${colors.textPrimary}0A` }]}>
        <Pressable
          onPress={() => onChangeEnvironment("personal")}
          style={[
            styles.toggleBtn,
            environment === "personal" && { backgroundColor: `${colors.accentBlue}29` },
          ]}
        >
          <Feather name="user" size={moderateScale(13)} color={environment === "personal" ? colors.accentBlue : colors.textMuted} />
          <Text
            style={[
              styles.toggleLabel,
              { fontFamily: fontSemibold, color: environment === "personal" ? colors.accentBlue : colors.textMuted },
            ]}
          >
            {t("sidebar_console")}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChangeEnvironment("workspace")}
          style={[
            styles.toggleBtn,
            environment === "workspace" && { backgroundColor: `${colors.accentRed}29` },
          ]}
        >
          <Feather name="briefcase" size={moderateScale(13)} color={environment === "workspace" ? colors.accentRed : colors.textMuted} />
          <Text
            style={[
              styles.toggleLabel,
              { fontFamily: fontSemibold, color: environment === "workspace" ? colors.accentRed : colors.textMuted },
            ]}
          >
            {t("sidebar_workspace")}
          </Text>
        </Pressable>
      </View>

      {/* 🔧 إعادة تصميم -- بطاقة مميزة بصريًا (خلفية ملوّنة + دايرة
          بحرف أول اسم الـ Workspace) بدل نص عادي بس، عشان المستخدم
          ياخد باله فورًا هو واقف على أنهي Workspace. */}
      {environment === "workspace" && activeWorkspace && (
        <Pressable
          style={[styles.workspaceCard, { backgroundColor: `${colors.accentRed}14`, borderColor: `${colors.accentRed}33` }]}
          onPress={onPressWorkspaceName}
        >
          <View style={[styles.workspaceAvatar, { backgroundColor: colors.accentRed }]}>
            <Text style={styles.workspaceAvatarText}>{activeWorkspace.name[0]?.toUpperCase() ?? "W"}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.workspaceNameText, { fontFamily: fontBold, color: colors.textPrimary }]} numberOfLines={1}>
              {activeWorkspace.name}
            </Text>
            {activeWorkspace.plan ? (
              <Text style={[styles.workspacePlan, { fontFamily: fontSemibold, color: colors.accentRed }]}>
                {activeWorkspace.plan}
              </Text>
            ) : null}
          </View>
          <Feather name="chevron-down" size={moderateScale(15)} color={colors.accentRed} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: moderateScale(12), paddingVertical: moderateScale(8), gap: moderateScale(8) },
  toggle: {
    flexDirection: "row",
    borderRadius: moderateScale(10),
    padding: moderateScale(3),
    gap: moderateScale(3),
  },
  toggleBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: moderateScale(6),
    paddingVertical: moderateScale(7),
    borderRadius: moderateScale(8),
  },
  toggleLabel: { fontSize: moderateScale(12.5) },
  workspaceCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(10),
    borderRadius: moderateScale(12),
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: moderateScale(10),
    paddingVertical: moderateScale(8),
  },
  workspaceAvatar: {
    width: moderateScale(28),
    height: moderateScale(28),
    borderRadius: moderateScale(9),
    alignItems: "center",
    justifyContent: "center",
  },
  workspaceAvatarText: { color: "#fff", fontSize: moderateScale(13), fontWeight: "700" },
  workspaceNameText: { fontSize: moderateScale(13.5) },
  workspacePlan: {
    fontSize: moderateScale(10),
    textTransform: "capitalize",
    marginTop: 1,
  },
});
