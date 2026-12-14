"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CreditCard,
  UploadCloud,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  Landmark,
  AlertCircle,
  Sparkles,
  Copy,
  Check,
  ExternalLink,
} from "lucide-react";
import { formatRupiah } from "@/lib/utils/format";

const QUICK_AMOUNTS = [25_000, 50_000, 100_000, 250_000, 500_000];

interface DonationFormProps {
  campaignId: string;
  campaignTitle: string;
  campaignStatus?: string;
  bankInfo?: {
    bankName: string;
    bankAccount: string;
    bankHolder: string;
  };
}

interface CreatedDonationResult {
  referenceCode: string;
  gatewayOrderId: string | null;
  donorDisplayName: string;
  amount: number;
  channel: string;
  paymentMethod: string;
  status: string;
  sandboxMode: boolean;
  gatewayMode?: "midtrans_snap" | "local_simulator";
  snapRedirectUrl?: string | null;
  qrisQrDataUrl?: string | null;
}

export function DonationForm({
  campaignId,
  campaignTitle,
  campaignStatus = "ACTIVE",
  bankInfo,
}: DonationFormProps) {
  const router = useRouter();
  const [channel, setChannel] = useState<"GATEWAY" | "MANUAL_TRANSFER">(
    "GATEWAY"
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("QRIS");
  const [amount, setAmount] = useState<number>(100_000);
  const [donorName, setDonorName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [donorContact, setDonorContact] = useState("");
  const [message, setMessage] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(""); // invisible honeypot anti-bot
  const [proofFile, setProofFile] = useState<File | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedDonationResult | null>(null);
  const [settledInfo, setSettledInfo] = useState<{
    ledgerSeqId: number;
    entryHash: string;
  } | null>(null);

  function switchChannel(next: "GATEWAY" | "MANUAL_TRANSFER") {
    setChannel(next);
    setError(null);
    setPaymentMethod(next === "GATEWAY" ? "QRIS" : "TRANSFER_MANUAL");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      let res: Response;
      if (channel === "MANUAL_TRANSFER") {
        if (!proofFile) {
          throw new Error(
            "Silakan unggah bukti transfer terlebih dahulu (JPG, PNG, WebP, atau PDF maks. 5 MB)."
          );
        }
        const form = new FormData();
        form.append("campaignId", campaignId);
        form.append("donorName", donorName);
        form.append("isAnonymous", String(isAnonymous));
        form.append("donorContact", donorContact);
        form.append("message", message);
        form.append("amount", String(amount));
        form.append("channel", "MANUAL_TRANSFER");
        form.append("paymentMethod", paymentMethod);
        form.append("websiteUrl", websiteUrl);
        form.append("proof", proofFile);

        res = await fetch("/api/public/donations", {
          method: "POST",
          body: form,
        });
      } else {
        res = await fetch("/api/public/donations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            campaignId,
            donorName,
            isAnonymous,
            donorContact,
            message,
            amount,
            channel: "GATEWAY",
            paymentMethod,
            websiteUrl,
          }),
        });
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memproses donasi.");
      }

      setResult(data.donation);
      try {
        localStorage.setItem(
          "peduli_kampus_last_donation",
          JSON.stringify({
            referenceCode: data.donation.referenceCode,
            campaignTitle,
            amount: data.donation.amount,
            createdAt: new Date().toISOString(),
          })
        );
      } catch {
        // Abaian jika storage tidak tersedia
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSimulateSettlement() {
    if (!result?.gatewayOrderId) return;
    setSimulating(true);
    setError(null);
    try {
      const res = await fetch("/api/webhooks/midtrans/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: result.gatewayOrderId }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Simulasi webhook gagal.");
      }
      setSettledInfo({
        ledgerSeqId: data.ledgerSeqId,
        entryHash: data.entryHash,
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal simulasi.");
    } finally {
      setSimulating(false);
    }
  }

  if (result) {
    return (
      <div className="rounded-2xl border border-blue-200 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {settledInfo
                ? "Pembayaran Terkonfirmasi & Tercatat!"
                : result.channel === "GATEWAY"
                  ? "Pesanan Pembayaran Siap Diselesaikan"
                  : "Bukti Transfer Diterima — Menunggu Verifikasi"}
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Simpan kode referensi berikut untuk melacak status donasi Anda
              kapan saja di halaman <strong>Cek Donasi</strong>.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 rounded-xl bg-[#F7F8FA] p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-slate-500">Kode Referensi</span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-bold text-blue-700">
                {result.referenceCode}
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(result.referenceCode);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  } catch {
                    // noop
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                {copied ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-600" />
                    Tersalin
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    Salin
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Program</span>
            <span className="text-right font-medium text-slate-800">
              {campaignTitle}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Nama Tampilan Publik</span>
            <span className="font-medium text-slate-800">
              {result.donorDisplayName}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Nominal</span>
            <span className="tabular-nums font-bold text-slate-900">
              {formatRupiah(result.amount)}
            </span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Metode</span>
            <span className="font-medium text-slate-800">
              {result.paymentMethod}
            </span>
          </div>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {result.qrisQrDataUrl && !settledInfo && (
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/60 p-4 text-center">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-900">
              Kode QRIS Pembayaran ({formatRupiah(result.amount)})
            </p>
            <img
              src={result.qrisQrDataUrl}
              alt="QR Code QRIS Pembayaran"
              className="mx-auto mt-3 h-48 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-xs"
            />
            <p className="mt-2 text-[11px] leading-relaxed text-slate-600">
              {result.snapRedirectUrl
                ? "Pindai QR di atas atau klik tombol di bawah untuk menyelesaikan pembayaran. Dana akan otomatis tercatat di Laporan Dana."
                : "Pratinjau QRIS Mode Uji Coba. Saat sistem pembayaran aktif, pemindaian QRIS otomatis terkonfirmasi dan langsung masuk ke Laporan Dana."}
            </p>
          </div>
        )}

        {result.channel === "GATEWAY" && !settledInfo && result.snapRedirectUrl && (
          <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
              Pembayaran Aman Midtrans
            </p>
            <p className="mt-1 text-xs leading-relaxed text-blue-900">
              Klik tombol di bawah untuk menyelesaikan pembayaran melalui
              halaman resmi Midtrans. Donasi otomatis tercatat begitu lunas.
            </p>
            <a
              href={result.snapRedirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-700"
            >
              Lanjut ke Halaman Pembayaran
            </a>
          </div>
        )}

        {result.channel === "GATEWAY" &&
          !settledInfo &&
          !result.snapRedirectUrl &&
          result.sandboxMode && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
              Mode Uji Coba Pembayaran Otomatis
            </p>
            <p className="mt-1 text-xs leading-relaxed text-amber-900">
              Klik tombol di bawah untuk mencoba simulasi pembayaran berhasil
              agar donasi langsung tercatat otomatis di Laporan Dana Terbuka.
            </p>
            <button
              type="button"
              disabled={simulating}
              onClick={handleSimulateSettlement}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {simulating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Simulasikan Pembayaran Berhasil
            </button>
          </div>
        )}

        {settledInfo && (
          <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <p className="font-bold">
              Tercatat di Laporan Keuangan Terbuka (Catatan #{settledInfo.ledgerSeqId})
            </p>
            <p className="mt-1.5 text-[11px] text-emerald-800">
              Tanda terima digital Anda sudah tersimpan dan dapat dilihat siapa
              saja di halaman{" "}
              <a
                href="/transparansi"
                className="font-bold underline hover:text-emerald-950"
              >
                Laporan Dana
              </a>{" "}
              atau{" "}
              <a
                href={`/cek-donasi?code=${encodeURIComponent(result.referenceCode)}`}
                className="font-bold underline hover:text-emerald-950"
              >
                Cetak Kuitansi Ber-QR
              </a>
              .
            </p>
          </div>
        )}

        {result.channel === "MANUAL_TRANSFER" && (
          <div className="mt-5 rounded-xl border border-sky-200 bg-sky-50 p-4 text-xs leading-relaxed text-sky-900">
            Bukti transfer Anda berhasil dikirim. Pencatat Dana akan mencocokkan
            mutasi rekening lalu Pemeriksa menyetujuinya agar donasi Anda tampil
            di Laporan Dana Terbuka.
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <a
            href={`/cek-donasi?code=${encodeURIComponent(result.referenceCode)}`}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Buka Kuitansi
          </a>
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setSettledInfo(null);
              setProofFile(null);
            }}
            className="flex-1 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Buat Donasi Baru
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-900">Salurkan Donasi</h3>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Aman &amp; Terenkripsi
        </span>
      </div>

      {/* Invisible Anti-Bot Honeypot */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor="website_url_hp">Website</label>
        <input
          id="website_url_hp"
          name="websiteUrl"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={websiteUrl}
          onChange={(e) => setWebsiteUrl(e.target.value)}
        />
      </div>

      {/* Pilihan Jalur Donasi */}
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => switchChannel("GATEWAY")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            channel === "GATEWAY"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Otomatis (QRIS/VA)
        </button>
        <button
          type="button"
          onClick={() => switchChannel("MANUAL_TRANSFER")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
            channel === "MANUAL_TRANSFER"
              ? "bg-white text-blue-700 shadow-xs"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <UploadCloud className="h-3.5 w-3.5" />
          Transfer Manual
        </button>
      </div>

      {/* Nominal Cepat */}
      <div className="mt-5">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          Nominal Donasi (IDR)
        </label>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {QUICK_AMOUNTS.map((val) => (
            <button
              key={val}
              type="button"
              onClick={() => setAmount(val)}
              className={`tabular-nums rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                amount === val
                  ? "border-blue-600 bg-blue-50 text-blue-700"
                  : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
              }`}
            >
              {formatRupiah(val)}
            </button>
          ))}
        </div>
        <input
          type="number"
          min={10_000}
          step={1000}
          required
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="tabular-nums mt-2.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          placeholder="Minimal Rp 10.000"
        />
      </div>

      {/* Metode Pembayaran */}
      <div className="mt-4">
        <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
          Metode Pembayaran
        </label>
        {channel === "GATEWAY" ? (
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
          >
            <option value="QRIS">QRIS Dinamis (Otomatis Terverifikasi)</option>
            <option value="VA_BSI">Virtual Account Bank Syariah Indonesia</option>
            <option value="VA_BCA">Virtual Account BCA</option>
            <option value="EWALLET">GoPay / ShopeePay / Dana (e-Wallet)</option>
          </select>
        ) : (
          <div className="mt-1.5 space-y-3">
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="TRANSFER_MANUAL">
                Transfer Rekening Resmi Organisasi
              </option>
              <option value="QRIS_STATIS">QRIS Statis Organisasi Kampus</option>
            </select>

            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-blue-900">
                <Landmark className="h-4 w-4" />
                Rekening Resmi Organisasi
              </div>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                {bankInfo?.bankName || process.env.NEXT_PUBLIC_BANK_NAME || "BSI"}{" "}
                —{" "}
                {bankInfo?.bankAccount ||
                  process.env.NEXT_PUBLIC_BANK_ACCOUNT ||
                  "7234-5678-90"}
              </p>
              <p className="text-slate-600">
                a.n.{" "}
                {bankInfo?.bankHolder ||
                  process.env.NEXT_PUBLIC_BANK_HOLDER ||
                  "BEM Peduli Kampus (Rekening Resmi)"}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Unggah Bukti Transfer (JPG/PNG/WebP/PDF, maks. 5 MB) *
              </label>
              <input
                type="file"
                required
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) => setProofFile(e.target.files?.[0] ?? null)}
                className="mt-1.5 block w-full rounded-xl border border-slate-300 bg-white p-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
              />
            </div>
          </div>
        )}
      </div>

      {/* Identitas Donatur & Privasi */}
      <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={isAnonymous}
            onChange={(e) => setIsAnonymous(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
          Sembunyikan nama saya di publik (tampil sebagai{" "}
          <strong>Anonim</strong>)
        </label>

        {!isAnonymous && (
          <div>
            <label className="block text-xs font-medium text-slate-600">
              Nama Donatur / Komunitas / Angkatan *
            </label>
            <input
              type="text"
              required={!isAnonymous}
              maxLength={80}
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Contoh: Mahasiswa Teknik 2024 atau Budi Santoso"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-slate-600">
            Email / WhatsApp (Opsional — dirahasiakan, tidak dipublikasikan)
          </label>
          <input
            type="text"
            maxLength={120}
            value={donorContact}
            onChange={(e) => setDonorContact(e.target.value)}
            placeholder="nama@email.com atau 0812xxxx"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600">
            Doa atau Pesan Dukungan (Opsional)
          </label>
          <textarea
            rows={2}
            maxLength={240}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Semoga bermanfaat dan berkah..."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {campaignStatus !== "ACTIVE" ? (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center text-xs font-semibold text-amber-900">
          Program ini saat ini berstatus <strong>{campaignStatus}</strong> dan
          tidak menerima donasi baru. Anda tetap dapat mengaudit seluruh
          mutasinya di Buku Kas Publik.
        </div>
      ) : (
        <button
          type="submit"
          disabled={submitting}
          className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {channel === "GATEWAY"
            ? `Lanjut Bayar ${formatRupiah(amount)}`
            : `Kirim Bukti Transfer ${formatRupiah(amount)}`}
        </button>
      )}

      <p className="mt-3 text-center text-[11px] text-slate-500">
        Website tidak pernah menyimpan data kartu atau PIN Anda. Pembayaran
        diproses aman melalui mitra pembayaran resmi.
      </p>
    </form>
  );
}
