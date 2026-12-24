"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PROPERTY_TYPE_LABELS, PROVINCES } from "@/lib/constants";
import { cn } from "@/lib/utils";

const FILTER_KEYS = ["province", "propertyType", "minPrice", "maxPrice", "minArea", "maxArea"];

export function FiltersForm({ current }: { current: Record<string, string | undefined> }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  // Only matters below lg: from there on the panel is always visible.
  const [open, setOpen] = useState(false);
  const activeCount = FILTER_KEYS.filter((key) => current[key]).length;

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value && value !== "all") params.set(key, value);
    else params.delete(key);
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const params = new URLSearchParams(searchParams.toString());
    for (const key of ["minPrice", "maxPrice", "minArea", "maxArea"]) {
      const val = form.get(key) as string;
      if (val) params.set(key, val);
      else params.delete(key);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
    setOpen(false);
  }

  return (
    <div>
      <Button
        type="button"
        variant="outline"
        className="w-full justify-between lg:hidden"
        aria-expanded={open}
        aria-controls="listing-filters"
        onClick={() => setOpen((o) => !o)}
      >
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4" /> Filtros{activeCount > 0 && ` (${activeCount})`}
        </span>
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
      </Button>

      <div
        id="listing-filters"
        className={cn("mt-3 space-y-5 rounded-lg border border-border bg-white p-5 lg:mt-0 lg:block", !open && "hidden")}
      >
        <div className="space-y-1.5">
          <Label>Provincia</Label>
          <Select defaultValue={current.province ?? "all"} onValueChange={(v) => updateParam("province", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {PROVINCES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Tipo de propiedad</Label>
          <Select defaultValue={current.propertyType ?? "all"} onValueChange={(v) => updateParam("propertyType", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {Object.entries(PROPERTY_TYPE_LABELS).map(([k, label]) => (
                <SelectItem key={k} value={k}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label>Precio (USD)</Label>
            <div className="flex gap-2">
              <Input name="minPrice" type="number" placeholder="Mín" defaultValue={current.minPrice} />
              <Input name="maxPrice" type="number" placeholder="Máx" defaultValue={current.maxPrice} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Área (m²)</Label>
            <div className="flex gap-2">
              <Input name="minArea" type="number" placeholder="Mín" defaultValue={current.minArea} />
              <Input name="maxArea" type="number" placeholder="Máx" defaultValue={current.maxArea} />
            </div>
          </div>
          <Button type="submit" className="w-full" size="sm">Aplicar filtros</Button>
        </form>

        <div className="space-y-1.5">
          <Label>Ordenar por</Label>
          <Select defaultValue={current.sort ?? "newest"} onValueChange={(v) => updateParam("sort", v)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Más recientes</SelectItem>
              <SelectItem value="price_asc">Precio: menor a mayor</SelectItem>
              <SelectItem value="price_desc">Precio: mayor a menor</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
