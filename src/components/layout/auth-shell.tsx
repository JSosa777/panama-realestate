import { Building2, FileText, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const POINTS = [
  { icon: Building2, text: "Publica una propiedad o encuentra la próxima." },
  { icon: FileText, text: "Reúne documentos, promesa y fechas de cierre en un solo lugar." },
  { icon: ShieldCheck, text: "Tus documentos son privados: solo los ven las partes y los administradores." },
];

/** Sign-in and sign-up: the form beside a branded panel, which small screens leave out. */
export function AuthShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid min-h-[70vh] w-full max-w-5xl items-center gap-12 px-4 py-12 sm:px-6 lg:grid-cols-2">
      <div className="hidden self-stretch rounded-lg bg-gradient-to-br from-navy to-navy-light p-10 text-white lg:flex lg:flex-col lg:justify-center">
        <p className="text-2xl font-bold text-balance">Tu compraventa en Panamá, de principio a fin.</p>
        <ul className="mt-8 space-y-5">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 text-sm text-white/80">
              <Icon className="h-5 w-5 flex-shrink-0 text-white" aria-hidden /> {text}
            </li>
          ))}
        </ul>
      </div>
      <Card className="mx-auto w-full max-w-md">
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
