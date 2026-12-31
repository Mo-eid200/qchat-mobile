// Help center articles shown inside the app (no website needed).
// English and Arabic are written out; other languages use English.

export type HelpArticle = { id: string; q: string; a: string };

const en: HelpArticle[] = [
  { id: "what", q: "What is QChat?", a: "QChat is OpenQCore's AI assistant app. You chat with Quark, who can answer questions, write, analyse files and photos, search the web, make images and video, and work with apps you connect." },
  { id: "attach", q: "How do I send a photo or a file?", a: "Tap + next to the message box, then Camera, Photos or Files. You can add up to 10 at a time (25 MB each). You'll see them above the message box before sending, and can remove any of them." },
  { id: "voice", q: "How do voice conversations work?", a: "Tap the microphone, speak, then send. Quark answers in text and reads the reply aloud. Tap Stop to end the reply. Voice uses the same conversation as your typed messages." },
  { id: "stop", q: "Can I stop a reply?", a: "Yes. While Quark is replying, the send button becomes Stop. Tap it to end the reply at once." },
  { id: "limits", q: "Why did I see 'You've used today's free messages'?", a: "Accounts without a paid plan get a few messages a day; they reset daily. To keep chatting now, tap Upgrade plan. Paid plans include a monthly Q-Power balance, and you can add more with Q-Power add-ons." },
  { id: "qpower", q: "What is Q-Power?", a: "Q-Power is the balance your plan gives you each month. Each reply, image, video or document uses some of it. Settings shows your plan, how much you've used and when it renews." },
  { id: "plans", q: "How do I change or cancel my plan?", a: "Open Settings and tap Manage plan. Choose Personal or Workspace, monthly or yearly, and pick a plan. Moving to a cheaper plan takes effect at your next renewal." },
  { id: "memory", q: "How does memory work?", a: "Quark remembers useful things you tell it, so replies fit you better. Settings › Memory shows everything it remembers. You can forget one memory, forget all, or turn memory off." },
  { id: "apps", q: "How do I connect GitHub, Google Drive, Notion or Slack?", a: "Settings › Connected apps & tools › Connect. Sign in to the app, and you're back in QChat. When Quark wants to change something there (open an issue, post a message), it shows a card and waits for your Confirm." },
  { id: "workspace", q: "What is a Workspace?", a: "A shared space for a team: its own chats, projects and agents, and one plan and Q-Power balance for everyone. Switch between Personal and Workspace at the top of the side menu." },
  { id: "2fa", q: "How do I turn on two-step verification?", a: "Settings › tap your name › Two-step verification › Turn on. Add QChat to your authenticator app, enter the 6-digit code, and keep the backup codes somewhere safe." },
  { id: "delete", q: "How do I download or delete my data?", a: "Settings › Data & library lets you download everything or delete all chats. To delete your account, tap your name in Settings › Delete account." },
];

const ar: HelpArticle[] = [
  { id: "what", q: "QChat إيه؟", a: "QChat هو تطبيق المساعد الذكي من OpenQCore. بتكلم Quark، وهو بيجاوب على أسئلتك، ويكتب، ويحلل الملفات والصور، ويدوّر على النت، ويعمل صور وفيديو، ويشتغل مع التطبيقات اللي بتربطها." },
  { id: "attach", q: "أبعت صورة أو ملف إزاي؟", a: "دوس + جنب خانة الرسالة، واختار الكاميرا أو الصور أو الملفات. تقدر تضيف لحد 10 مرة واحدة (25 ميجا للملف). هتشوفهم فوق خانة الرسالة قبل الإرسال وتقدر تشيل أي واحد." },
  { id: "voice", q: "المحادثة بالصوت بتشتغل إزاي؟", a: "دوس المايك واتكلم وابعت. Quark بيرد كتابة وبيقرا الرد بصوت. دوس إيقاف عشان توقّف الرد. الصوت بيكمل في نفس المحادثة اللي بتكتب فيها." },
  { id: "stop", q: "أقدر أوقف الرد؟", a: "أيوه. وقت ما Quark بيرد، زرار الإرسال بيبقى إيقاف. دوس عليه والرد يقف على طول." },
  { id: "limits", q: "ليه ظهرلي «خلّصت رسايلك المجانية النهارده»؟", a: "الحساب من غير خطة مدفوعة ليه عدد رسايل محدود في اليوم وبيتجدد كل يوم. عشان تكمل دلوقتي دوس «رقّي خطتك». الخطط المدفوعة فيها رصيد Q-Power شهري، وتقدر تزوّده بإضافات Q-Power." },
  { id: "qpower", q: "يعني إيه Q-Power؟", a: "Q-Power هو الرصيد اللي خطتك بتديهولك كل شهر. كل رد أو صورة أو فيديو أو مستند بياخد جزء منه. الإعدادات بتوريك خطتك واستهلاكك وميعاد التجديد." },
  { id: "plans", q: "أغيّر أو ألغي خطتي إزاي؟", a: "افتح الإعدادات ودوس «إدارة الخطة». اختار شخصي أو Workspace، شهري أو سنوي، واختار الخطة. النزول لخطة أرخص بيتطبق مع التجديد الجاي." },
  { id: "memory", q: "الذاكرة بتشتغل إزاي؟", a: "Quark بيفتكر الحاجات المفيدة اللي بتقولها عشان ردوده تناسبك أكتر. الإعدادات › الذاكرة بتوريك كل اللي فاكره، وتقدر تمسح ذكرى، أو الكل، أو تقفل الذاكرة." },
  { id: "apps", q: "أربط GitHub أو Google Drive أو Notion أو Slack إزاي؟", a: "الإعدادات › التطبيقات والأدوات › اربط. سجّل دخول في التطبيق وهترجع لـ QChat على طول. لما Quark يحب يغيّر حاجة هناك (يفتح issue أو يبعت رسالة) بيوريك كارت ويستنى تأكيدك." },
  { id: "workspace", q: "يعني إيه Workspace؟", a: "مساحة مشتركة لفريق: ليها محادثاتها ومشاريعها والـ agents بتوعها، وخطة ورصيد Q-Power واحد للكل. بتبدّل بين شخصي وWorkspace من فوق القائمة الجانبية." },
  { id: "2fa", q: "أفعّل التحقق بخطوتين إزاي؟", a: "الإعدادات › دوس على اسمك › التحقق بخطوتين › فعّل. ضيف QChat لتطبيق المصادقة، اكتب الكود المكوّن من 6 أرقام، واحفظ أكواد الاحتياط في مكان آمن." },
  { id: "delete", q: "أنزّل أو أمسح بياناتي إزاي؟", a: "الإعدادات › البيانات والمكتبة بتخليك تنزّل كل بياناتك أو تمسح كل المحادثات. ولمسح الحساب، دوس على اسمك في الإعدادات › امسح الحساب." },
];

export function helpArticles(lang: string): HelpArticle[] {
  return lang === "ar" ? ar : en;
}
