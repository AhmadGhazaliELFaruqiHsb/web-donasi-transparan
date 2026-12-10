export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateTimeId(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function formatShortDateId(isoOrDate: string | Date): string {
  const date = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(date);
}

export function channelLabel(channel: string): string {
  switch (channel) {
    case "GATEWAY":
      return "Payment Gateway (Otomatis)";
    case "MANUAL_TRANSFER":
      return "Transfer Bank / QRIS Statis";
    case "OFFLINE_CASH":
      return "Donasi Offline / Tunai";
    default:
      return channel;
  }
}

export function statusLabel(status: string): string {
  switch (status) {
    case "PENDING_PAYMENT":
      return "Menunggu Pembayaran";
    case "PENDING_VERIFICATION":
      return "Menunggu Cek Bendahara";
    case "VERIFIED_STAGE_1":
      return "Menunggu Persetujuan Auditor";
    case "PENDING_APPROVAL":
      return "Menunggu Persetujuan Auditor";
    case "APPROVED":
      return "Terverifikasi & Masuk Buku Kas";
    case "REJECTED":
      return "Ditolak";
    default:
      return status;
  }
}

/**
 * Neutralizes CSV formula injection (=, +, -, @, tab, CR) before exporting to Excel/CSV.
 */
export function escapeCsvCell(value: unknown): string {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 64);
}
