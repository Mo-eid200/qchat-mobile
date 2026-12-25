import { Feather } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Text } from "../ui/AppText";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import { getStoredToken } from "../../lib/api/authStorage";
import { fetchWorkspaceTree, moveSessionToFolder, type FolderSummary } from "../../lib/api/chatFolders";
import BottomSheet from "../BottomSheet";

// 🔧 قائمة اختيار مشروع لأي محادثة -- بتجيب المشاريع المتاحة في
// *نفس نطاق المحادثة* (Console أو Workspace بتاعتها) بس، عشان
// المستخدم مايشوفش مشاريع من مكان تاني مالوش علاقة بيها.
export default function AddToProjectSheet({
  visible,
  onClose,
  sessionId,
  agentId,
  workspaceId,
  onMoved,
}: {
  visible: boolean;
  onClose: () => void;
  sessionId: string | null;
  agentId?: string | null;
  workspaceId?: string | null;
  onMoved?: () => void;
}) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const [folders, setFolders] = useState<FolderSummary[]>([]);

  useEffect(() => {
    if (!visible) return;
    (async () => {
      const token = await getStoredToken();
      if (!token) return;
      const tree = await fetchWorkspaceTree(token, agentId, workspaceId);
      setFolders(tree.folders);
    })();
  }, [visible, agentId, workspaceId]);

  async function handleSelect(folderId: string) {
    if (!sessionId) return;
    const token = await getStoredToken();
    if (!token) return;
    const success = await moveSessionToFolder(token, sessionId, folderId);
    if (success) onMoved?.();
    onClose();
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <Text style={[styles.title, { fontFamily: fontSemibold, color: colors.textPrimary }]}>
        {t("sidebar_add_to_project_title")}
      </Text>

      {folders.length === 0 ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textMuted }]}>
          {t("sidebar_no_projects")}
        </Text>
      ) : (
        <View style={[styles.group, { backgroundColor: colors.surfaceFloating }]}>
          {folders.map((folder, i) => (
            <Pressable
              key={folder.id}
              onPress={() => handleSelect(folder.id)}
              style={[styles.row, i < folders.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border }]}
            >
              <Feather name="folder" size={16} color={colors.textMuted} />
              <Text style={[styles.name, { fontFamily: fontRegular, color: colors.textPrimary }]} numberOfLines={1}>
                {folder.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: moderateScale(15), paddingHorizontal: moderateScale(18), marginBottom: moderateScale(10) },
  group: { marginHorizontal: moderateScale(14), borderRadius: moderateScale(14), overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: moderateScale(10), paddingVertical: moderateScale(12), paddingHorizontal: moderateScale(14) },
  name: { flex: 1, fontSize: moderateScale(14) },
  empty: { fontSize: moderateScale(13), paddingHorizontal: moderateScale(18), paddingVertical: moderateScale(10) },
});
