// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// Which emoji OpenQCore draws itself. Each has three strengths, and every strength is ordinary text:
// its own emoji where Unicode has one (🙂 😃 😄), otherwise the same emoji written two or three times.
const x3 = (c) => [c, c + c, c + c + c];
export const OWN = {
  joy: ["🙂", "😃", "😄"], laugh: ["😆", "😂", "🤣"], love: ["🥰", "😍", "😍😍"], wink: ["😉", "😉😉", "😜"], calm: x3("😌"), cool: x3("😎"), shy: ["😊", "☺️", "🫣"],
  surprise: ["😯", "😮", "😱"], think: x3("🤔"), confused: ["😕", "😕😕", "😵‍💫"], worry: ["😟", "😰", "😨"], sad: ["🙁", "😢", "😭"], angry: ["😠", "😡", "🤬"], sleepy: ["😪", "😴", "😴😴"],
  grateful: x3("🙏"), party: x3("🥳"), neutral: ["😐", "😐😐", "😑"], smirk: x3("😏"), kiss: ["😗", "😘", "😘😘"], yum: x3("😋"), starry: x3("🤩"), hug: x3("🤗"), angel: x3("😇"), eyeroll: x3("🙄"),
  sick: x3("🤒"), mask: x3("😷"), hush: x3("🤫"), plead: x3("🥺"), awkward: x3("😬"), doubt: x3("🤨"), salute: x3("🫡"), facepalm: x3("🤦"), shrug: x3("🤷"), relief: x3("😅"), huff: x3("😤"), flushed: x3("😳"), fingerheart: x3("🫰"),
  like: x3("👍"), dislike: x3("👎"), ok: x3("👌"), peace: x3("✌️"), hope: x3("🤞"), callme: x3("🤙"), pointright: x3("👉"), pointleft: x3("👈"), pointup: x3("☝️"), raise: x3("🙌"), dua: x3("🤲"), strong: x3("💪"), handshake: x3("🤝"), clap: x3("👏"), wave: x3("👋"),
  hundred: x3("💯"), heart: x3("❤️"), pinkheart: x3("🩷"), orangeheart: x3("🧡"), goldheart: x3("💛"), greenheart: x3("💚"), blueheart: x3("💙"), skyheart: x3("🩵"), purpleheart: x3("💜"), brownheart: x3("🤎"), blackheart: x3("🖤"), greyheart: x3("🩶"), whiteheart: x3("🤍"),
  broken: x3("💔"), twohearts: x3("💕"), sparkles: x3("✨"), popper: x3("🎉"), trophy: x3("🏆"), yes: x3("✅"), no: x3("❌"), fire: x3("🔥"), star: ["⭐", "⭐⭐", "🌟"], rocket: x3("🚀"), idea: x3("💡"), coffee: x3("☕"), target: x3("🎯"), gift: x3("🎁"), bolt: x3("⚡"), eyes: x3("👀"), bell: x3("🔔"),
};
/** other emoji that are one of these feelings at another strength */
export const ALSO = { "😀": ["joy", 0.5], "😁": ["joy", 0.85], "😲": ["surprise", 0.75], "😧": ["worry", 0.7], "😥": ["worry", 0.4], "☹️": ["sad", 0.3], "😚": ["kiss", 0.3], "😙": ["kiss", 0.2], "👆": ["pointup", 0.45] };
/** hands that take a skin tone: both hands, or only the hand beside a face */
export const HANDS = new Set(["like", "dislike", "ok", "peace", "hope", "callme", "pointright", "pointleft", "pointup", "raise", "dua", "strong", "clap", "wave"]);
export const ONE_HAND = new Set(["fingerheart", "facepalm", "grateful"]);
export const LEVEL = [0.14, 0.5, 1];
/** what people type on a keyboard */
export const TYPED = { ":)": "🙂", ":-)": "🙂", "=)": "🙂", ":D": "😃", ":-D": "😃", "=D": "😃", "xD": "😆", "XD": "😆", ":'D": "😂", ";)": "😉", ";-)": "😉", ":P": "😋", ":-P": "😋", ":p": "😋", ";P": "😜", ";p": "😜", ":*": "😘", ":-*": "😘", "<3": "❤️", "</3": "💔", ":(": "🙁", ":-(": "🙁", "=(": "🙁", ":'(": "😢", ":,(": "😢", ":O": "😮", ":o": "😮", ":-O": "😮", ":-o": "😮", ":/": "😕", ":-/": "😕", ":\\": "😕", ":|": "😐", ":-|": "😐", "-_-": "😑", ">:(": "😠", ">:-(": "😠", "B)": "😎", "B-)": "😎", "O:)": "😇", "O:-)": "😇", ":$": "😳", ":]": "😊", ":-]": "😊", "^^": "😊", "^_^": "😊", "<(\")": "🐧", "(y)": "👍", "(Y)": "👍", "(n)": "👎", "(N)": "👎", "\\o/": "🙌", "o/": "👋", "D:": "😨", "T_T": "😭", "o_O": "🤨", "O_o": "🤨", ">:)": "😈", ":3": "😺" };
