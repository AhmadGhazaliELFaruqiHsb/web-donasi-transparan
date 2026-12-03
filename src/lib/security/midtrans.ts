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
