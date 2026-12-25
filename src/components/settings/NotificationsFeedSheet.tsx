import { Feather } from "@expo/vector-icons";
import { useViewer } from "../../context/ViewerContext";
import { useBilling } from "../../context/BillingContext";
import * as Linking from "expo-linking";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import { useTranslation } from "../../i18n/useTranslation";
import { useAppFont } from "../../lib/useAppFont";
import { useNotificationMutations, useNotificationsQuery } from "../../hooks/useNotificationsQuery";
import type { AppNotification } from "../../lib/api/notifications";
import BottomSheet from "../BottomSheet";

// 🔧 نفس تصنيف الموقع بالظبط -- أيقونة ولون لكل category.
const CATEGORY_CONFIG: Record<string, { icon: keyof typeof Feather.glyphMap; color: string }> = {
  security: { icon: "shield", color: "#f87171" },
  workspace: { icon: "users", color: "#60a5fa" },
  billing: { icon: "credit-card", color: "#fbbf24" },
  support: { icon: "message-circle", color: "#34d399" },
  agents: { icon: "cpu", color: "#c084fc" },
  announcement: { icon: "bell", color: "#f5c563" },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.floor(hrs / 24);
  return `${days}d`;
}

export default function NotificationsFeedSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const colors = useColors();
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const fontBold = useAppFont("bold");

  const { data: notifications, isLoading } = useNotificationsQuery();
  const viewer = useViewer();
  const { openPlans } = useBilling();
  const { markRead, markAllRead } = useNotificationMutations();
  const items = notifications ?? [];
  const unreadCount = items.filter((n) => !n.isRead).length;

  function handlePress(n: AppNotification) {
    if (!n.isRead) markRead(n.id);
    if (!n.link) return;
    if (/billing/.test(n.link)) {
      onClose();
      setTimeout(() => openPlans(), 300);
    } else if (/^https?:\/\//i.test(n.link)) viewer.openWeb(n.link);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={[styles.title, { fontFamily: fontBold, color: colors.textPrimary }]}>
          {t("notifications_activity")}
        </Text>
        {unreadCount > 0 && (
          <Pressable onPress={() => markAllRead()} style={styles.markAllBtn} hitSlop={8}>
            <Feather name="check-circle" size={13} color={colors.textMuted} />
            <Text style={[styles.markAllText, { fontFamily: fontRegular, color: colors.textMuted }]}>
              {t("notifications_mark_all_read")}
            </Text>
          </Pressable>
        )}
      </View>

      {isLoading ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>...</Text>
      ) : items.length === 0 ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>
          {t("notifications_empty")}
        </Text>
      ) : (
        items.map((n) => {
          const config = CATEGORY_CONFIG[n.category] || CATEGORY_CONFIG.security;
          return (
            <Pressable
              key={n.id}
              onPress={() => handlePress(n)}
              style={[styles.row, { borderBottomColor: colors.border }, !n.isRead && { backgroundColor: `${colors.textPrimary}05` }]}
            >
              <View style={styles.iconWrap}>
                {!n.isRead ? (
                  <View style={[styles.unreadDot, { backgroundColor: colors.destructive }]} />
                ) : (
                  <Feather name={config.icon} size={15} color={config.color} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <View style={styles.rowTop}>
                  <Text
                    style={[
                      styles.rowTitle,
                      { fontFamily: n.isRead ? fontRegular : fontSemibold, color: n.isRead ? colors.textSecondary : colors.textPrimary },
                    ]}
                    numberOfLines={1}
                  >
                    {n.title}
                  </Text>
                  <Text style={[styles.rowTime, { fontFamily: fontRegular, color: colors.textDisabled }]}>
                    {timeAgo(n.createdAt)}
                  </Text>
                </View>
                {n.body ? (
                  <Text style={[styles.rowBody, { fontFamily: fontRegular, color: colors.textMuted }]} numberOfLines={1}>
                    {n.body}
                  </Text>
                ) : null}
              </View>
              {n.link ? <Feather name="external-link" size={12} color={colors.textDisabled} /> : null}
            </Pressable>
          );
        })
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingBottom: 14,
  },
  title: { fontSize: 16 },
  markAllBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  markAllText: { fontSize: 11 },
  empty: { fontSize: 13, textAlign: "center", paddingVertical: moderateScale(40) },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: moderateScale(10),
    paddingVertical: moderateScale(12),
    paddingHorizontal: moderateScale(18),
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  iconWrap: { width: moderateScale(18), alignItems: "center", marginTop: moderateScale(2) },
  unreadDot: { width: moderateScale(7), height: moderateScale(7), borderRadius: moderateScale(3.5) },
  rowTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: moderateScale(8) },
  rowTitle: { flex: 1, fontSize: moderateScale(13) },
  rowTime: { fontSize: moderateScale(10.5) },
  rowBody: { fontSize: moderateScale(12), marginTop: 2 },
});
