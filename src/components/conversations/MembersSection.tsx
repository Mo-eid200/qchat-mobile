import { View, Text } from "@/components/ui/Dir";
import { useCallback, useEffect, useState } from "react";
import { StyleSheet } from "react-native";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import { useWorkspace } from "../../context/WorkspaceContext";
import { getStoredToken } from "../../lib/api/authStorage";
import { fetchWorkspaceMembers, type MemberSummary } from "../../lib/api/members";

const ROLE_LABEL: Record<MemberSummary["role"], string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
};

export default function MembersSection() {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const { activeWorkspace } = useWorkspace();

  const [members, setMembers] = useState<MemberSummary[]>([]);
  // 🔧 بنفرّق بين "لسه بيحمّل" (مانوريش القسم خالص) و"اتحمّل فعلاً
  // ورجع فاضي" (نوري رسالة خفيفة -- ده حالة طبيعية ممكنة حسب حدود
  // الباقة/الاشتراك، مش خطأ).
  const [loaded, setLoaded] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!activeWorkspace?.id) {
      setMembers([]);
      setLoaded(false);
      return;
    }
    const token = await getStoredToken();
    if (!token) {
      setMembers([]);
      setLoaded(false);
      return;
    }
    const list = await fetchWorkspaceMembers(token, activeWorkspace.id);
    setMembers(list);
    setLoaded(true);
  }, [activeWorkspace?.id]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  if (!loaded) return null;

  return (
    <View>
      <Text style={[styles.headerTitle, { fontFamily: fontSemibold, color: colors.textMuted }]}>{t("sidebar_members")}</Text>

      {members.length === 0 && (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>
          {t("sidebar_members_only_you")}
        </Text>
      )}

      {members.map((m) => (
        <View key={m.id} style={styles.row}>
          <View style={[styles.avatar, { backgroundColor: `${colors.accentRed}24` }]}>
            <Text style={[styles.avatarText, { color: colors.accentRed }]}>{(m.name[0] ?? "?").toUpperCase()}</Text>
          </View>
          <Text style={[styles.name, { fontFamily: fontRegular, color: colors.textSecondary }]} numberOfLines={1}>
            {m.name}
          </Text>
          <Text style={[styles.role, { fontFamily: fontRegular, color: colors.textMuted }]}>{ROLE_LABEL[m.role]}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  headerTitle: {
    fontSize: moderateScale(11),
    letterSpacing: 0.6,
    textTransform: "uppercase",
    paddingHorizontal: moderateScale(8),
    marginBottom: moderateScale(6),
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: moderateScale(8),
    height: moderateScale(34),
    paddingHorizontal: moderateScale(8),
  },
  avatar: {
    width: moderateScale(20),
    height: moderateScale(20),
    borderRadius: moderateScale(6),
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: moderateScale(10), fontWeight: "700" },
  name: { flex: 1, fontSize: moderateScale(12.5) },
  role: { fontSize: moderateScale(11) },
  empty: { fontSize: moderateScale(12), paddingHorizontal: moderateScale(8), paddingVertical: moderateScale(6) },
});
