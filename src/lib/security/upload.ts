import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const UPLOAD_DIR = path.join(process.cwd(), "storage", "uploads");
const NETLIFY_UPLOADS_STORE = "peduli-kampus-uploads";

interface DetectedType {
  ext: ".jpg" | ".png" | ".webp" | ".pdf";
  mime: string;
}

export function isNetlifyBlobsEnabled(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

export function isCloudStorageEnabled(): boolean {
  return Boolean(
    isNetlifyBlobsEnabled() ||
      (process.env.SUPABASE_URL &&
        process.env.SUPABASE_SERVICE_ROLE_KEY &&
        process.env.SUPABASE_STORAGE_BUCKET)
  );
}

function isSupabaseStorageEnabled(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_STORAGE_BUCKET
  );
}

function detectFileSignature(buf: Buffer): DetectedType | null {
  if (buf.length < 12) return null;

  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { ext: ".png", mime: "image/png" };
  }
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", mime: "image/webp" };
  }
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-") {
    return { ext: ".pdf", mime: "application/pdf" };
  }

  return null;
}

/**
 * Menyimpan file buffer secara persisten (Netlify Blobs -> Supabase Storage -> Local Disk).
 */
export async function writeStoredBuffer(
  filename: string,
  buffer: Buffer,
  mime: string
): Promise<"netlify_blobs" | "cloud_supabase" | "local_disk"> {
  if (isNetlifyBlobsEnabled()) {
    const store = getStore({
      name: NETLIFY_UPLOADS_STORE,
      consistency: "strong",
    });
    const ab = buffer.buffer.slice(
      buffer.byteOffset,
      buffer.byteOffset + buffer.byteLength
    ) as ArrayBuffer;
    await store.set(filename, ab, { metadata: { contentType: mime } });
    return "netlify_blobs";
  }

  if (isSupabaseStorageEnabled()) {
    const baseUrl = process.env.SUPABASE_URL!.replace(/\/$/, "");
    const bucket = encodeURIComponent(process.env.SUPABASE_STORAGE_BUCKET!);
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const uploadRes = await fetch(
      `${baseUrl}/storage/v1/object/${bucket}/${filename}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
          "Content-Type": mime,
          "x-upsert": "true",
        },
        body: new Uint8Array(buffer),
      }
    );
    if (!uploadRes.ok) {
      throw new Error(
        `Gagal mengunggah dokumen ke Cloud Storage (${uploadRes.status}).`
      );
    }
    return "cloud_supabase";
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, filename), buffer);
  return "local_disk";
}

export async function saveValidatedUpload(
  file: File,
  options?: { privateDoc?: boolean }
): Promise<{
  filename: string;
  url: string;
  mime: string;
  size: number;
  storage: "netlify_blobs" | "cloud_supabase" | "local_disk";
}> {
  if (file.size === 0) {
    throw new Error("File dokumen tidak boleh kosong.");
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Ukuran file melebihi batas maksimal 5 MB.");
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const detected = detectFileSignature(buffer);
  if (!detected) {
    throw new Error(
      "Format file ditolak demi keamanan. Hanya gambar JPG, PNG, WebP, atau dokumen PDF asli yang diizinkan."
    );
  }

  const prefix = options?.privateDoc ? "priv_" : "";
  const filename = `${prefix}${crypto.randomUUID()}${detected.ext}`;
  const storage = await writeStoredBuffer(filename, buffer, detected.mime);

  return {
    filename,
    url: `/api/files/${filename}`,
    mime: detected.mime,
    size: buffer.length,
    storage,
  };
}

export async function readStoredUpload(filename: string): Promise<Buffer> {
  if (!isValidStoredFilename(filename)) {
    throw new Error("INVALID_FILENAME");
  }

  if (isNetlifyBlobsEnabled()) {
    const store = getStore({
      name: NETLIFY_UPLOADS_STORE,
      consistency: "strong",
    });
    const ab = await store.get(filename, { type: "arrayBuffer" });
    if (ab) {
      return Buffer.from(ab);
    }
  }

  if (isSupabaseStorageEnabled()) {
    const baseUrl = process.env.SUPABASE_URL!.replace(/\/$/, "");
    const bucket = encodeURIComponent(process.env.SUPABASE_STORAGE_BUCKET!);
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

    const res = await fetch(
      `${baseUrl}/storage/v1/object/authenticated/${bucket}/${filename}`,
      {
        headers: {
          Authorization: `Bearer ${serviceKey}`,
          apikey: serviceKey,
        },
      }
    );
    if (res.ok) {
      const ab = await res.arrayBuffer();
      return Buffer.from(ab);
    }
  }

  const fullPath = path.join(UPLOAD_DIR, filename);
  const resolvedUploadDir = path.resolve(UPLOAD_DIR);
  const resolvedTarget = path.resolve(fullPath);
  if (!resolvedTarget.startsWith(resolvedUploadDir)) {
    throw new Error("PATH_TRAVERSAL");
  }
  return fs.readFile(resolvedTarget);
}

export function isPrivateStoredFilename(filename: string): boolean {
  return filename.startsWith("priv_");
}

export function isValidStoredFilename(filename: string): boolean {
  return /^(priv_)?[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|pdf|svg)$/i.test(
    filename
  );
}

export function getContentTypeForExt(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  switch (ext) {
    case ".jpg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    case ".pdf":
      return "application/pdf";
    case ".svg":
      return "image/svg+xml";
    default:
      return "application/octet-stream";
  }
}
