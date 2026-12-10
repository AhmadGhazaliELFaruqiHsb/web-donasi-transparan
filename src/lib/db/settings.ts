import fs from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

export interface OrgSettings {
  orgName: string;
  orgSubtitle: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  treasurerSignerName: string;
  treasurerSignerTitle: string;
  auditorSignerName: string;
  auditorSignerTitle: string;
  contactEmail: string;
  contactAddress: string;
}

const SETTINGS_FILE = path.join(process.cwd(), "storage", "org-settings.json");
const NETLIFY_SETTINGS_STORE = "peduli-kampus-settings";

let cachedSettings: { value: OrgSettings; expiresAt: number } | null = null;

function useNetlifyBlobs(): boolean {
  return Boolean(process.env.NETLIFY || process.env.NETLIFY_BLOBS_CONTEXT);
}

export function getDefaultOrgSettings(): OrgSettings {
  return {
    orgName:
      process.env.NEXT_PUBLIC_ORG_NAME ||
      "Peduli Kampus — BEM & Aliansi Mahasiswa",
    orgSubtitle: "Donasi Transparan Mahasiswa & Masyarakat",
    bankName:
      process.env.NEXT_PUBLIC_BANK_NAME || "Bank Syariah Indonesia (BSI)",
    bankAccount: process.env.NEXT_PUBLIC_BANK_ACCOUNT || "7234-5678-90",
    bankHolder:
      process.env.NEXT_PUBLIC_BANK_HOLDER ||
      "BEM Peduli Kampus (Rekening Resmi)",
    treasurerSignerName: "Rina Oktaviani",
    treasurerSignerTitle: "Bendahara BEM (Maker)",
    auditorSignerName: "Dimas Pratama",
    auditorSignerTitle: "Auditor / Ketua DPM (Checker)",
    contactEmail: "transparansi@kampus.ac.id",
    contactAddress: "Gedung Pusat Kegiatan Mahasiswa (PKM) Lt. 2, Kampus Utama",
  };
}

async function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((resolve) => {
        timer = setTimeout(() => resolve(fallback), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function getOrgSettings(): Promise<OrgSettings> {
  if (cachedSettings && cachedSettings.expiresAt > Date.now()) {
    return cachedSettings.value;
  }

  const defaults = getDefaultOrgSettings();
  if (useNetlifyBlobs()) {
    try {
      const store = getStore(NETLIFY_SETTINGS_STORE);
      const parsed = await withTimeout(
        store.get("org-profile", { type: "json" }) as Promise<Partial<OrgSettings> | null>,
        2500,
        null
      );
      const result = parsed ? { ...defaults, ...parsed } : defaults;
      cachedSettings = { value: result, expiresAt: Date.now() + 30_000 };
      return result;
    } catch {
      return defaults;
    }
  }

  try {
    const raw = await fs.readFile(SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<OrgSettings>;
    const result = { ...defaults, ...parsed };
    cachedSettings = { value: result, expiresAt: Date.now() + 30_000 };
    return result;
  } catch {
    return defaults;
  }
}

export async function saveOrgSettings(
  next: OrgSettings
): Promise<OrgSettings> {
  cachedSettings = { value: next, expiresAt: Date.now() + 30_000 };

  if (useNetlifyBlobs()) {
    const store = getStore(NETLIFY_SETTINGS_STORE);
    await store.setJSON("org-profile", next);
    return next;
  }

  await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
  const tempPath = `${SETTINGS_FILE}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tempPath, SETTINGS_FILE);
  return next;
}
