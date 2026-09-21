import { createAudioPlayer } from "expo-audio";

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
export function playMessageSentSound(enabled: boolean) {
  if (enabled) playSound("sent");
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
