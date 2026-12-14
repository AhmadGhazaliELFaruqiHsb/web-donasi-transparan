import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Lock,
  ReceiptText,
  Users,
} from "lucide-react";
import { getOrgSettings } from "@/lib/db/settings";

export const dynamic = "force-dynamic";

const COMMITMENTS = [
  {
    icon: Building2,
    title: "1. Rekening Resmi Lembaga, Bukan Rekening Pribadi",
    desc: "Setiap organisasi yang menggalang dana wajib memakai rekening bank resmi organisasi dan melampirkan dokumen pengesahan kepengurusan. Tujuannya agar dana bantuan tidak tercampur dengan uang pribadi pengurus.",
  },
  {
    icon: Users,
    title: "2. Pengawasan Bersama Dua Pengurus (Pencatat & Pemeriksa)",
    desc: "Pencatatan pengeluaran tidak boleh dilakukan satu orang sendirian. Setiap penyaluran yang diajukan Pencatat Dana (Bendahara/PJ Keuangan) harus diperiksa dan disetujui terlebih dahulu oleh Pemeriksa / Penyetuju (Ketua/Koordinator).",
  },
  {
    icon: ReceiptText,
    title: "3. Semua Pengeluaran Disertai Foto Nota Asli",
    desc: "Donatur dan masyarakat berhak tahu dana dipakai untuk apa. Setiap bantuan yang disalurkan wajib melampirkan foto struk belanja atau kuitansi penerima agar bisa dilihat siapa saja.",
  },
  {
    icon: Eye,
    title: "4. Laporan Terbuka & Riwayat Terkunci",
    desc: "Catatan donasi dan pengeluaran langsung tampil di halaman Laporan Dana dan bisa diunduh dalam bentuk LPJ PDF maupun Excel. Catatan yang sudah masuk tidak bisa dihapus atau diubah diam-diam.",
  },
  {
    icon: Lock,
    title: "5. Privasi & Kenyamanan Donatur Tetap Terjaga",
    desc: "Donatur bebas berdonasi menggunakan nama asli maupun secara anonim. Nomor WhatsApp atau email donatur tidak pernah ditampilkan di halaman publik.",
  },
  {
    icon: HeartHandshake,
    title: "6. Lahir dari Semangat Gotong Royong Kampus",
    desc: "Peduli Kampus hadir untuk membantu aksi sosial kemanusiaan mahasiswa agar berjalan cepat saat darurat, sekaligus tetap tertib, jujur, dan mudah dipertanggungjawabkan.",
  },
];

export default async function TentangPage() {
  const settings = await getOrgSettings();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          Tentang Peduli Kampus
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Menjaga Amanah Donasi dengan Keterbukaan Bersama
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          <strong>Peduli Kampus</strong> adalah wadah penggalangan dana sosial
          terbuka untuk organisasi mahasiswa dan masyarakat umum. Kami percaya
          kepercayaan lahir dari hal sederhana: catatan dana masuk yang jelas,
          nota pengeluaran yang bisa dilihat bersama, dan proses donasi yang
          mudah digunakan siapa saja.
        </p>
      </div>

      <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {COMMITMENTS.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="oc-card p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-sm font-bold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="oc-card p-6 sm:p-7">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
            Rekening Resmi Lembaga Pengelola
          </p>
          <h2 className="mt-1.5 text-lg font-extrabold text-slate-900">
            {settings.orgName}
          </h2>
          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Bank Resmi</dt>
              <dd className="font-bold text-slate-900">{settings.bankName}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Nomor Rekening</dt>
              <dd className="font-mono font-bold text-blue-700">
                {settings.bankAccount}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Atas Nama</dt>
              <dd className="font-semibold text-slate-900">
                {settings.bankHolder}
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
              <dt className="text-slate-500">Email Resmi</dt>
              <dd className="text-right font-medium text-slate-700">
                {settings.contactEmail}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Sekretariat</dt>
              <dd className="text-right font-medium text-slate-700">
                {settings.contactAddress}
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-blue-700 p-6 text-white sm:p-7">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Terbuka untuk Mahasiswa &amp; Publik
            </div>
            <h2 className="mt-4 text-xl font-extrabold leading-snug">
              Ingin ikut berdonasi atau memantau laporan keuangan saat ini?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-blue-100">
              Anda bisa langsung melihat program yang sedang aktif, atau
              memeriksa seluruh pemasukan dan nota pengeluaran yang tercatat di
              halaman Laporan Dana.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/#program"
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-blue-700 transition hover:bg-blue-50"
            >
              Lihat Program Donasi
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/transparansi"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              Buka Laporan Dana
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
