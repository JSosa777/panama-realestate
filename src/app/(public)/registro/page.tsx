import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RegisterForm } from "./register-form";

export default async function RegisterPage({ searchParams }: PageProps<"/registro">) {
  const { callbackUrl } = await searchParams;
  // Kept through sign-up so an invited counterparty lands back on their invitation.
  const loginHref =
    typeof callbackUrl === "string" ? `/iniciar-sesion?callbackUrl=${encodeURIComponent(callbackUrl)}` : "/iniciar-sesion";

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Crear cuenta</CardTitle>
          <CardDescription>Regístrate para comprar, vender y gestionar tus transacciones.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm loginHref={loginHref} />
          <p className="mt-6 text-center text-sm text-slate-500">
            ¿Ya tienes cuenta?{" "}
            <Link href={loginHref} className="font-medium text-navy hover:underline">
              Inicia sesión
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
