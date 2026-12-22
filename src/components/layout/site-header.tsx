import Link from "next/link";
import { Building2 } from "lucide-react";
import { auth } from "@/lib/auth";
import { signOutAction } from "@/actions/login";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileNav } from "@/components/layout/mobile-nav";

export async function SiteHeader() {
  const session = await auth();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-semibold text-navy">
          <Building2 className="h-6 w-6 text-teal" />
          <span>Panamá Inmuebles</span>
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
          <Link href="/" className="hover:text-navy">Inicio</Link>
          <Link href="/propiedades" className="hover:text-navy">Propiedades</Link>
          <Link href="/como-funciona" className="hover:text-navy">Cómo funciona</Link>
          {session?.user && (
            <Link href="/dashboard" className="hover:text-navy">Mi panel</Link>
          )}
          {session?.user?.role === "ADMIN" && (
            <Link href="/admin" className="hover:text-navy">Administración</Link>
          )}
        </nav>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {session?.user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">{session.user.name}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{session.user.email}</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard">Mi panel</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/perfil">Perfil</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard/notificaciones">Notificaciones</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <form action={signOutAction}>
                    <button type="submit" className="w-full text-left px-2 py-1.5 text-sm hover:bg-surface rounded-sm">
                      Cerrar sesión
                    </button>
                  </form>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/iniciar-sesion">Iniciar sesión</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href="/registro">Registrarse</Link>
                </Button>
              </>
            )}
          </div>

          <MobileNav
            isAuthenticated={!!session?.user}
            isAdmin={session?.user?.role === "ADMIN"}
            userName={session?.user?.name}
            userEmail={session?.user?.email}
          />
        </div>
      </div>
    </header>
  );
}
