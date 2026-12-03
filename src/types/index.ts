export type UserRole = "TREASURER" | "AUDITOR" | "SUPER_ADMIN";

export type DonationChannel = "GATEWAY" | "MANUAL_TRANSFER" | "OFFLINE_CASH";

export type DonationStatus =
  | "PENDING_PAYMENT"
  | "PENDING_VERIFICATION"
  | "VERIFIED_STAGE_1"
  | "APPROVED"
  | "REJECTED";

export type DisbursementStatus = "PENDING_APPROVAL" | "APPROVED" | "REJECTED";

export interface PublicOrganizationInfo {
  id: string;
  slug: string;
  name: string;
  shortName: string;
  facultyOrLevel: string;
  officialEmail: string;
  socialMedia: string | null;
  secretariatAddress: string;
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  chairName: string;
  treasurerName: string;
  isVerified: boolean;
}

export interface PublicCampaignSummary {
  id: string;
  organizationId: string;
  organizationName: string;
  organizationShortName: string;
  organizationSlug: string;
  organizationVerified: boolean;
  organizationBankName: string;
  organizationBankAccount: string;
  organizationBankHolder: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  description: string;
  location: string;
  status: string;
  targetAmount: number;
  collectedAmount: number;
  disbursedAmount: number;
  availableBalance: number;
  donorCount: number;
  disbursementCount: number;
  startDate: string;
  endDate: string | null;
}

export interface PublicLedgerItem {
  seqId: number;
  campaignId: string;
  organizationId: string;
  organizationName: string;
  organizationShortName: string;
  campaignTitle: string;
  campaignSlug: string;
  entryType: "IN" | "OUT" | "ADJUSTMENT";
  refType: string;
  referenceCode: string;
  title: string;
  actorDisplay: string;
  channelOrCategory: string;
  amount: number;
  balanceAfter: number;
  campaignBalanceAfter: number;
  proofUrl: string | null;
  secondaryProofUrl: string | null;
  prevHash: string;
  entryHash: string;
  recordedAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  mfaEnabled: boolean;
  organizationId: string | null;
  organizationName: string | null;
  organizationShortName: string | null;
}
