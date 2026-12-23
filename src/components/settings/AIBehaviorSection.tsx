import React from "react";
import { useTranslation } from "../../i18n/useTranslation";
import SettingsSection from "./SectionLabel";
import { SettingsNavRow, SettingsToggleRow } from "./SettingsRow";

export default function AIBehaviorSection({
  defaultModelLabel,
  onPressDefaultModel,
  thinkingByDefault,
  onToggleThinking,
  memoryEnabled,
  onPressMemory,
  onPressPersonalization,
  onPressApps,
}: {
  defaultModelLabel: string;
  onPressDefaultModel: () => void;
  thinkingByDefault: boolean;
  onToggleThinking: (v: boolean) => void;
  memoryEnabled: boolean;
  onPressMemory: () => void;
  onPressPersonalization: () => void;
  onPressApps: () => void;
}) {
  const { t } = useTranslation();

  return (
    <SettingsSection title={t("ai_behavior_title")}>
      <SettingsNavRow icon="user" label={t("pers_row")} onPress={onPressPersonalization} withDivider />
      <SettingsNavRow icon="grid" label={t("apps_row")} onPress={onPressApps} withDivider />
      <SettingsNavRow icon="cpu" label={t("ai_behavior_default_model")} value={defaultModelLabel} onPress={onPressDefaultModel} withDivider />
      <SettingsToggleRow icon="zap" label={t("ai_behavior_thinking_default")} value={thinkingByDefault} onChange={onToggleThinking} withDivider />
      <SettingsNavRow
        icon="database"
        label={t("ai_behavior_memory")}
        value={memoryEnabled ? t("ai_behavior_on") : t("ai_behavior_off")}
        onPress={onPressMemory}
        withDivider={false}
      />
    </SettingsSection>
  );
}
