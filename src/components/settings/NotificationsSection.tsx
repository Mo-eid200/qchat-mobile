import React from "react";
import { useTranslation } from "../../i18n/useTranslation";
import SettingsSection from "./SectionLabel";
import { SettingsNavRow, SettingsToggleRow } from "./SettingsRow";

export default function NotificationsSection({
  replyNotifications,
  onToggleReply,
  sounds,
  onToggleSounds,
  unreadCount,
  onOpenFeed,
}: {
  replyNotifications: boolean;
  onToggleReply: (v: boolean) => void;
  sounds: boolean;
  onToggleSounds: (v: boolean) => void;
  unreadCount?: number;
  onOpenFeed?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SettingsSection title={t("notifications_title")}>
      <SettingsNavRow
        icon="activity"
        label={t("notifications_activity")}
        value={unreadCount && unreadCount > 0 ? String(unreadCount) : undefined}
        onPress={onOpenFeed}
        withDivider
      />
      <SettingsToggleRow icon="bell" label={t("notifications_reply")} value={replyNotifications} onChange={onToggleReply} withDivider />
      <SettingsToggleRow icon="volume-2" label={t("notifications_sounds")} value={sounds} onChange={onToggleSounds} withDivider={false} />
    </SettingsSection>
  );
}
