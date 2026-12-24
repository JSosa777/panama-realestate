import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { RegisterForm } from "./register-form";

export default async function RegisterPage({ searchParams }: PageProps<"/registro">) {
  const { callbackUrl } = await searchParams;
  // Kept through sign-up so an invited counterparty lands back on their invitation.
  const loginHref =
    typeof callbackUrl === "string" ? `/iniciar-sesion?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/iniciar-sesion";

  return (
    <AuthShell title="Crear cuenta" description="Regístrate para comprar, vender y gestionar tus transacciones.">
      <RegisterForm loginHref={loginHref} />
      <p className="mt-6 text-center text-sm text-slate-500">
        ¿Ya tienes cuenta?{" "}
        <Link href={loginHref} className="font-medium text-navy hover:underline">
          Inicia sesión
        </Link>
      </p>
    </AuthShell>
  );
}
