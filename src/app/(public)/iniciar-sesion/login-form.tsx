"use client";

import { useActionState } from "react";
import { loginAction } from "@/actions/login";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/forms/submit-button";

export function LoginForm({ callbackUrl }: { callbackUrl?: string }) {
  const [state, formAction] = useActionState(loginAction, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl ?? "/dashboard"} />
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" required placeholder="tu@correo.com" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" required />
      </div>
      {state?.error && (
        <p className="rounded-md bg-red-light border border-red/30 px-3 py-2 text-sm text-red">
          {state.error}
        </p>
      )}
      <SubmitButton className="w-full">Iniciar sesión</SubmitButton>
    </form>
  );
}
