import { View, Pressable, Text, Feather } from "@/components/ui/Dir";
import React, { useState } from "react";
import { StyleSheet } from "react-native";
import { TextInput } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import { useWorkspace } from "../../context/WorkspaceContext";
import { getStoredToken } from "../../lib/api/authStorage";
import { createWorkspace, renameWorkspace } from "../../lib/api/workspaces";
import type { WorkspaceSummary } from "../../types/sidebar";
import BottomSheet from "../BottomSheet";
import Collapsible from "./Collapsible";
import InputPromptSheet from "./InputPromptSheet";

export default function WorkspacePickerSheet({
  visible,
  onClose,
  workspaces,
  activeWorkspaceId,
  onSelect,
}: {
  visible: boolean;
  onClose: () => void;
  workspaces: WorkspaceSummary[];
  activeWorkspaceId: string | null;
  onSelect: (id: string) => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const { refreshWorkspaces } = useWorkspace();

  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [renameTarget, setRenameTarget] = useState<WorkspaceSummary | null>(null);

  function openCreate() {
    setNewName("");
    setCreating(true);
  }

  async function submitCreate() {
    const trimmed = newName.trim();
    if (!trimmed) {
      setCreating(false);
      return;
    }
    setCreating(false);
    setNewName("");
    const token = await getStoredToken();
    if (!token) return;
    const created = await createWorkspace(token, trimmed);
    if (created) refreshWorkspaces();
  }

  async function handleRename(title: string) {
    if (!renameTarget) return;
    const token = await getStoredToken();
    if (token) {
      const success = await renameWorkspace(token, renameTarget.id, title);
      if (success) refreshWorkspaces();
    }
    setRenameTarget(null);
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={[styles.title, { fontFamily: fontSemibold, color: colors.textPrimary }]}>
          {t("sidebar_workspaces_title")}
        </Text>
        <Pressable onPress={creating ? submitCreate : openCreate} hitSlop={10} style={styles.addBtn}>
          <Feather name={creating ? "check" : "plus"} size={moderateScale(16)} color={colors.accentRed} />
        </Pressable>
      </View>

      {/* 🔧 نفس فكرة إنشاء المشروع بالحركة بالظبط -- حقل بيظهر من العدم
          هنا برضو، اتساق مع نفس النمط في التطبيق كله. */}
      <Collapsible open={creating} maxHeight={moderateScale(52)}>
        <View style={styles.createRow}>
          <TextInput
            value={newName}
            onChangeText={setNewName}
            placeholder={t("sidebar_workspace_name_placeholder")}
            placeholderTextColor={colors.textDisabled}
            style={[styles.createInput, { fontFamily: fontRegular, color: colors.textPrimary, backgroundColor: colors.surfaceFloating }]}
            autoFocus={creating}
            onSubmitEditing={submitCreate}
            returnKeyType="done"
          />
        </View>
      </Collapsible>

      <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
        {workspaces.map((ws, i) => {
          const isActive = ws.id === activeWorkspaceId;
          return (
            <Pressable
              key={ws.id}
              onPress={() => {
                onSelect(ws.id);
                onClose();
              }}
              onLongPress={() => setRenameTarget(ws)}
              delayLongPress={280}
              style={[styles.row, i < workspaces.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
            >
              <View style={[styles.dot, { backgroundColor: colors.accentRed }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { fontFamily: fontRegular, color: isActive ? colors.accentRed : colors.textPrimary }]}>
                  {ws.name}
                </Text>
                {ws.plan ? <Text style={[styles.plan, { fontFamily: fontRegular, color: colors.textMuted }]}>{ws.plan}</Text> : null}
              </View>
              {isActive && <Feather name="check" size={16} color={colors.accentRed} />}
            </Pressable>
          );
        })}
      </View>

      <InputPromptSheet
        visible={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title={t("sidebar_rename_workspace_title")}
        placeholder={t("sidebar_workspace_name_placeholder")}
        initialValue={renameTarget?.name ?? ""}
        confirmLabel={t("prompt_save")}
        onConfirm={handleRename}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: moderateScale(18),
    marginBottom: moderateScale(10),
  },
  title: { fontSize: moderateScale(15) },
  addBtn: { width: moderateScale(24), height: moderateScale(24), alignItems: "center", justifyContent: "center" },
  createRow: { paddingHorizontal: moderateScale(14), paddingBottom: moderateScale(10) },
  createInput: {
    borderRadius: moderateScale(10),
    paddingHorizontal: moderateScale(12),
    height: moderateScale(40),
    fontSize: moderateScale(14),
  },
  group: { marginHorizontal: moderateScale(14), borderRadius: moderateScale(14), overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: moderateScale(10), paddingVertical: moderateScale(12), paddingHorizontal: moderateScale(14) },
  dot: { width: moderateScale(6), height: moderateScale(6), borderRadius: moderateScale(3) },
  name: { fontSize: moderateScale(14) },
  plan: { fontSize: moderateScale(11), marginTop: 1, textTransform: "capitalize" },
});
