import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

export default async function ProfilePage() {
  const session = await requireSession();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: session.user.id } });

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Mi perfil</h1>
      <Card>
        <CardHeader><CardTitle>Información de la cuenta</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-slate-500">Nombre</span>
            <span className="font-medium text-navy">{user.name}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-slate-500">Correo electrónico</span>
            <span className="font-medium text-navy">{user.email}</span>
          </div>
          <div className="flex justify-between border-b border-border pb-2">
            <span className="text-slate-500">Rol</span>
            <Badge variant="outline">{user.role}</Badge>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">Miembro desde</span>
            <span className="font-medium text-navy">{formatDate(user.createdAt)}</span>
          </div>
        </CardContent>
      </Card>
      <p className="text-xs text-slate-400">
        Esta es una versión de demostración. La edición de perfil no está disponible en este MVP.
      </p>
    </div>
  );
}
