import { createAudioPlayer } from "expo-audio";
import { sent as emojiSent, setEmojiPlayer } from "@/components/emoji";

// An emoji is heard as its message goes out, and at no other moment.
setEmojiPlayer((file) => {
  try {
    const player = createAudioPlayer(file);
    player.play();
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        // ignore -- already released
      }
    }, 5000);
  } catch (error) {
    console.error("[sounds] failed to play an emoji", error);
  }
});

// 🔧 require() ثابتة (مش ديناميكية) -- ده متطلب أساسي في React
// Native، الـ bundler لازم يعرف مسار الملف وقت البناء.
const SOUND_SOURCES = {
  sent: require("../../assets/sounds/message_sent.wav"),
  received: require("../../assets/sounds/message_received.wav"),
  notification: require("../../assets/sounds/notification.wav"),
  error: require("../../assets/sounds/error.wav"),
};

// 🔧 مشغّل جديد قصير العمر لكل نغمة -- الأصوات دي كلها قصيرة جدًا
// (أقل من ثانية)، فمفيش داعي نحتفظ بمشغّل دائم. بيتشال تلقائي بعد
// التشغيل.
function playSound(key: keyof typeof SOUND_SOURCES) {
  try {
    const player = createAudioPlayer(SOUND_SOURCES[key]);
    player.play();
    setTimeout(() => {
      try {
        player.remove();
      } catch {
        // ignore -- already released
      }
    }, 2000);
  } catch (error) {
    console.error(`[sounds] failed to play "${key}"`, error);
  }
}

// 🔧 كل دالة بتاخد enabled صريح من الـ caller (بدل ما تقرا state
// عامة بنفسها) -- عشان المكوّنات تجيب القيمة من useSound() وتقرر
// هي، مش الطبقة دي.
/** a message with an emoji in it goes out with that emoji's own sound */
export function playMessageSentSound(enabled: boolean, text = "") {
  if (enabled && !(text && emojiSent(text))) playSound("sent");
}

export function playMessageReceivedSound(enabled: boolean) {
  if (enabled) playSound("received");
}

export function playNotificationSound(enabled: boolean) {
  if (enabled) playSound("notification");
}

export function playErrorSound(enabled: boolean) {
  if (enabled) playSound("error");
}
