import { useEffect, useRef } from "react";
import { FlatList, StyleSheet } from "react-native";
import { moderateScale } from "react-native-size-matters";
import type { ChatMessage } from "../../types/chat";
import AIStatusIndicator, { type AIStage } from "./AIStatusIndicator";
import AssistantMessage from "./AssistantMessage";
import UserMessageBubble from "./UserMessageBubble";

export default function MessageList({
  messages,
  onEditMessage,
  bottomPadding = 0,
  pendingStage,
  pendingDetail,
}: {
  messages: ChatMessage[];
  onEditMessage?: (id: string) => void;
  bottomPadding?: number;
  // 🔧 لو فيها قيمة، المحرك لسه شغال (بيفكر/بيدوّر/بيكتب..). لو null،
  // آخر رد خلص واستقر على شكل التنويه الثابت.
  pendingStage?: AIStage | null;
  pendingDetail?: string;
}) {
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    if (messages.length > 0 || pendingStage) {
      requestAnimationFrame(() => listRef.current?.scrollToEnd({ animated: true }));
    }
  }, [messages.length, pendingStage]);

  // 🔧 المؤشر ده عنصر واحد بس، بيتلصق آخر حاجة في المحادثة -- مش
  // متكرر تحت كل رسالة زي الأول.
  const showIndicator = messages.length > 0 || !!pendingStage;

  return (
    <FlatList
      ref={listRef}
      data={messages}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) =>
        item.role === "user" ? (
          <UserMessageBubble
            text={item.text}
            createdAt={item.createdAt}
            onEdit={() => onEditMessage?.(item.id)}
          />
        ) : (
          <AssistantMessage text={item.text} streaming={item.streaming} messageId={item.id} />
        )
      }
      ListFooterComponent={
        showIndicator ? <AIStatusIndicator pending={pendingStage} detail={pendingDetail} /> : null
      }
      contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: moderateScale(10),
    paddingTop: moderateScale(14),
  },
});
