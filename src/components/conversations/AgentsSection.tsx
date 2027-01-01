import { View, Pressable, Text } from "@/components/ui/Dir";
import { StyleSheet } from "react-native";
import { moderateScale } from "react-native-size-matters";
import { useAppFont } from "../../lib/useAppFont";
import { useAgentRuntime } from "../../context/AgentRuntimeContext";
import { useWorkspace } from "../../context/WorkspaceContext";
import { useTranslation } from "../../i18n/useTranslation";
import { useColors } from "../../constants/colors";
import { useAgentsQuery } from "../../hooks/useAgentsQuery";

export default function AgentsSection({ environment }: { environment: "personal" | "workspace" }) {
  const fontSemibold = useAppFont("semibold");
  const fontRegular = useAppFont("regular");
  const { t } = useTranslation();
  const colors = useColors();
  const { activeAgentId, setActiveAgentId, clearActiveAgent } = useAgentRuntime();
  const { activeWorkspace } = useWorkspace();
  const workspaceId = environment === "workspace" ? activeWorkspace?.id ?? null : null;
  const agentsQuery = useAgentsQuery(workspaceId);
  const agents = agentsQuery.data ?? [];

  return (
    <View>
      <Text style={[styles.headerTitle, { fontFamily: fontSemibold, color: colors.textMuted }]}>{t("sidebar_agents")}</Text>

      {agents.length === 0 ? (
        <Text style={[styles.empty, { fontFamily: fontRegular, color: colors.textDisabled }]}>{t("sidebar_no_agents")}</Text>
      ) : (
        agents.map((agent) => {
          const isActive = activeAgentId === agent.id;
          return (
            <Pressable
              key={agent.id}
              onPress={() => (isActive ? clearActiveAgent() : setActiveAgentId(agent.id, agent.name))}
              style={[styles.row, isActive && { backgroundColor: `${colors.accentViolet}1F` }]}
            >
              <View style={[styles.avatar, { backgroundColor: `${colors.accentViolet}24` }, isActive && { backgroundColor: `${colors.accentViolet}47` }]}>
                <Text style={styles.avatarText}>{agent.name[0]?.toUpperCase() ?? "A"}</Text>
              </View>
              <Text
                style={[styles.rowLabel, { fontFamily: fontRegular, color: isActive ? "#c4b5fd" : colors.textSecondary }]}
                numberOfLines={1}
              >
                {agent.name}
              </Text>
              {isActive && <View style={[styles.activeDot, { backgroundColor: colors.accentViolet }]} />}
            </Pressable>
          );
        })
      )}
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
    borderRadius: moderateScale(8),
  },
  avatar: {
    width: moderateScale(20),
    height: moderateScale(20),
    borderRadius: moderateScale(6),
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#c4b5fd", fontSize: moderateScale(10), fontWeight: "700" },
  rowLabel: { flex: 1, fontSize: moderateScale(12.5) },
  activeDot: {
    width: moderateScale(6),
    height: moderateScale(6),
    borderRadius: moderateScale(3),
  },
  empty: { fontSize: moderateScale(12), paddingHorizontal: moderateScale(8), paddingVertical: moderateScale(6) },
});
