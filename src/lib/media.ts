import { Directory, File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { Platform } from "react-native";
import { API_BASE_URL } from "./api/authApi";

// =====================================================================
// Pictures and videos on messages, read the same way the website does:
// a link may come as text or as {url}, as a full address, an address on our
// API ("/media/…"), or the picture itself (data:image/png;base64,…).
// =====================================================================

/** One media address the app can show, or null. */
export function mediaUrl(item: unknown): string | null {
  const raw =
    typeof item === "string"
      ? item
      : item && typeof item === "object"
        ? ((item as any).url ??
          (item as any).src ??
          // a picture sent from the website is saved as a content part: {type:"image_url", image_url:{url}}
          (typeof (item as any).image_url === "object" ? (item as any).image_url?.url : (item as any).image_url) ??
          (item as any).output_url)
        : null;
  if (typeof raw !== "string") return null;
  const u = raw.trim();
  if (!u) return null;
  if (/^(https?:|data:|file:|blob:)/i.test(u)) return u;
  if (u.startsWith("//")) return `https:${u}`;
  if (u.startsWith("/")) return `${API_BASE_URL}${u}`;
  if (/^[\w.-]+\//.test(u)) return `${API_BASE_URL}/${u}`;
  return null;
}

/** All the usable addresses of a list, without repeats. */
export function mediaUrls(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const out: string[] = [];
  for (const x of list) {
    const u = mediaUrl(x);
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4" };

function extOf(url: string, mime?: string | null): string {
  if (mime && EXT[mime]) return EXT[mime];
  const m = url.split(/[?#]/)[0].match(/\.(png|jpe?g|webp|gif|heic|mp4|mov|webm)$/i);
  return m ? m[1].toLowerCase().replace("jpeg", "jpg") : "png";
}

function mimeOf(ext: string): string {
  return ext === "jpg" ? "image/jpeg" : ext === "mp4" || ext === "mov" || ext === "webm" ? `video/${ext === "mov" ? "quicktime" : ext}` : `image/${ext}`;
}

/** The picture as a file on the phone (for saving or sharing). */
export async function mediaToFile(url: string, baseName = "QChat"): Promise<{ uri: string; mime: string }> {
  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  if (url.startsWith("data:")) {
    const m = url.match(/^data:([^;,]+)?(;base64)?,(.*)$/s);
    if (!m) throw new Error("bad data url");
    const ext = extOf("", m[1]);
    const file = new File(Paths.cache, `${baseName}-${stamp}.${ext}`);
    if (file.exists) file.delete();
    file.create();
    file.write(m[2] ? m[3] : btoa(decodeURIComponent(m[3])), { encoding: "base64" });
    return { uri: file.uri, mime: mimeOf(ext) };
  }
  if (url.startsWith("file:")) return { uri: url, mime: mimeOf(extOf(url)) };
  const ext = extOf(url);
  const target = new File(Paths.cache, `${baseName}-${stamp}.${ext}`);
  if (target.exists) target.delete();
  const file = await File.downloadFileAsync(url, target);
  return { uri: file.uri, mime: mimeOf(ext) };
}

/**
 * Save or share a picture: the phone's own sheet opens with the file itself
 * (not a link), so "Save image" / "Save to Photos", the gallery, Files, Drive
 * and every messaging app are there — no photo-library permission needed.
 */
export async function saveOrShareMedia(url: string, title = "QChat"): Promise<boolean> {
  try {
    const { uri, mime } = await mediaToFile(url);
    if (!(await Sharing.isAvailableAsync())) return false;
    await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: title, UTI: mime.startsWith("image/") ? "public.image" : mime.startsWith("video/") ? "public.movie" : undefined });
    return true;
  } catch {
    return false;
  }
}

/**
 * Keep a picture or video on the phone. Android asks which folder and puts
 * the file there; on an iPhone the system sheet has "Save Video" / "Save to
 * Files". "closed" when the person changed their mind.
 */
export async function downloadMedia(url: string): Promise<"saved" | "closed" | "failed"> {
  if (Platform.OS !== "android") return (await saveOrShareMedia(url)) ? "closed" : "failed";
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return "closed";
  }
  try {
    const { uri, mime } = await mediaToFile(url);
    const source = new File(uri);
    folder.createFile(source.name, mime).write(await source.bytes());
    return "saved";
  } catch {
    // a folder that can't be written to: the share sheet still gets the file out
    return (await saveOrShareMedia(url)) ? "closed" : "failed";
  }
}
