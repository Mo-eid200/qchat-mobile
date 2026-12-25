import React from "react";
import { useTranslation } from "../../i18n/useTranslation";
import SettingsSection from "./SectionLabel";
import { SettingsNavRow } from "./SettingsRow";

export default function PrivacySection({
  onStorage,
  onExportData,
  onDeleteAllData,
  onPrivacyPolicy,
}: {
  onStorage?: () => void;
  onExportData?: () => void;
  onDeleteAllData?: () => void;
  onPrivacyPolicy?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SettingsSection title={t("privacy_title")}>
      <SettingsNavRow icon="hard-drive" label={t("storage_row")} onPress={onStorage} withDivider />
      <SettingsNavRow icon="database" label={t("data_row")} onPress={onExportData} withDivider />
      <SettingsNavRow icon="shield" label={t("privacy_policy")} onPress={onPrivacyPolicy} withDivider />
      <SettingsNavRow icon="trash" label={t("privacy_delete_account")} onPress={onDeleteAllData} destructive withDivider={false} />
    </SettingsSection>
  );
}
