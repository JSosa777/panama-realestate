"use client";

import { useActionState, useEffect } from "react";
import { changePassword, updateProfile, type ProfileActionResult } from "@/actions/profile";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";

export function ProfileForm({ name }: { name: string }) {
  const [state, formAction] = useActionState(updateProfile, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Perfil actualizado", variant: "success" });
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Nombre completo</Label>
        <Input id="name" name="name" defaultValue={name} autoComplete="name" required minLength={2} maxLength={100} />
        <FieldError state={state} field="name" />
      </div>
      <SubmitButton size="sm">Guardar cambios</SubmitButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, formAction] = useActionState(changePassword, undefined);
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) toast({ title: "Contraseña actualizada", variant: "success" });
  }, [state, toast]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="currentPassword">Contraseña actual</Label>
        <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
        <FieldError state={state} field="currentPassword" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="newPassword">Nueva contraseña</Label>
        <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
        <FieldError state={state} field="newPassword" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirmar nueva contraseña</Label>
        <Input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} />
        <FieldError state={state} field="confirmPassword" />
      </div>
      {state?.error && <p className="text-sm text-red">{state.error}</p>}
      <SubmitButton size="sm">Cambiar contraseña</SubmitButton>
    </form>
  );
}

function FieldError({ state, field }: { state: ProfileActionResult | undefined; field: string }) {
  const message = state?.fieldErrors?.[field]?.[0];
  return message ? <p className="text-xs text-red">{message}</p> : null;
}
