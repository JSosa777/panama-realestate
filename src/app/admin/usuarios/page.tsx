import { prisma } from "@/lib/prisma";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableHeader, TableHead, TableBody, TableRow, TableCell } from "@/components/ui/table";
import { formatDate } from "@/lib/utils";
import { USER_ROLE_LABELS } from "@/lib/constants";
import { toggleUserStatus } from "@/actions/admin-users";

export default async function AdminUsersPage() {
  const users = await prisma.user.findMany({ orderBy: { createdAt: "desc" } });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold text-navy">Usuarios</h1>
      <div className="rounded-lg border border-border bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Correo</TableHead>
              <TableHead>Rol</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Registrado</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium text-navy">{u.name}</TableCell>
                <TableCell className="text-sm text-slate-500">{u.email}</TableCell>
                <TableCell><Badge variant="outline">{USER_ROLE_LABELS[u.role]}</Badge></TableCell>
                <TableCell>
                  <Badge variant={u.status === "ACTIVE" ? "teal" : "red"}>
                    {u.status === "ACTIVE" ? "Activo" : "Inactivo"}
                  </Badge>
                </TableCell>
                <TableCell className="text-xs text-slate-400">{formatDate(u.createdAt)}</TableCell>
                <TableCell>
                  <form action={toggleUserStatus.bind(null, u.id)}>
                    <Button type="submit" size="sm" variant="outline">
                      {u.status === "ACTIVE" ? "Desactivar" : "Activar"}
                    </Button>
                  </form>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
