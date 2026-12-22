"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/actions/login";

interface MobileNavProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  userName?: string | null;
  userEmail?: string | null;
}

export function MobileNav({ isAuthenticated, isAdmin, userName, userEmail }: MobileNavProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <Button
        variant="ghost"
        size="icon"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {open && (
        <div id="mobile-menu" className="fixed inset-x-0 top-16 z-30 border-b border-border bg-white shadow-md">
          <nav aria-label="Menú móvil" className="flex flex-col divide-y divide-border text-sm font-medium text-slate-600">
            <NavLink href="/" onClick={() => setOpen(false)}>Inicio</NavLink>
            <NavLink href="/propiedades" onClick={() => setOpen(false)}>Propiedades</NavLink>
            <NavLink href="/como-funciona" onClick={() => setOpen(false)}>Cómo funciona</NavLink>
            {isAuthenticated && (
              <NavLink href="/dashboard" onClick={() => setOpen(false)}>Mi panel</NavLink>
            )}
            {isAuthenticated && (
              <NavLink href="/dashboard/perfil" onClick={() => setOpen(false)}>Perfil</NavLink>
            )}
            {isAuthenticated && (
              <NavLink href="/dashboard/notificaciones" onClick={() => setOpen(false)}>Notificaciones</NavLink>
            )}
            {isAdmin && (
              <NavLink href="/admin" onClick={() => setOpen(false)}>Administración</NavLink>
            )}
          </nav>

          <div className="border-t border-border p-4">
            {isAuthenticated ? (
              <div className="space-y-3">
                <div>
                  <p className="text-sm font-medium text-navy">{userName}</p>
                  <p className="text-xs text-slate-400">{userEmail}</p>
                </div>
                <form action={signOutAction}>
                  <Button type="submit" variant="outline" size="sm" className="w-full">
                    Cerrar sesión
                  </Button>
                </form>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                <Button variant="outline" size="sm" asChild onClick={() => setOpen(false)}>
                  <Link href="/iniciar-sesion">Iniciar sesión</Link>
                </Button>
                <Button size="sm" asChild onClick={() => setOpen(false)}>
                  <Link href="/registro">Registrarse</Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function NavLink({ href, onClick, children }: { href: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Link href={href} onClick={onClick} className="px-4 py-3 hover:bg-surface hover:text-navy">
      {children}
    </Link>
  );
}
