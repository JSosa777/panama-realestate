"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { registerUser } from "@/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SubmitButton } from "@/components/forms/submit-button";
import { useToast } from "@/components/ui/toast";

export function RegisterForm({ loginHref }: { loginHref: string }) {
  const [state, formAction] = useActionState(registerUser, undefined);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    if (state?.success) {
      toast({ title: "Cuenta creada", description: "Ahora puedes iniciar sesión.", variant: "success" });
      router.push(loginHref);
    }
  }, [state, router, toast, loginHref]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="name">Nombre completo</Label>
        <Input id="name" name="name" required placeholder="Tu nombre" />
        {state?.fieldErrors?.name && <p className="text-xs text-red">{state.fieldErrors.name[0]}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Correo electrónico</Label>
        <Input id="email" name="email" type="email" required placeholder="tu@correo.com" />
        {state?.fieldErrors?.email && <p className="text-xs text-red">{state.fieldErrors.email[0]}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">Contraseña</Label>
        <Input id="password" name="password" type="password" required minLength={8} />
        {state?.fieldErrors?.password && <p className="text-xs text-red">{state.fieldErrors.password[0]}</p>}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="role">Quiero principalmente</Label>
        <Select name="role" defaultValue="BUYER">
          <SelectTrigger id="role">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="BUYER">Comprar propiedades</SelectItem>
            <SelectItem value="SELLER">Vender propiedades</SelectItem>
          </SelectContent>
        </Select>
        <p className="text-xs text-slate-400">Podrás comprar y vender indistintamente una vez registrado.</p>
      </div>
      {state?.error && (
        <p className="rounded-md bg-red-light border border-red/30 px-3 py-2 text-sm text-red">{state.error}</p>
      )}
      <SubmitButton className="w-full">Crear cuenta</SubmitButton>
    </form>
  );
}
