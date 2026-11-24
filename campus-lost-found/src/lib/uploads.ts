import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { MAX_PHOTO_BYTES } from "./constants";
import { badRequest } from "./errors";

export const UPLOAD_DIR = path.join(process.cwd(), "uploads");

const FILENAME_RE = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export type ImageKind = { ext: "jpg" | "png" | "webp"; mime: string };

/** 依檔案開頭的位元組判斷真實格式，不信任瀏覽器提供的檔名與 MIME */
export function sniffImage(buf: Uint8Array): ImageKind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  if (
    buf.length >= 12 &&
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) {
    return { ext: "webp", mime: "image/webp" };
  }
  return null;
}

/** 驗證並寫入磁碟，回傳儲存用的檔名 */
export async function saveImage(file: File): Promise<string> {
  if (file.size === 0) throw badRequest("照片檔案是空的");
  if (file.size > MAX_PHOTO_BYTES) throw badRequest("每張照片不可超過 5 MB");
  const buf = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(buf);
  if (!kind) throw badRequest("照片格式只接受 JPG、PNG 或 WebP");
  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  const filename = `${randomUUID()}.${kind.ext}`;
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buf);
  return filename;
}

export async function removeImages(filenames: string[]): Promise<void> {
  await Promise.all(
    filenames
      .filter((f) => FILENAME_RE.test(f))
      .map((f) => fs.unlink(path.join(UPLOAD_DIR, f)).catch(() => undefined)),
  );
}

export function isSafeFilename(name: string): boolean {
  return FILENAME_RE.test(name);
}

export function mimeFromFilename(name: string): string {
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}
