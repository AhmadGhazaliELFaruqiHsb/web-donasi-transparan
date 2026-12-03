/**
 * Verifikasi Cloudflare Turnstile (Anti-Bot).
 * Aktif otomatis jika TURNSTILE_SECRET_KEY diisi di environment produksi.
 */
export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp?: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    // Belum dikonfigurasi di lokal; dilewati secara aman untuk dev
    return { ok: true };
  }

  if (!token || token.trim().length < 10) {
    return {
      ok: false,
      error: "Verifikasi anti-bot (Turnstile) wajib diselesaikan.",
    };
  }

  try {
    const body = new URLSearchParams();
    body.set("secret", secret);
    body.set("response", token);
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
      }
    );

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: "Verifikasi anti-bot gagal. Silakan muat ulang dan coba lagi.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "Layanan verifikasi anti-bot sedang tidak terjangkau.",
    };
  }
}
