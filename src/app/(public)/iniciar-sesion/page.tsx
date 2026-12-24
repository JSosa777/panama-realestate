import Link from "next/link";
import { AuthShell } from "@/components/layout/auth-shell";
import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: PageProps<"/iniciar-sesion">) {
  const params = await searchParams;
  const callbackUrl = typeof params.callbackUrl === "string" ? params.callbackUrl : undefined;

  return (
    <AuthShell title="Iniciar sesión" description="Accede a tu cuenta para gestionar tus propiedades y transacciones.">
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-6 text-center text-sm text-slate-500">
        ¿No tienes cuenta?{" "}
        <Link href={callbackUrl ? `/registro?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/registro"} className="font-medium text-navy hover:underline">
          Regístrate
        </Link>
      </p>
    </AuthShell>
  );
}
