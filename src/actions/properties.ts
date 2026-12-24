"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/secrets";
import { createPropertySchema, propertyTaxDataSchema } from "@/lib/validations/property";
import { logAuditEvent } from "@/lib/audit";

export interface PropertyActionResult {
  success: boolean;
  error?: string;
  propertyId?: string;
}

export async function createProperty(
  _prev: PropertyActionResult | undefined,
  formData: FormData,
): Promise<PropertyActionResult> {
  const session = await requireSession();

  const parsed = createPropertySchema.safeParse({
    fincaNumber: formData.get("fincaNumber"),
    codigoUbicacion: formData.get("codigoUbicacion"),
    propertyNit: formData.get("propertyNit") || "",
    province: formData.get("province"),
    district: formData.get("district"),
    corregimiento: formData.get("corregimiento"),
    address: formData.get("address"),
    propertyType: formData.get("propertyType"),
    landArea: formData.get("landArea") || null,
    constructionArea: formData.get("constructionArea") || null,
    bedrooms: formData.get("bedrooms") || null,
    bathrooms: formData.get("bathrooms") || null,
    parkingSpaces: formData.get("parkingSpaces") || null,
    storageSpaces: formData.get("storageSpaces") || null,
    isPH: formData.get("isPH") === "on",
    phName: formData.get("phName") || "",
    title: formData.get("title"),
    description: formData.get("description") || "",
    askingPrice: formData.get("askingPrice"),
    photos: [],
    visibility: formData.get("visibility") || "PUBLICA",
  });

  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }
  const data = parsed.data;

  const existing = await prisma.property.findUnique({
    where: {
      fincaNumber_codigoUbicacion: { fincaNumber: data.fincaNumber, codigoUbicacion: data.codigoUbicacion },
    },
  });
  if (existing) {
    return { success: false, error: "Ya existe una propiedad registrada con este número de finca y código de ubicación." };
  }

  const property = await prisma.property.create({
    data: {
      ownerUserId: session.user.id,
      fincaNumber: data.fincaNumber,
      codigoUbicacion: data.codigoUbicacion,
      propertyNit: data.propertyNit ? encryptSecret(data.propertyNit) : null,
      province: data.province,
      district: data.district,
      corregimiento: data.corregimiento,
      address: data.address,
      propertyType: data.propertyType,
      landArea: data.landArea ?? null,
      constructionArea: data.constructionArea ?? null,
      bedrooms: data.bedrooms ?? null,
      bathrooms: data.bathrooms ?? null,
      parkingSpaces: data.parkingSpaces ?? null,
      storageSpaces: data.storageSpaces ?? null,
      isPH: data.isPH,
      phName: data.phName || null,
      description: data.description || null,
      listing: {
        create: {
          title: data.title,
          description: data.description || null,
          askingPrice: data.askingPrice,
          visibility: data.visibility,
          status: "PUBLICADA",
        },
      },
    },
  });

  await logAuditEvent({
    actorId: session.user.id,
    action: "PROPERTY_CREATED",
    metadata: { propertyId: property.id, visibility: data.visibility },
  });

  revalidatePath("/dashboard/propiedades");
  revalidatePath("/propiedades");
  redirect("/dashboard/propiedades");
}

/** Tax data belongs to whoever registered the property; administrators help with the lookup. */
async function findTaxProperty(propertyId: string) {
  const session = await requireSession();
  const property = await prisma.property.findUnique({ where: { id: propertyId }, omit: { propertyNit: false } });
  const allowed = property?.ownerUserId === session.user.id || session.user.role === "ADMIN";
  return { session, property: allowed ? property : null };
}

export async function updatePropertyTaxData(
  _prev: PropertyActionResult | undefined,
  formData: FormData,
): Promise<PropertyActionResult> {
  const parsed = propertyTaxDataSchema.safeParse({
    propertyId: formData.get("propertyId"),
    codigoUbicacion: formData.get("codigoUbicacion"),
    rucDv: formData.get("rucDv") || "",
    propertyNit: formData.get("propertyNit") || "",
  });
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  const { propertyId, codigoUbicacion, rucDv, propertyNit } = parsed.data;

  const { session, property } = await findTaxProperty(propertyId);
  if (!property) return { success: false, error: "Propiedad no encontrada." };

  const duplicate = await prisma.property.findFirst({
    where: { fincaNumber: property.fincaNumber, codigoUbicacion, id: { not: property.id } },
  });
  if (duplicate) {
    return { success: false, error: "Ya existe una propiedad registrada con este número de finca y código de ubicación." };
  }

  await prisma.property.update({
    where: { id: property.id },
    data: { codigoUbicacion, rucDv: rucDv || null, ...(propertyNit ? { propertyNit: encryptSecret(propertyNit) } : {}) },
  });
  await logAuditEvent({
    actorId: session.user.id,
    action: "PROPERTY_TAX_DATA_UPDATED",
    metadata: { propertyId, codigoUbicacion, rucDv, nitChanged: !!propertyNit },
  });

  revalidatePath(`/dashboard/propiedades/${propertyId}`);
  return { success: true };
}

/** Every reveal is logged: the NIT gives access to the property's e-Tax account. */
export async function revealPropertyNit(propertyId: string): Promise<{ nit?: string; error?: string }> {
  const { session, property } = await findTaxProperty(propertyId);
  if (!property?.propertyNit) return { error: "No hay un NIT registrado." };

  const nit = decryptSecret(property.propertyNit);
  if (nit === null) return { error: "No se pudo leer el NIT guardado. Regístralo de nuevo." };

  await logAuditEvent({ actorId: session.user.id, action: "PROPERTY_NIT_VIEWED", metadata: { propertyId } });
  return { nit };
}
