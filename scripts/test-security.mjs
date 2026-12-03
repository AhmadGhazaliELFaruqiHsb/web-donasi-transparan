/**
 * Skrip uji keamanan & kesehatan aplikasi Peduli Kampus.
 * Jalankan saat server lokal berjalan: npm.cmd run test:security
 */
const BASE = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

function assert(cond, msg) {
  if (!cond) {
    console.error(`  [FAIL] ${msg}`);
    process.exitCode = 1;
    return;
  }
  console.log(`  [PASS] ${msg}`);
}

async function main() {
  console.log(`Menguji keamanan & endpoint pada ${BASE}...\n`);

  const healthRes = await fetch(`${BASE}/api/health`);
  const health = await healthRes.json();
  assert(healthRes.status === 200 && health.status === "healthy", `Health check OK (${health.ledger?.totalEntries} entri ledger valid)`);

  const homeRes = await fetch(`${BASE}/`);
  assert(homeRes.status === 200, "GET / -> 200 OK");
  assert(Boolean(homeRes.headers.get("content-security-policy")), "Header Content-Security-Policy aktif");
  assert(Boolean(homeRes.headers.get("strict-transport-security")), "Header Strict-Transport-Security aktif");
  assert(homeRes.headers.get("x-frame-options") === "DENY", "Header X-Frame-Options: DENY aktif");
  assert(homeRes.headers.get("x-content-type-options") === "nosniff", "Header X-Content-Type-Options: nosniff aktif");

  for (const route of ["/transparansi", "/transparansi/lpj", "/cek-donasi", "/daftar-ukm", "/tentang", "/admin/login"]) {
    const r = await fetch(`${BASE}${route}`);
    assert(r.status === 200, `GET ${route} -> 200 OK`);
  }

  const privDoc = await fetch(`${BASE}/api/files/priv_22222222-2222-4222-8222-222222222201.svg`);
  assert(privDoc.status === 403, "Dokumen privat SK/KTM tanpa login Super Admin ditolak (403 Forbidden)");

  const fakeWebhook = await fetch(`${BASE}/api/webhooks/midtrans`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      order_id: "ORDER-GW001",
      status_code: "200",
      gross_amount: "15000000.00",
      signature_key: "0".repeat(128),
      transaction_status: "settlement",
    }),
  });
  assert(fakeWebhook.status === 403, "Webhook Midtrans signature palsu ditolak (403 Forbidden)");

  const unauthAdmin = await fetch(`${BASE}/api/admin/users`);
  assert(unauthAdmin.status === 401, "API Admin /api/admin/users tanpa sesi ditolak (401 Unauthorized)");

  const traversal = await fetch(`${BASE}/api/files/..%2F..%2Fpackage.json`);
  assert(traversal.status === 400 || traversal.status === 404, `Path traversal pada /api/files ditolak (${traversal.status})`);

  const botTrap = await fetch(`${BASE}/api/public/donations`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      campaignId: "dummy",
      amount: 50000,
      channel: "GATEWAY",
      paymentMethod: "QRIS",
      websiteUrl: "https://spam-bot.example",
    }),
  });
  assert(botTrap.status === 400, "Bot spam yang mengisi honeypot ditolak (400 Bad Request)");

  console.log(process.exitCode ? "\nAda pengujian yang gagal!" : "\nSEMUA PENGUJIAN KEAMANAN LULUS!");
}

main().catch((err) => {
  console.error("Gagal menjalankan uji keamanan:", err.message);
  process.exit(1);
});
