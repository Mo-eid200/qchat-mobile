// OpenQCore symbols v1.2.1. This file comes from the openqcore-symbols library: change it there, then run its sync.
/** Which of Quark's states to draw for what the server says is happening. */
import type { StateName } from "./ink-draw";

const TOOL: Record<string, StateName> = {
  web_search: "searching", get_latest_news: "news", wikipedia_search: "reading", stackoverflow_search: "searching",
  arxiv_search: "researching", github_search: "searching", youtube_search: "filming", get_weather: "weather",
  wolfram_compute: "calculating", calculator: "calculating", generate_image: "drawing", edit_image: "retouching",
  generate_video: "filming", generate_document: "composing", execute_code: "coding", scan_document: "scanning",
  verify_identity: "verifying", read_url: "browsing", shield_scan: "guarding", currency_convert: "exchanging",
  world_time: "timing", ask_user: "understanding",
  github_my_repos: "filing", github_read: "coding", github_search_code: "searching", github_list_issues: "planning",
  github_create_issue: "composing", github_comment: "messaging", github_create_pull_request: "composing",
  drive_search: "filing", drive_read: "reading", notion_search: "searching", notion_read_page: "reading",
  notion_add_to_page: "composing", slack_channels: "messaging", slack_read_channel: "messaging", slack_post_message: "messaging",
  // the work around the tools
  understand: "understanding", memory: "remembering", files: "filing", expertise: "consulting", think: "thinking",
  review: "reviewing", review_one: "reviewing",
};
const KIND: Record<string, StateName> = {
  search: "searching", generate: "drawing", document: "composing", code: "coding", data: "analyzing", memory: "remembering",
  files: "filing", understand: "understanding", expertise: "consulting", think: "thinking", review: "reviewing", other: "connecting",
};
const STAGE: Record<string, StateName> = {
  thinking: "thinking", analyzing: "analyzing", searching: "searching", generating: "drawing", writing: "writing",
};
const has = (o: Record<string, StateName>, k?: string | null): StateName | undefined =>
  k && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;

export function quarkState({ tool, kind, stage }: { tool?: string | null; kind?: string | null; stage?: string | null }): StateName {
  return has(TOOL, tool) ?? has(KIND, kind) ?? has(STAGE, stage) ?? "thinking";
}

/** Reads right to left: Arabic, Hebrew, Persian, Urdu and their kin. */
export const isRtlText = (s: string) => /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFC]/.test(s);
