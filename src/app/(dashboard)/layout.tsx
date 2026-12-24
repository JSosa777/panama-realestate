import Link from "next/link";
import {
  LayoutDashboard,
  Building2,
  FileStack,
  User,
  Bell,
  PlusCircle,
  ShieldCheck,
} from "lucide-react";
import { auth } from "@/lib/auth";
import { signOutAction } from "@/actions/login";
import { prisma } from "@/lib/prisma";
import { PanelMobileNav } from "@/components/layout/panel-mobile-nav";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) return null;

  const unreadCount = await prisma.notification.count({
    where: { userId: session.user.id, readAt: null },
  });

  const navItems = [
    { href: "/dashboard", label: "Resumen", icon: LayoutDashboard },
    { href: "/dashboard/propiedades", label: "Mis propiedades", icon: Building2 },
    { href: "/dashboard/transacciones", label: "Mis transacciones", icon: FileStack },
    { href: "/dashboard/notificaciones", label: "Notificaciones", icon: Bell, badge: unreadCount },
    { href: "/dashboard/perfil", label: "Perfil", icon: User },
  ];

  // Shared by the desktop sidebar and the mobile menu.
  const nav = (
    <nav className="flex flex-col gap-1 p-4">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-surface hover:text-navy"
        >
          <span className="flex items-center gap-2">
            <item.icon className="h-4 w-4" /> {item.label}
          </span>
          {!!item.badge && (
            <span className="rounded-full bg-red px-1.5 py-0.5 text-xs text-white">{item.badge}</span>
          )}
        </Link>
      ))}
      {session.user.role === "ADMIN" && (
        <Link
          href="/admin"
          className="mt-2 flex items-center gap-2 rounded-md border border-navy/20 bg-navy/5 px-3 py-2 text-sm font-medium text-navy hover:bg-navy/10"
        >
          <ShieldCheck className="h-4 w-4" /> Administración
        </Link>
      )}
      <Link
        href="/dashboard/transacciones/nueva-privada"
        className="mt-4 flex items-center gap-2 rounded-md bg-teal px-3 py-2 text-sm font-medium text-white hover:bg-teal/90"
      >
        <PlusCircle className="h-4 w-4" /> Nueva transacción privada
      </Link>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface/40">
      <aside className="hidden w-64 flex-shrink-0 border-r border-border bg-white md:block">
        <div className="flex h-16 items-center gap-2 border-b border-border px-6">
          <Link href="/" className="font-semibold text-navy">Panamá Inmuebles</Link>
        </div>
        {nav}
      </aside>

      <div className="min-w-0 flex-1">
        <header className="relative flex h-16 items-center justify-between border-b border-border bg-white px-4 md:px-8">
          <div className="flex min-w-0 items-center gap-2">
            <PanelMobileNav>{nav}</PanelMobileNav>
            <p className="truncate text-sm text-slate-500">
              Hola, <span className="font-medium text-navy">{session.user.name}</span>
            </p>
          </div>
          <form action={signOutAction}>
            <button type="submit" className="whitespace-nowrap text-sm font-medium text-slate-500 hover:text-navy">
              Cerrar sesión
            </button>
          </form>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
