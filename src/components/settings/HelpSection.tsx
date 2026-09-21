import React from "react";
import { useTranslation } from "../../i18n/useTranslation";
import SettingsSection from "./SectionLabel";
import { SettingsNavRow } from "./SettingsRow";

export default function HelpSection({
  onHelpCenter,
  onWhatsNew,
  onContact,
}: {
  onHelpCenter?: () => void;
  onWhatsNew?: () => void;
  onContact?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <SettingsSection title={t("help_title")}>
      <SettingsNavRow icon="help-circle" label={t("help_center")} onPress={onHelpCenter} withDivider />
      <SettingsNavRow icon="gift" label={t("help_whats_new")} onPress={onWhatsNew} withDivider />
      <SettingsNavRow icon="mail" label={t("help_contact")} onPress={onContact} withDivider={false} />
    </SettingsSection>
  );
}
