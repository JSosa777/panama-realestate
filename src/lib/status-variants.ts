import type {
  ContractStatus,
  DepositStatus,
  DocumentStatus,
  InvitationStatus,
  ListingStatus,
  TransactionStatus,
} from "@prisma/client";
import type { BadgeProps } from "@/components/ui/badge";

type Variant = NonNullable<BadgeProps["variant"]>;

/**
 * What badge colours mean: teal is done or approved, amber waits on somebody, red is
 * rejected or cancelled, and default/outline is neutral. Typed as full records, so a new
 * status cannot be added without choosing its colour.
 */
export const TRANSACTION_STATUS_VARIANTS: Record<TransactionStatus, Variant> = {
  CREATED: "default",
  COUNTERPARTY_PENDING: "amber",
  INFORMATION_PENDING: "amber",
  DOCUMENTS_PENDING: "amber",
  CONTRACT_DRAFT: "default",
  CONTRACT_REVIEW: "amber",
  CONTRACT_APPROVED: "teal",
  CONTRACT_SIGNED: "teal",
  DEPOSIT_PENDING: "amber",
  DEPOSIT_CONFIRMED: "teal",
  CLOSING_DOCUMENTS_PENDING: "amber",
  READY_FOR_CLOSING: "teal",
  DEED_SIGNED: "teal",
  REGISTRY_FILED: "amber",
  REGISTERED: "teal",
  CLOSED: "teal",
  CANCELLED: "red",
};

export const DOCUMENT_STATUS_VARIANTS: Record<DocumentStatus, Variant> = {
  PENDIENTE: "amber",
  CARGADO: "amber",
  EN_REVISION: "amber",
  APROBADO: "teal",
  RECHAZADO: "red",
};

export const CONTRACT_STATUS_VARIANTS: Record<ContractStatus, Variant> = {
  BORRADOR: "default",
  EN_REVISION: "amber",
  APROBADO: "teal",
  FIRMADO: "teal",
};

export const DEPOSIT_STATUS_VARIANTS: Record<DepositStatus, Variant> = {
  PENDIENTE: "amber",
  REPORTADO: "amber",
  EN_REVISION: "amber",
  CONFIRMADO: "teal",
  RECHAZADO: "red",
};

export const INVITATION_STATUS_VARIANTS: Record<InvitationStatus, Variant> = {
  PENDING: "amber",
  ACCEPTED: "teal",
  EXPIRED: "red",
  REVOKED: "red",
};

export const LISTING_STATUS_VARIANTS: Record<ListingStatus, Variant> = {
  BORRADOR: "default",
  PUBLICADA: "teal",
  PAUSADA: "amber",
  VENDIDA: "teal",
  RETIRADA: "red",
};
