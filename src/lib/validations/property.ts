import { z } from "zod";
import { PropertyType } from "@prisma/client";

export const propertyIdentificationSchema = z.object({
  fincaNumber: z.string().trim().min(1, "El número de finca es requerido").max(50),
  registryIdentifier: z.string().trim().min(1, "El folio real / identificador registral es requerido").max(50),
  propertyRuc: z.string().trim().max(50).optional().or(z.literal("")),
  propertyNit: z.string().trim().max(50).optional().or(z.literal("")),
  province: z.string().trim().min(1, "La provincia es requerida"),
  district: z.string().trim().min(1, "El distrito es requerido"),
  corregimiento: z.string().trim().min(1, "El corregimiento es requerido"),
  address: z.string().trim().min(1, "La dirección es requerida").max(500),
});

export const propertyCharacteristicsSchema = z.object({
  propertyType: z.enum(["CASA", "APARTAMENTO", "TERRENO", "LOCAL_COMERCIAL", "OFICINA", "OTRO"]),
  landArea: z.coerce.number().positive().optional().nullable(),
  constructionArea: z.coerce.number().positive().optional().nullable(),
  bedrooms: z.coerce.number().int().min(0).optional().nullable(),
  bathrooms: z.coerce.number().int().min(0).optional().nullable(),
  parkingSpaces: z.coerce.number().int().min(0).optional().nullable(),
  storageSpaces: z.coerce.number().int().min(0).optional().nullable(),
  isPH: z.coerce.boolean().default(false),
  phName: z.string().trim().max(200).optional().or(z.literal("")),
});

export const propertyCommercialSchema = z.object({
  title: z.string().trim().min(5, "El título debe tener al menos 5 caracteres").max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  askingPrice: z.coerce.number().positive("El precio debe ser mayor a cero"),
  photos: z.array(z.string()).default([]),
});

export const propertyVisibilitySchema = z.object({
  visibility: z.enum(["PUBLICA", "PRIVADA"]),
});

export const createPropertySchema = propertyIdentificationSchema
  .merge(propertyCharacteristicsSchema)
  .merge(propertyCommercialSchema)
  .merge(propertyVisibilitySchema);

export type CreatePropertyInput = z.infer<typeof createPropertySchema>;

/** Values come straight from the URL, so anything invalid is ignored rather than rejected. */
export const propertyFilterSchema = z.object({
  province: z.string().optional(),
  district: z.string().optional(),
  propertyType: z.enum(PropertyType).optional().catch(undefined),
  minPrice: z.coerce.number().optional().catch(undefined),
  maxPrice: z.coerce.number().optional().catch(undefined),
  minArea: z.coerce.number().optional().catch(undefined),
  maxArea: z.coerce.number().optional().catch(undefined),
  sort: z.enum(["price_asc", "price_desc", "newest"]).default("newest").catch("newest"),
  page: z.coerce.number().int().min(1).max(10_000).default(1).catch(1),
});
