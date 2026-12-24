import { prisma } from "@/lib/prisma";
import { DEMO_EMAIL_DOMAIN } from "@/lib/constants";
import type { Prisma, PropertyType } from "@prisma/client";

const WITH_PROPERTY = {
  property: { include: { owner: { select: { email: true } } }, omit: { propertyNit: true } },
} satisfies Prisma.ListingInclude;

type ListingRow = Prisma.ListingGetPayload<{ include: typeof WITH_PROPERTY }>;

/** Listings of demo accounts are fictitious and labelled as such. The owner's email goes no further. */
function toPublicListing({ property: { owner, ...property }, ...listing }: ListingRow) {
  return { ...listing, property, isDemo: owner.email.endsWith(DEMO_EMAIL_DOMAIN) };
}

export type PublicListing = ReturnType<typeof toPublicListing>;

export async function getFeaturedListings(limit: number, { withPhotos = false } = {}) {
  const listings = await prisma.listing.findMany({
    where: {
      visibility: "PUBLICA",
      status: "PUBLICADA",
      ...(withPhotos ? { property: { photos: { isEmpty: false } } } : {}),
    },
    include: WITH_PROPERTY,
    orderBy: { createdAt: "desc" },
    take: limit,
  });
  return listings.map(toPublicListing);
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
      include: WITH_PROPERTY,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.listing.count({ where }),
  ]);

  return {
    listings: listings.map(toPublicListing),
    total,
    pageSize: PAGE_SIZE,
    page,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

export async function getListingDetail(listingId: string) {
  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    include: WITH_PROPERTY,
  });
  return listing && toPublicListing(listing);
}
