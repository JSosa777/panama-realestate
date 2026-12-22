"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { acceptInvitation } from "@/actions/invitations";

export function AcceptButton({ token }: { token: string }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function handleAccept() {
    startTransition(async () => {
      const result = await acceptInvitation(token);
      if (result.success && result.transactionId) {
        router.push(`/dashboard/transacciones/${result.transactionId}`);
      } else {
        setError(result.error ?? "No se pudo aceptar la invitación.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <Button size="lg" onClick={handleAccept} disabled={isPending}>
        {isPending ? "Aceptando..." : "Aceptar invitación"}
      </Button>
      {error && <p className="text-sm text-red">{error}</p>}
    </div>
  );
}
