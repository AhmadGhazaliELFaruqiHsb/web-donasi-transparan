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

export async function getOrgSettings(): Promise<OrgSettings> {
  const defaults = getDefaultOrgSettings();
  if (useNetlifyBlobs()) {
    try {
      const store = getStore({
        name: NETLIFY_SETTINGS_STORE,
        consistency: "strong",
      });
      const parsed = (await store.get("org-profile", {
        type: "json",
      })) as Partial<OrgSettings> | null;
      if (parsed) {
        return { ...defaults, ...parsed };
      }
    } catch {
      return defaults;
    }
    return defaults;
  }

  try {
    const raw = await fs.readFile(SETTINGS_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<OrgSettings>;
    return {
      ...defaults,
      ...parsed,
    };
  } catch {
    return defaults;
  }
}

export async function saveOrgSettings(
  next: OrgSettings
): Promise<OrgSettings> {
  if (useNetlifyBlobs()) {
    const store = getStore({
      name: NETLIFY_SETTINGS_STORE,
      consistency: "strong",
    });
    await store.setJSON("org-profile", next);
    return next;
  }

  await fs.mkdir(path.dirname(SETTINGS_FILE), { recursive: true });
  const tempPath = `${SETTINGS_FILE}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(next, null, 2), "utf8");
  await fs.rename(tempPath, SETTINGS_FILE);
  return next;
}
