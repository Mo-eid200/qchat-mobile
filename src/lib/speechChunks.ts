// Splits a reply into short pieces for read-aloud, so the first piece can be
// voiced and played while the rest are still being made.

const FIRST_MAX = 160; // short opening: playback starts quickly
const CHUNK_MAX = 400; // later pieces: fewer requests, natural pauses

/** Markdown and links read aloud as noise, so they become plain speech text. */
export function toSpeechText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ") // code blocks are not read aloud
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1") // links → their text
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*\|?[-:\s|]+\|[-:\s|]*$/gm, " ") // table rules
    .replace(/\|/g, " ")
    .replace(/(\*\*|__|\*|_|~~)(?=\S)([\s\S]*?\S)\1/g, "$2")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Cut at sentence ends (any script), else at a pause, else at a space. */
export function splitForSpeech(text: string): string[] {
  const sentences = text.match(/[^.!?؟。！？\n]+[.!?؟。！？]*[\s\n]*|[\n]+/g) ?? [text];
  const chunks: string[] = [];
  let current = "";
  const limit = () => (chunks.length === 0 ? FIRST_MAX : CHUNK_MAX);

  const push = (piece: string) => {
    const t = piece.trim();
    if (t) chunks.push(t);
  };

  for (const s of sentences) {
    if ((current + s).length <= limit()) {
      current += s;
      continue;
    }
    if (current.trim()) {
      push(current);
      current = "";
    }
    let rest = s;
    while (rest.length > limit()) {
      const max = limit();
      const window = rest.slice(0, max);
      let cut = Math.max(window.lastIndexOf(", "), window.lastIndexOf("، "), window.lastIndexOf("; "));
      if (cut < max / 3) cut = window.lastIndexOf(" ");
      if (cut < max / 3) cut = max;
      push(rest.slice(0, cut + 1));
      rest = rest.slice(cut + 1);
    }
    current = rest;
  }
  push(current);
  return chunks;
}
