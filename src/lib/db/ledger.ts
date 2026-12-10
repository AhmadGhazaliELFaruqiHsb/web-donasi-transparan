import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { ensureBootstrapped } from "@/lib/db/bootstrap";
import { sha256Hex } from "@/lib/security/crypto";
import type {
  PublicCampaignSummary,
  PublicLedgerItem,
  PublicOrganizationInfo,
} from "@/types";

const GENESIS_HASH = "GENESIS_PEDULI_KAMPUS_LEDGER_V1";

export function computeLedgerHash(payload: {
  prevHash: string;
  campaignId: string;
  entryType: string;
  refType: string;
  refId: string;
  referenceCode: string;
  amount: bigint;
  balanceAfter: bigint;
  campaignBalanceAfter: bigint;
  recordedAtIso: string;
}): string {
  const canonical = [
    payload.prevHash,
    payload.campaignId,
    payload.entryType,
    payload.refType,
    payload.refId,
    payload.referenceCode,
    payload.amount.toString(),
    payload.balanceAfter.toString(),
    payload.campaignBalanceAfter.toString(),
    payload.recordedAtIso,
  ].join("|");
  return sha256Hex(canonical);
}

export async function appendLedgerEntryTx(
  tx: Prisma.TransactionClient,
  input: {
    campaignId: string;
    entryType: "IN" | "OUT" | "ADJUSTMENT";
    refType: "DONATION" | "DISBURSEMENT" | "CORRECTION";
    refId: string;
    referenceCode: string;
    title: string;
    actorDisplay: string;
    channelOrCategory: string;
    amount: bigint;
    proofUrl?: string | null;
    secondaryProofUrl?: string | null;
    recordedAt?: Date;
  }
) {
  const lastGlobal = await tx.ledgerEntry.findFirst({
    orderBy: { seqId: "desc" },
  });

  const lastCampaign = await tx.ledgerEntry.findFirst({
    where: { campaignId: input.campaignId },
    orderBy: { seqId: "desc" },
  });

  const prevGlobalBalance = lastGlobal?.balanceAfter ?? 0n;
  const prevCampaignBalance = lastCampaign?.campaignBalanceAfter ?? 0n;
  const prevHash = lastGlobal?.entryHash ?? GENESIS_HASH;

  const delta = input.entryType === "OUT" ? -input.amount : input.amount;
  const balanceAfter = prevGlobalBalance + delta;
  const campaignBalanceAfter = prevCampaignBalance + delta;

  if (campaignBalanceAfter < 0n) {
    throw new Error(
      "Saldo program tidak mencukupi (tidak boleh menjadi negatif)."
    );
  }

  const recordedAt = input.recordedAt ?? new Date();
  const entryHash = computeLedgerHash({
    prevHash,
    campaignId: input.campaignId,
    entryType: input.entryType,
    refType: input.refType,
    refId: input.refId,
    referenceCode: input.referenceCode,
    amount: input.amount,
    balanceAfter,
    campaignBalanceAfter,
    recordedAtIso: recordedAt.toISOString(),
  });

  return tx.ledgerEntry.create({
    data: {
      campaignId: input.campaignId,
      entryType: input.entryType,
      refType: input.refType,
      refId: input.refId,
      referenceCode: input.referenceCode,
      title: input.title,
      actorDisplay: input.actorDisplay,
      channelOrCategory: input.channelOrCategory,
      amount: input.amount,
      balanceAfter,
      campaignBalanceAfter,
      proofUrl: input.proofUrl ?? null,
      secondaryProofUrl: input.secondaryProofUrl ?? null,
      prevHash,
      entryHash,
      recordedAt,
    },
  });
}

export async function verifyLedgerIntegrity(): Promise<{
  valid: boolean;
  totalEntries: number;
  brokenAtSeqId: number | null;
  latestHash: string;
  checkedAt: string;
}> {
  await ensureBootstrapped();
  const entries = await prisma.ledgerEntry.findMany({
    orderBy: { seqId: "asc" },
  });

  let expectedPrevHash = GENESIS_HASH;
  let runningGlobal = 0n;
  const runningByCampaign = new Map<string, bigint>();

  for (const row of entries) {
    const prevCamp = runningByCampaign.get(row.campaignId) ?? 0n;
    const delta = row.entryType === "OUT" ? -row.amount : row.amount;
    const expectedGlobal = runningGlobal + delta;
    const expectedCamp = prevCamp + delta;

    const recomputed = computeLedgerHash({
      prevHash: expectedPrevHash,
      campaignId: row.campaignId,
      entryType: row.entryType,
      refType: row.refType,
      refId: row.refId,
      referenceCode: row.referenceCode,
      amount: row.amount,
      balanceAfter: expectedGlobal,
      campaignBalanceAfter: expectedCamp,
      recordedAtIso: row.recordedAt.toISOString(),
    });

    if (
      row.prevHash !== expectedPrevHash ||
      row.entryHash !== recomputed ||
      row.balanceAfter !== expectedGlobal ||
      row.campaignBalanceAfter !== expectedCamp
    ) {
      return {
        valid: false,
        totalEntries: entries.length,
        brokenAtSeqId: row.seqId,
        latestHash: entries[entries.length - 1]?.entryHash ?? GENESIS_HASH,
        checkedAt: new Date().toISOString(),
      };
    }

    expectedPrevHash = row.entryHash;
    runningGlobal = expectedGlobal;
    runningByCampaign.set(row.campaignId, expectedCamp);
  }

  return {
    valid: true,
    totalEntries: entries.length,
    brokenAtSeqId: null,
    latestHash: expectedPrevHash,
    checkedAt: new Date().toISOString(),
  };
}

export async function getPublicOrganizations(): Promise<
  PublicOrganizationInfo[]
> {
  await ensureBootstrapped();
  const orgs = await prisma.organization.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });

  return orgs.map((o) => ({
    id: o.id,
    slug: o.slug,
    name: o.name,
    shortName: o.shortName,
    facultyOrLevel: o.facultyOrLevel,
    officialEmail: o.officialEmail,
    socialMedia: o.socialMedia,
    secretariatAddress: o.secretariatAddress,
    bankName: o.bankName,
    bankAccount: o.bankAccount,
    bankHolder: o.bankHolder,
    chairName: o.chairName,
    treasurerName: o.treasurerName,
    isVerified: o.isVerified,
  }));
}

export async function getPublicCampaignSummaries(filters?: {
  organizationId?: string;
}): Promise<PublicCampaignSummary[]> {
  await ensureBootstrapped();
  const where: Prisma.CampaignWhereInput = {};
  if (filters?.organizationId && filters.organizationId !== "ALL") {
    where.organizationId = filters.organizationId;
  }

  const campaigns = await prisma.campaign.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      organization: true,
      ledgerEntries: {
        select: {
          entryType: true,
          amount: true,
        },
      },
    },
  });

  return campaigns.map((c) => {
    let collected = 0n;
    let disbursed = 0n;
    let donorCount = 0;
    let disbursementCount = 0;

    for (const entry of c.ledgerEntries) {
      if (entry.entryType === "IN") {
        collected += entry.amount;
        donorCount += 1;
      } else if (entry.entryType === "OUT") {
        disbursed += entry.amount;
        disbursementCount += 1;
      } else if (entry.entryType === "ADJUSTMENT") {
        collected += entry.amount;
      }
    }

    return {
      id: c.id,
      organizationId: c.organizationId,
      organizationName: c.organization.name,
      organizationShortName: c.organization.shortName,
      organizationSlug: c.organization.slug,
      organizationVerified: c.organization.isVerified,
      organizationBankName: c.organization.bankName,
      organizationBankAccount: c.organization.bankAccount,
      organizationBankHolder: c.organization.bankHolder,
      slug: c.slug,
      title: c.title,
      category: c.category,
      summary: c.summary,
      description: c.description,
      location: c.location,
      status: c.status,
      targetAmount: Number(c.targetAmount),
      collectedAmount: Number(collected),
      disbursedAmount: Number(disbursed),
      availableBalance: Number(collected - disbursed),
      donorCount,
      disbursementCount,
      startDate: c.startDate.toISOString(),
      endDate: c.endDate ? c.endDate.toISOString() : null,
    };
  });
}

export async function getPublicLedger(filters?: {
  organizationId?: string;
  campaignId?: string;
  entryType?: string;
  search?: string;
}): Promise<PublicLedgerItem[]> {
  await ensureBootstrapped();
  const where: Prisma.LedgerEntryWhereInput = {};
  if (filters?.organizationId && filters.organizationId !== "ALL") {
    where.campaign = { organizationId: filters.organizationId };
  }
  if (filters?.campaignId && filters.campaignId !== "ALL") {
    where.campaignId = filters.campaignId;
  }
  if (
    filters?.entryType &&
    ["IN", "OUT", "ADJUSTMENT"].includes(filters.entryType)
  ) {
    where.entryType = filters.entryType;
  }
  if (filters?.search && filters.search.trim().length > 0) {
    const q = filters.search.trim();
    where.OR = [
      { title: { contains: q } },
      { actorDisplay: { contains: q } },
      { referenceCode: { contains: q } },
      { channelOrCategory: { contains: q } },
    ];
  }

  const rows = await prisma.ledgerEntry.findMany({
    where,
    orderBy: { seqId: "desc" },
    include: {
      campaign: {
        select: {
          title: true,
          slug: true,
          organizationId: true,
          organization: {
            select: { name: true, shortName: true },
          },
        },
      },
    },
  });

  return rows.map((r) => ({
    seqId: r.seqId,
    campaignId: r.campaignId,
    organizationId: r.campaign.organizationId,
    organizationName: r.campaign.organization.name,
    organizationShortName: r.campaign.organization.shortName,
    campaignTitle: r.campaign.title,
    campaignSlug: r.campaign.slug,
    entryType: r.entryType as "IN" | "OUT" | "ADJUSTMENT",
    refType: r.refType,
    referenceCode: r.referenceCode,
    title: r.title,
    actorDisplay: r.actorDisplay,
    channelOrCategory: r.channelOrCategory,
    amount: Number(r.amount),
    balanceAfter: Number(r.balanceAfter),
    campaignBalanceAfter: Number(r.campaignBalanceAfter),
    proofUrl: r.proofUrl,
    secondaryProofUrl: r.secondaryProofUrl,
    prevHash: r.prevHash,
    entryHash: r.entryHash,
    recordedAt: r.recordedAt.toISOString(),
  }));
}
