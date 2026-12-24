import { describe, it, expect } from "vitest";
import { canTransition, availableTransitions, stageForStatus, actorForRole, CANCELABLE_STATUSES } from "@/lib/state-machine";

describe("state machine: canTransition", () => {
  it("allows buyer or seller to invite a counterparty from CREATED", () => {
    const result = canTransition("CREATED", "COUNTERPARTY_PENDING", ["BUYER"]);
    expect(result.allowed).toBe(true);
  });

  it("never lets the inviter skip the counterparty's acceptance", () => {
    const result = canTransition("COUNTERPARTY_PENDING", "INFORMATION_PENDING", ["BUYER", "SELLER"]);
    expect(result.allowed).toBe(false);
    expect(availableTransitions("COUNTERPARTY_PENDING", ["BUYER", "SELLER", "ADMIN"])).toEqual([]);
  });

  it("rejects an unknown transition", () => {
    const result = canTransition("CREATED", "CLOSED", ["ADMIN"]);
    expect(result.allowed).toBe(false);
  });

  it("rejects a transition the actor is not authorized for", () => {
    // Only ADMIN can approve a contract under review.
    const result = canTransition("CONTRACT_REVIEW", "CONTRACT_APPROVED", ["BUYER", "SELLER"]);
    expect(result.allowed).toBe(false);
  });

  it("allows ADMIN to approve a contract under review", () => {
    const result = canTransition("CONTRACT_REVIEW", "CONTRACT_APPROVED", ["ADMIN"]);
    expect(result.allowed).toBe(true);
  });

  it("never allows a transition out of a terminal state", () => {
    expect(canTransition("CLOSED", "REGISTERED", ["ADMIN"]).allowed).toBe(false);
    expect(canTransition("CANCELLED", "CREATED", ["ADMIN"]).allowed).toBe(false);
  });

  it("marks registry-filing style transitions as requiring evidence", () => {
    const result = canTransition("DEED_SIGNED", "REGISTRY_FILED", ["ADMIN"]);
    expect(result.allowed).toBe(true);
    expect(result.rule?.requiresEvidence).toBe(true);
  });
});

describe("state machine: availableTransitions", () => {
  it("returns only transitions the given actors may perform", () => {
    const buyerOptions = availableTransitions("CONTRACT_REVIEW", ["BUYER"]);
    expect(buyerOptions).toHaveLength(0);

    const adminOptions = availableTransitions("CONTRACT_REVIEW", ["ADMIN"]);
    expect(adminOptions.length).toBeGreaterThan(0);
  });
});

describe("state machine: stageForStatus", () => {
  it("maps CREATED to stage 1 and CLOSED to stage 10", () => {
    expect(stageForStatus("CREATED")).toBe(1);
    expect(stageForStatus("CLOSED")).toBe(10);
  });

  it("maps CANCELLED to stage 0", () => {
    expect(stageForStatus("CANCELLED")).toBe(0);
  });
});

describe("state machine: actorForRole", () => {
  it("includes ADMIN only for admin users", () => {
    expect(actorForRole("ADMIN", false, false)).toEqual(["ADMIN"]);
    expect(actorForRole("BUYER", false, false)).toEqual([]);
  });

  it("includes BUYER/SELLER based on transaction participation, independent of account role", () => {
    expect(actorForRole("BUYER", true, false)).toEqual(["BUYER"]);
    expect(actorForRole("SELLER", false, true)).toEqual(["SELLER"]);
  });
});

describe("state machine: CANCELABLE_STATUSES", () => {
  it("does not include terminal or post-deposit-confirmation statuses", () => {
    expect(CANCELABLE_STATUSES).not.toContain("CLOSED");
    expect(CANCELABLE_STATUSES).not.toContain("CANCELLED");
    expect(CANCELABLE_STATUSES).not.toContain("REGISTERED");
  });
});
