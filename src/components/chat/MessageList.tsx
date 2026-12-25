import { useCallback, useEffect, useRef, useState } from "react";
import Animated from "react-native-reanimated";
import { enterFade, enterUp, exitFade, useIsNew } from "../../lib/motion";
import { FlatList, Pressable, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import { moderateScale } from "react-native-size-matters";
import { useColors } from "../../constants/colors";
import type { ChatMessage } from "../../types/chat";
import AIStatusIndicator, { type AIStage } from "./AIStatusIndicator";
import AssistantMessage from "./AssistantMessage";
import UserMessageBubble from "./UserMessageBubble";

// ✅ How far from the bottom (px) counts as "still at the bottom" —
// used only to decide whether to show the floating scroll-to-bottom
// button, not to auto-scroll (see handleContentSizeChange below).
const NEAR_BOTTOM_THRESHOLD = 120;

export default function MessageList({
  messages,
  onEditMessage,
  onResend,
  busy,
  bottomPadding = 0,
  pendingStage,
  pendingDetail,
  onOpenArtifact,
  onAnswer,
  sessionId,
}: {
  messages: ChatMessage[];
  /** the open chat (sent with a report) */
  sessionId?: string | null;
  /** answers to Quark's questions go in as the next message */
  onAnswer?: (text: string) => void;
  onEditMessage?: (id: string) => void;
  /** regenerate a reply / try again after an error */
  onResend?: (assistantId: string) => void;
  busy?: boolean;
  onOpenArtifact?: (code: string, language: string) => void;
  bottomPadding?: number;
  // 🔧 لو فيها قيمة، المحرك لسه شغال (بيفكر/بيدوّر/بيكتب..). لو null،
  // آخر رد خلص واستقر على شكل التنويه الثابت.
  pendingStage?: AIStage | null;
  pendingDetail?: string;
}) {
  const colors = useColors();
  const isNew = useIsNew();
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const contentHeightRef = useRef(0);
  const scrollOffsetRef = useRef(0);
  const listHeightRef = useRef(0);
  // ✅ The ONLY automatic scroll-to-bottom is once, when a session is
  // first opened (landing on its last message, not the first). After
  // that this stays true and nothing scrolls automatically again —
  // not on new messages, not while the AI is streaming — only the
  // floating button (user-pressed) moves the list.
  const hasDoneInitialScrollRef = useRef(false);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);

  const handleContentSizeChange = useCallback((_w: number, h: number) => {
    contentHeightRef.current = h;
    if (!hasDoneInitialScrollRef.current) {
      hasDoneInitialScrollRef.current = true;
      listRef.current?.scrollToEnd({ animated: false });
    }
  }, []);

  // Reset for a genuinely different session (messages array identity
  // changes from empty to populated, or back to empty on New Chat).
  useEffect(() => {
    hasDoneInitialScrollRef.current = false;
    setShowScrollToBottom(false);
  }, [messages.length === 0]);

  const handleScroll = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number }; layoutMeasurement: { height: number } } }) => {
      scrollOffsetRef.current = e.nativeEvent.contentOffset.y;
      listHeightRef.current = e.nativeEvent.layoutMeasurement.height;
      const distanceFromBottom =
        contentHeightRef.current - (scrollOffsetRef.current + listHeightRef.current);
      setShowScrollToBottom(distanceFromBottom > NEAR_BOTTOM_THRESHOLD);
    },
    []
  );

  const scrollToBottom = useCallback(() => {
    listRef.current?.scrollToEnd({ animated: true });
  }, []);

  // 🔧 المؤشر ده عنصر واحد بس، بيتلصق آخر حاجة في المحادثة -- مش
  // متكرر تحت كل رسالة زي الأول.
  const showIndicator = messages.length > 0 || !!pendingStage;

  return (
    <>
      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={({ item, index }) => (
          <Animated.View entering={isNew(item.createdAt) ? enterUp() : undefined}>
          {item.role === "user" ? (
            <UserMessageBubble
              text={item.text}
              images={item.images}
              files={item.files}
              createdAt={item.createdAt}
              onEdit={() => onEditMessage?.(item.id)}
            />
          ) : (
            <AssistantMessage
              text={item.text}
              streaming={item.streaming}
              messageId={item.id}
              images={item.images}
              videos={item.videos}
              files={item.files}
              kind={item.kind}
              actions={item.actions}
              steps={item.steps}
              clarify={item.clarify}
              forge={item.forge}
              iris={item.iris}
              onAnswer={onAnswer}
              sessionId={sessionId}
              answered={messages.slice(index + 1).some((m) => m.role === "user")}
              onOpenArtifact={onOpenArtifact}
              // regenerate on the latest reply only, like other AI apps
              onRegenerate={!busy && index === messages.length - 1 && onResend ? () => onResend(item.id) : undefined}
              onRetry={!busy && onResend ? () => onResend(item.id) : undefined}
            />
          )}
          </Animated.View>
        )}
        ListFooterComponent={
          showIndicator ? <AIStatusIndicator pending={pendingStage} detail={pendingDetail} /> : null
        }
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={handleContentSizeChange}
        onScroll={handleScroll}
        scrollEventThrottle={100}
      />

      {showScrollToBottom && (
        <Animated.View entering={enterFade()} exiting={exitFade} style={styles.scrollToBottomWrap} pointerEvents="box-none">
        <Pressable
          onPress={scrollToBottom}
          style={[
            styles.scrollToBottomBtn,
            { backgroundColor: colors.surfaceElevated, bottom: bottomPadding + moderateScale(16) },
          ]}
        >
          <Feather name="chevron-down" size={moderateScale(20)} color={colors.textPrimary} />
        </Pressable>
        </Animated.View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  // a readable column on tablets and in landscape, full width on phones
  content: {
    paddingHorizontal: moderateScale(10),
    paddingTop: moderateScale(14),
    width: "100%",
    maxWidth: 780,
    alignSelf: "center",
  },
  scrollToBottomWrap: { position: "absolute", left: 0, right: 0, bottom: 0, top: 0 },
  scrollToBottomBtn: {
    position: "absolute",
    alignSelf: "center",
    width: moderateScale(36),
    height: moderateScale(36),
    borderRadius: moderateScale(18),
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
});
