import type { TransactionStatus, UserRole } from "@prisma/client";

export type Actor = "BUYER" | "SELLER" | "ADMIN";

export interface TransitionRule {
  to: TransactionStatus;
  allowedActors: Actor[];
  label: string;
  /** Short description of what must be true before this transition can fire. */
  prerequisite: string;
  /** True if this transition requires administrator-recorded evidence (external/manual milestone). */
  requiresEvidence?: boolean;
}

export const TRANSITIONS: Record<TransactionStatus, TransitionRule[]> = {
  CREATED: [
    {
      to: "COUNTERPARTY_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Invitar contraparte",
      prerequisite: "Se ha enviado una invitación a la contraparte.",
    },
    {
      to: "INFORMATION_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Ambas partes ya vinculadas",
      prerequisite: "Comprador y vendedor están ambos vinculados a la transacción.",
    },
  ],
  COUNTERPARTY_PENDING: [
    {
      to: "INFORMATION_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Contraparte aceptó la invitación",
      prerequisite: "La contraparte aceptó la invitación.",
    },
  ],
  INFORMATION_PENDING: [
    {
      to: "DOCUMENTS_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Información completa",
      prerequisite: "Las características de la transacción están confirmadas (PH, corporativo, hipoteca, financiamiento).",
    },
  ],
  DOCUMENTS_PENDING: [
    {
      to: "CONTRACT_DRAFT",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Generar promesa de compraventa",
      prerequisite: "Los documentos base requeridos han sido cargados.",
    },
  ],
  CONTRACT_DRAFT: [
    {
      to: "CONTRACT_REVIEW",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Enviar promesa a revisión",
      prerequisite: "El borrador de la promesa de compraventa fue generado.",
    },
  ],
  CONTRACT_REVIEW: [
    {
      to: "CONTRACT_APPROVED",
      allowedActors: ["ADMIN"],
      label: "Aprobar promesa",
      prerequisite: "Un administrador revisó y aprobó la promesa de compraventa.",
    },
    {
      to: "CONTRACT_DRAFT",
      allowedActors: ["ADMIN"],
      label: "Solicitar cambios",
      prerequisite: "Se solicitaron cambios a la promesa de compraventa.",
    },
  ],
  CONTRACT_APPROVED: [
    {
      to: "CONTRACT_SIGNED",
      allowedActors: ["ADMIN"],
      label: "Registrar promesa firmada",
      prerequisite: "Se cargó la copia firmada de la promesa de compraventa.",
      requiresEvidence: true,
    },
  ],
  CONTRACT_SIGNED: [
    {
      to: "DEPOSIT_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Solicitar abono",
      prerequisite: "La promesa de compraventa está firmada.",
    },
  ],
  DEPOSIT_PENDING: [
    {
      to: "DEPOSIT_CONFIRMED",
      allowedActors: ["ADMIN"],
      label: "Confirmar abono",
      prerequisite: "Un administrador confirmó el abono reportado (registro administrativo, no custodia de fondos).",
      requiresEvidence: true,
    },
  ],
  DEPOSIT_CONFIRMED: [
    {
      to: "CLOSING_DOCUMENTS_PENDING",
      allowedActors: ["BUYER", "SELLER", "ADMIN"],
      label: "Iniciar documentos de cierre",
      prerequisite: "El abono fue confirmado.",
    },
  ],
  CLOSING_DOCUMENTS_PENDING: [
    {
      to: "READY_FOR_CLOSING",
      allowedActors: ["ADMIN"],
      label: "Marcar listo para escritura",
      prerequisite: "Todos los documentos de cierre requeridos están aprobados.",
    },
  ],
  READY_FOR_CLOSING: [
    {
      to: "DEED_SIGNED",
      allowedActors: ["ADMIN"],
      label: "Registrar firma de escritura",
      prerequisite: "Un administrador registró evidencia de la firma de la escritura pública ante notario.",
      requiresEvidence: true,
    },
  ],
  DEED_SIGNED: [
    {
      to: "REGISTRY_FILED",
      allowedActors: ["ADMIN"],
      label: "Registrar presentación al Registro Público",
      prerequisite: "Un administrador registró evidencia de la presentación ante el Registro Público.",
      requiresEvidence: true,
    },
  ],
  REGISTRY_FILED: [
    {
      to: "REGISTERED",
      allowedActors: ["ADMIN"],
      label: "Registrar inscripción",
      prerequisite: "Un administrador registró evidencia oficial de inscripción en el Registro Público.",
      requiresEvidence: true,
    },
  ],
  REGISTERED: [
    {
      to: "CLOSED",
      allowedActors: ["ADMIN"],
      label: "Cerrar transacción",
      prerequisite: "La inscripción fue confirmada y no quedan pendientes.",
    },
  ],
  CLOSED: [],
  CANCELLED: [],
};

export const CANCELABLE_STATUSES: TransactionStatus[] = [
  "CREATED",
  "COUNTERPARTY_PENDING",
  "INFORMATION_PENDING",
  "DOCUMENTS_PENDING",
  "CONTRACT_DRAFT",
  "CONTRACT_REVIEW",
  "CONTRACT_APPROVED",
  "CONTRACT_SIGNED",
  "DEPOSIT_PENDING",
];

export function actorForRole(role: UserRole, isBuyer: boolean, isSeller: boolean): Actor[] {
  const actors: Actor[] = [];
  if (role === "ADMIN") actors.push("ADMIN");
  if (isBuyer) actors.push("BUYER");
  if (isSeller) actors.push("SELLER");
  return actors;
}

export function canTransition(
  from: TransactionStatus,
  to: TransactionStatus,
  actors: Actor[],
): { allowed: boolean; rule?: TransitionRule; reason?: string } {
  const rules = TRANSITIONS[from] ?? [];
  const rule = rules.find((r) => r.to === to);
  if (!rule) {
    return { allowed: false, reason: `No se permite pasar de ${from} a ${to}.` };
  }
  const authorized = rule.allowedActors.some((a) => actors.includes(a));
  if (!authorized) {
    return { allowed: false, rule, reason: "El usuario no tiene permiso para esta transición." };
  }
  return { allowed: true, rule };
}

export function availableTransitions(from: TransactionStatus, actors: Actor[]): TransitionRule[] {
  const rules = TRANSITIONS[from] ?? [];
  return rules.filter((r) => r.allowedActors.some((a) => actors.includes(a)));
}

export function stageForStatus(status: TransactionStatus): number {
  const order: TransactionStatus[] = [
    "CREATED",
    "COUNTERPARTY_PENDING",
    "INFORMATION_PENDING",
    "DOCUMENTS_PENDING",
    "CONTRACT_DRAFT",
    "CONTRACT_REVIEW",
    "CONTRACT_APPROVED",
    "CONTRACT_SIGNED",
    "DEPOSIT_PENDING",
    "DEPOSIT_CONFIRMED",
    "CLOSING_DOCUMENTS_PENDING",
    "READY_FOR_CLOSING",
    "DEED_SIGNED",
    "REGISTRY_FILED",
    "REGISTERED",
    "CLOSED",
  ];
  const stageMap: Record<string, number> = {
    CREATED: 1,
    COUNTERPARTY_PENDING: 1,
    INFORMATION_PENDING: 2,
    DOCUMENTS_PENDING: 3,
    CONTRACT_DRAFT: 4,
    CONTRACT_REVIEW: 4,
    CONTRACT_APPROVED: 4,
    CONTRACT_SIGNED: 4,
    DEPOSIT_PENDING: 5,
    DEPOSIT_CONFIRMED: 5,
    CLOSING_DOCUMENTS_PENDING: 6,
    READY_FOR_CLOSING: 7,
    DEED_SIGNED: 8,
    REGISTRY_FILED: 9,
    REGISTERED: 10,
    CLOSED: 10,
    CANCELLED: 0,
  };
  return stageMap[status] ?? (order.indexOf(status) + 1);
}
