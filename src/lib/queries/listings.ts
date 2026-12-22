import { prisma } from "@/lib/prisma";
import type { Prisma, PropertyType } from "@prisma/client";

export async function getFeaturedListings(limit = 6) {
  return prisma.listing.findMany({
    where: { visibility: "PUBLICA", status: "PUBLICADA" },
    include: { property: true },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export interface ListingFilters {
  province?: string;
  district?: string;
  propertyType?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  sort?: "price_asc" | "price_desc" | "newest";
  page?: number;
}

const PAGE_SIZE = 9;

export async function searchListings(filters: ListingFilters) {
  const where: Prisma.ListingWhereInput = {
    visibility: "PUBLICA",
    status: "PUBLICADA",
  };

  const propertyWhere: Prisma.PropertyWhereInput = {};
  if (filters.province) propertyWhere.province = filters.province;
  if (filters.district) propertyWhere.district = filters.district;
  if (filters.propertyType) propertyWhere.propertyType = filters.propertyType as PropertyType;
  if (filters.minArea || filters.maxArea) {
    propertyWhere.landArea = {
      ...(filters.minArea ? { gte: filters.minArea } : {}),
      ...(filters.maxArea ? { lte: filters.maxArea } : {}),
    };
  }
  if (Object.keys(propertyWhere).length > 0) where.property = { is: propertyWhere };

  if (filters.minPrice || filters.maxPrice) {
    where.askingPrice = {
      ...(filters.minPrice ? { gte: filters.minPrice } : {}),
      ...(filters.maxPrice ? { lte: filters.maxPrice } : {}),
    };
  }

  const orderBy: Prisma.ListingOrderByWithRelationInput =
    filters.sort === "price_asc"
      ? { askingPrice: "asc" }
      : filters.sort === "price_desc"
        ? { askingPrice: "desc" }
        : { createdAt: "desc" };

  const page = filters.page ?? 1;

  const [listings, total] = await Promise.all([
    prisma.listing.findMany({
      where,
      include: { property: true },
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.listing.count({ where }),
  ]);

  return { listings, total, pageSize: PAGE_SIZE, page, totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

export async function getListingDetail(listingId: string) {
  return prisma.listing.findUnique({
    where: { id: listingId },
    include: { property: { include: { owner: true } } },
  });
}
