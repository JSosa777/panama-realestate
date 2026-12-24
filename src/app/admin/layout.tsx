import Link from "next/link";
import { LayoutDashboard, FileStack, Users, History } from "lucide-react";
import { requireAdmin } from "@/lib/access";
import { PanelMobileNav } from "@/components/layout/panel-mobile-nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  const navItems = [
    { href: "/admin", label: "Resumen", icon: LayoutDashboard },
    { href: "/admin/transacciones", label: "Transacciones", icon: FileStack },
    { href: "/admin/usuarios", label: "Usuarios", icon: Users },
    { href: "/admin/auditoria", label: "Auditoría", icon: History },
  ];

  // Shared by the desktop sidebar and the mobile menu.
  const nav = (
    <nav className="flex flex-col gap-1 px-4">
      {navItems.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white/80 hover:bg-white/10"
        >
          <item.icon className="h-4 w-4" /> {item.label}
        </Link>
      ))}
      <Link href="/dashboard" className="mt-4 flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-white/50 hover:text-white">
        ← Volver a mi panel
      </Link>
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-surface/40">
      <aside className="hidden w-64 flex-shrink-0 border-r border-border bg-navy md:block">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-6">
          <Link href="/" className="font-semibold text-white">Panamá Inmuebles</Link>
        </div>
        <p className="px-6 py-3 text-xs uppercase tracking-wide text-white/40">Administración</p>
        {nav}
      </aside>
      <div className="min-w-0 flex-1">
        <header className="relative flex h-16 items-center gap-2 bg-navy px-4 text-white md:hidden">
          <PanelMobileNav className="border-white/10 bg-navy py-4">{nav}</PanelMobileNav>
          <span className="text-sm font-medium">Administración</span>
        </header>
        <main className="p-4 md:p-8">{children}</main>
      </div>
    </div>
  );
}
