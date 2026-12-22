"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/access";
import { prisma } from "@/lib/prisma";
import { createPropertySchema } from "@/lib/validations/property";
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
    registryIdentifier: formData.get("registryIdentifier"),
    propertyRuc: formData.get("propertyRuc") || "",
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

  const existing = await prisma.property.findUnique({ where: { registryIdentifier: data.registryIdentifier } });
  if (existing) {
    return { success: false, error: "Ya existe una propiedad registrada con este folio real." };
  }

  const property = await prisma.property.create({
    data: {
      ownerUserId: session.user.id,
      fincaNumber: data.fincaNumber,
      registryIdentifier: data.registryIdentifier,
      propertyRuc: data.propertyRuc || null,
      propertyNit: data.propertyNit || null,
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
