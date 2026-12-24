"use client";

import { useState, useTransition } from "react";
import { Copy, Link2 } from "lucide-react";
import { createInvitationLink } from "@/actions/invitations";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { INVITATION_STATUS_VARIANTS } from "@/lib/status-variants";
import { formatDate } from "@/lib/utils";

export function InvitationPanel({
  transactionId,
  email,
  role,
  expiresAt,
  expired,
  emailEnabled,
}: {
  transactionId: string;
  email: string;
  role: "BUYER" | "SELLER";
  expiresAt: Date;
  expired: boolean;
  emailEnabled: boolean;
}) {
  const [link, setLink] = useState<{ url: string; expiresAt: Date; emailed: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  function handleGenerate() {
    startTransition(async () => {
      const result = await createInvitationLink(transactionId);
      if (result.success && result.path && result.expiresAt) {
        setLink({ url: `${window.location.origin}${result.path}`, expiresAt: result.expiresAt, emailed: !!result.emailed });
      } else {
        toast({ title: "Error", description: result.error, variant: "error" });
      }
    });
  }

  async function handleCopy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link.url);
      toast({ title: "Enlace copiado", variant: "success" });
    } catch {
      toast({ title: "No se pudo copiar", description: "Selecciona el enlace y cópialo manualmente.", variant: "error" });
    }
  }

  return (
    <div className="space-y-3 rounded-md border border-amber/30 bg-amber-light p-4 text-sm text-amber-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">Falta que la contraparte acepte la invitación</p>
        <Badge variant={INVITATION_STATUS_VARIANTS[expired ? "EXPIRED" : "PENDING"]}>{expired ? "Expirada" : "Pendiente"}</Badge>
      </div>
      <p>
        Invitaste a <strong>{email}</strong> como {role === "BUYER" ? "comprador" : "vendedor"}.{" "}
        {emailEnabled
          ? "Si no le llega el correo de invitación, genera un enlace y compártelo tú mismo."
          : "La plataforma no envía correos: genera el enlace y compártelo tú mismo."}{" "}
        Solo funciona para una cuenta con ese correo.
      </p>
      {link ? (
        <>
          <div className="flex gap-2">
            <Input
              readOnly
              aria-label="Enlace de invitación"
              value={link.url}
              onFocus={(e) => e.target.select()}
              className="bg-white"
            />
            <Button type="button" variant="outline" onClick={handleCopy}><Copy /> Copiar</Button>
          </div>
          {emailEnabled && (
            <p>
              {link.emailed
                ? "También enviamos este enlace por correo."
                : "No se pudo enviar por correo: comparte este enlace directamente."}
            </p>
          )}
          <p className="text-xs">
            Válido hasta el {formatDate(link.expiresAt)}. Guárdalo ahora: si sales de esta página tendrás que generar otro.
          </p>
        </>
      ) : (
        <>
          <Button type="button" size="sm" onClick={handleGenerate} disabled={isPending}>
            <Link2 /> {isPending ? "Generando..." : "Generar enlace de invitación"}
          </Button>
          <p className="text-xs">
            {expired ? "La invitación anterior expiró." : `Invitación vigente hasta el ${formatDate(expiresAt)}.`} Generar
            un enlace nuevo invalida el anterior.
          </p>
        </>
      )}
    </div>
  );
}
