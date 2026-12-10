import crypto from "node:crypto";

export function getMidtransServerKey(): string {
  return (
    process.env.MIDTRANS_SERVER_KEY ||
    "SB-Mid-server-DEMO_SANDBOX_KEY_PEDULI_KAMPUS"
  );
}

export function hasRealMidtransKey(): boolean {
  const key = getMidtransServerKey();
  return Boolean(key && !key.includes("DEMO_SANDBOX_KEY"));
}

/**
 * Official Midtrans Webhook Signature formula:
 * SHA512(order_id + status_code + gross_amount + ServerKey)
 */
export function computeMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey = getMidtransServerKey()
): string {
  return crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`, "utf8")
    .digest("hex");
}

export function verifyMidtransSignature(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  signatureKey: string;
}): boolean {
  const expected = computeMidtransSignature(
    params.orderId,
    params.statusCode,
    params.grossAmount
  );
  const actualBuf = Buffer.from(params.signatureKey.toLowerCase(), "utf8");
  const expectedBuf = Buffer.from(expected.toLowerCase(), "utf8");
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export interface SnapTransactionResult {
  mode: "midtrans_snap" | "local_simulator";
  token: string | null;
  redirectUrl: string | null;
}

/**
 * Membuat transaksi Midtrans Snap API asli jika MIDTRANS_SERVER_KEY real dikonfigurasi.
 * Jika masih memakai kunci demo lokal, otomatis kembali ke mode simulator sandbox.
 */
export async function createMidtransSnapTransaction(params: {
  orderId: string;
  grossAmount: number;
  campaignTitle: string;
  donorDisplayName: string;
  paymentMethod: string;
  finishRedirectUrl?: string;
}): Promise<SnapTransactionResult> {
  if (!hasRealMidtransKey()) {
    return {
      mode: "local_simulator",
      token: null,
      redirectUrl: null,
    };
  }

  const isProd = (process.env.MIDTRANS_MODE || "sandbox") === "production";
  const endpoint = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";

  const authHeader = Buffer.from(`${getMidtransServerKey()}:`).toString(
    "base64"
  );

  const enabledPaymentsMap: Record<string, string[]> = {
    QRIS: ["other_qris", "gopay"],
    VA_BSI: ["bsi_va", "bank_transfer"],
    VA_BCA: ["bca_va"],
    EWALLET: ["gopay", "shopeepay"],
  };

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: params.orderId,
        gross_amount: params.grossAmount,
      },
      item_details: [
        {
          id: params.orderId,
          price: params.grossAmount,
          quantity: 1,
          name: params.campaignTitle.slice(0, 50),
        },
      ],
      customer_details: {
        first_name: params.donorDisplayName.slice(0, 50),
      },
      enabled_payments: enabledPaymentsMap[params.paymentMethod],
      callbacks: params.finishRedirectUrl
        ? { finish: params.finishRedirectUrl }
        : undefined,
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(
      `Midtrans Snap menolak permintaan (${res.status}): ${errBody.slice(0, 140)}`
    );
  }

  const json = (await res.json()) as {
    token?: string;
    redirect_url?: string;
  };

  return {
    mode: "midtrans_snap",
    token: json.token ?? null,
    redirectUrl: json.redirect_url ?? null,
  };
}

/**
 * Verifikasi 2 arah (Server-to-Server Re-Check) langsung ke API Status Midtrans.
 * Mencegah status "masuk" palsu jika ada upaya manipulasi webhook.
 * Aktif penuh saat MIDTRANS_SERVER_KEY asli dikonfigurasi.
 */
export async function verifyMidtransStatusServerToServer(params: {
  orderId: string;
  expectedAmount: bigint;
}): Promise<{
  verified: boolean;
  transactionId: string | null;
  settlementTime: string | null;
  status: string;
  mode: "midtrans_live_check" | "local_sandbox_check";
}> {
  if (!hasRealMidtransKey()) {
    return {
      verified: true,
      transactionId: `SBX-TX-${params.orderId}`,
      settlementTime: new Date().toISOString(),
      status: "settlement",
      mode: "local_sandbox_check",
    };
  }

  const isProd = (process.env.MIDTRANS_MODE || "sandbox") === "production";
  const endpoint = isProd
    ? `https://api.midtrans.com/v2/${encodeURIComponent(params.orderId)}/status`
    : `https://api.sandbox.midtrans.com/v2/${encodeURIComponent(params.orderId)}/status`;

  const authHeader = Buffer.from(`${getMidtransServerKey()}:`).toString(
    "base64"
  );

  const res = await fetch(endpoint, {
    method: "GET",
    headers: {
      Accept: "application/json",
      Authorization: `Basic ${authHeader}`,
    },
    cache: "no-store",
  });

  if (!res.ok) {
    return {
      verified: false,
      transactionId: null,
      settlementTime: null,
      status: `http_${res.status}`,
      mode: "midtrans_live_check",
    };
  }

  const data = (await res.json()) as {
    transaction_status?: string;
    fraud_status?: string;
    gross_amount?: string;
    transaction_id?: string;
    settlement_time?: string;
  };

  const txStatus = (data.transaction_status || "").toLowerCase();
  const settled =
    txStatus === "settlement" ||
    (txStatus === "capture" && data.fraud_status !== "challenge");
  const apiAmount = BigInt(Math.round(Number(data.gross_amount || 0)));

  return {
    verified: settled && apiAmount === params.expectedAmount,
    transactionId: data.transaction_id ?? null,
    settlementTime: data.settlement_time ?? null,
    status: txStatus || "unknown",
    mode: "midtrans_live_check",
  };
}
