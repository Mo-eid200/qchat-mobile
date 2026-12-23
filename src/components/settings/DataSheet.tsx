import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Switch } from "react-native";
import { useTranslation } from "../../i18n/useTranslation";
import { exportMyData } from "../../lib/api/account";
import {
  chatsSummary,
  deleteAllChats,
  getModelTraining,
  librarySummary,
  restoreLibrary,
  setModelTraining,
} from "../../lib/api/accountSettings";
import { getSettings, saveSettings, type UserSettings } from "../../lib/api/settings";
import { Group, Row, Sheet } from "../ui/Sheet";

/**
 * Data & library, like the website's Library and Data controls pages:
 * show Quark's steps, the library switch and housekeeping, model
 * improvement, download your data, and delete all chats.
 */
export default function DataSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const settings = useQuery({ queryKey: ["me-settings"], queryFn: getSettings, enabled: visible });
  const library = useQuery({ queryKey: ["me-library"], queryFn: librarySummary, enabled: visible });
  const chats = useQuery({ queryKey: ["me-chats-summary"], queryFn: chatsSummary, enabled: visible });
  const training = useQuery({ queryKey: ["model-training"], queryFn: getModelTraining, enabled: visible });
  const [busy, setBusy] = useState<string | null>(null);

  function patch(p: Parameters<typeof saveSettings>[0]) {
    const before = qc.getQueryData<UserSettings>(["me-settings"]);
    qc.setQueryData<UserSettings>(["me-settings"], (old) =>
      old ? ({ ...old, ...Object.fromEntries(Object.entries(p).map(([k, v]) => [k, { ...(old as any)[k], ...v }])) } as UserSettings) : old
    );
    saveSettings(p)
      .then((s) => qc.setQueryData(["me-settings"], s))
      .catch((e) => {
        qc.setQueryData(["me-settings"], before);
        Alert.alert(t("data_title"), e?.message || t("error_generic"));
      });
  }

  async function run(key: string, fn: () => Promise<unknown>, ok?: string) {
    setBusy(key);
    try {
      await fn();
      if (ok) Alert.alert(t("data_title"), ok);
    } catch (e: any) {
      Alert.alert(t("data_title"), e?.message || t("error_generic"));
    } finally {
      setBusy(null);
    }
  }

  const s = settings.data;
  const n = chats.data?.chats ?? 0;

  return (
    <Sheet visible={visible} title={t("data_title")} onClose={onClose}>
      <Group hint={t("data_show_steps_hint")}>
        <Row
          label={t("data_show_steps")}
          right={<Switch value={s?.chat?.show_steps !== false} onValueChange={(v) => patch({ chat: { show_steps: v } })} />}
          last
        />
      </Group>

      <Group title={t("data_library")} hint={t("data_library_hint")}>
        <Row
          label={t("data_library_on")}
          detail={library.data ? t("data_library_counts").replace("{n}", String(library.data.items)).replace("{r}", String(library.data.removed)) : undefined}
          right={<Switch value={s?.library?.enabled !== false} onValueChange={(v) => patch({ library: { enabled: v } })} />}
          last={!library.data?.removed}
        />
        {!!library.data?.removed && (
          <Row
            label={t("data_restore")}
            onPress={() => run("restore", async () => {
              await restoreLibrary();
              library.refetch();
            }, t("data_restored"))}
            last
          />
        )}
      </Group>

      <Group title={t("data_model")} hint={training.data && !training.data.eligible_plan ? t("data_model_not_eligible") : t("data_model_hint")}>
        <Row
          label={t("data_model")}
          right={
            <Switch
              value={!!training.data && !training.data.opted_out}
              disabled={!training.data?.eligible_plan || busy === "train"}
              onValueChange={(v) =>
                run("train", async () => {
                  qc.setQueryData(["model-training"], await setModelTraining(v));
                })
              }
            />
          }
          last
        />
      </Group>

      <Group>
        <Row label={t("data_download")} onPress={() => run("export", exportMyData)} />
        <Row
          label={t("data_delete_chats")}
          detail={n ? `${n}` : undefined}
          destructive
          onPress={() =>
            Alert.alert(t("data_delete_chats"), t("data_delete_chats_confirm").replace("{n}", String(n)), [
              { text: t("prompt_cancel"), style: "cancel" },
              {
                text: t("data_delete_chats"),
                style: "destructive",
                onPress: () =>
                  run("delete", async () => {
                    await deleteAllChats();
                    chats.refetch();
                    qc.invalidateQueries();
                  }, t("data_deleted")),
              },
            ])
          }
          last
        />
      </Group>
    </Sheet>
  );
}
