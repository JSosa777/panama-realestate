import "dotenv/config";
import { PrismaClient, type PropertyType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { closingDateFromCpp, projectedClosingDate } from "../src/lib/closing";
import { panamaDay, parseDateOnly, parsePanamaDateTime } from "../src/lib/dates";
import { addPanamaBusinessDays } from "../src/lib/holidays";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DEMO_PASSWORD = "Demo1234!";

/** Illustrative stock photos (Unsplash License: free use, no attribution required). */
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?w=1600&q=80&fm=jpg&fit=max`;

async function upsertUser(email: string, name: string, role: "ADMIN" | "BUYER" | "SELLER") {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  return prisma.user.upsert({
    where: { email },
    update: {},
    create: { email, name, passwordHash, role },
  });
}

async function main() {
  console.log("Sembrando datos de demostración (ficticios, no representan transacciones reales)...");

  const admin = await upsertUser("admin@demo.panama-inmuebles.local", "Ana Administradora", "ADMIN");
  const buyer1 = await upsertUser("comprador1@demo.panama-inmuebles.local", "Carlos Comprador", "BUYER");
  const buyer2 = await upsertUser("comprador2@demo.panama-inmuebles.local", "Camila Compradora", "BUYER");
  const seller1 = await upsertUser("vendedor1@demo.panama-inmuebles.local", "Sofía Vendedora", "SELLER");
  const seller2 = await upsertUser("vendedor2@demo.panama-inmuebles.local", "Vendedores Istmo S.A. (Rep: Roberto Vendedor)", "SELLER");

  type SeedListing = {
    owner: string;
    fincaNumber: string;
    /** Fictitious, like the rest of the demo data. */
    codigoUbicacion: string;
    province: string;
    district: string;
    corregimiento: string;
    address: string;
    propertyType: PropertyType;
    landArea?: number;
    constructionArea?: number;
    bedrooms?: number;
    bathrooms?: number;
    parkingSpaces?: number;
    isPH?: boolean;
    phName?: string;
    title: string;
    description: string;
    askingPrice: number;
    photos: string[];
  };

  const listingsData: SeedListing[] = [
    {
      owner: seller1.id,
      fincaNumber: "100234",
      codigoUbicacion: "8001",
      province: "Panamá",
      district: "Panamá",
      corregimiento: "Bella Vista",
      address: "Calle 50, Edificio Costa del Este, PH Torre Azul, Apto 12B",
      propertyType: "APARTAMENTO",
      constructionArea: 145,
      bedrooms: 3,
      bathrooms: 2,
      parkingSpaces: 2,
      isPH: true,
      phName: "PH Torre Azul",
      title: "[DEMO] Apartamento moderno en Bella Vista con vista a la ciudad",
      description: "Apartamento de 3 recámaras en propiedad horizontal, remodelado, con dos puestos de estacionamiento. Dato de demostración.",
      askingPrice: 285000,
      photos: [
        unsplash("1560448204-e02f11c3d0e2"),
        unsplash("1484154218962-a197022b5858"),
        unsplash("1522708323590-d24dbb6b0267"),
        unsplash("1545324418-cc1a3fa10c00"),
      ],
    },
    {
      owner: seller1.id,
      fincaNumber: "100987",
      codigoUbicacion: "8002",
      province: "Panamá Oeste",
      district: "Arraiján",
      corregimiento: "Vista Alegre",
      address: "Urbanización Vista Alegre, Calle 3ra, Casa 22",
      propertyType: "CASA",
      landArea: 300,
      constructionArea: 180,
      bedrooms: 4,
      bathrooms: 3,
      parkingSpaces: 2,
      title: "[DEMO] Casa familiar en Arraiján con amplio jardín",
      description: "Casa de dos plantas en urbanización residencial cerrada, cuatro recámaras y patio amplio. Dato de demostración.",
      askingPrice: 165000,
      photos: [
        unsplash("1583608205776-bfd35f0d9f83"),
        unsplash("1586023492125-27b2c045efd7"),
        unsplash("1556911220-bff31c812dba"),
      ],
    },
    {
      owner: seller2.id,
      fincaNumber: "200456",
      codigoUbicacion: "8003",
      province: "Panamá",
      district: "San Miguelito",
      corregimiento: "Belisario Porras",
      address: "Av. principal, Local 5, Plaza Comercial Norte",
      propertyType: "LOCAL_COMERCIAL",
      constructionArea: 90,
      title: "[DEMO] Local comercial en plaza de alto tráfico",
      description: "Local comercial en esquina, ideal para negocio de atención al público. Propiedad de vendedor corporativo. Dato de demostración.",
      askingPrice: 220000,
      photos: [
        unsplash("1441986300917-64674bd600d8"),
        unsplash("1567401893414-76b7b1e5a7a5"),
      ],
    },
    {
      owner: seller2.id,
      fincaNumber: "200789",
      codigoUbicacion: "4001",
      province: "Chiriquí",
      district: "David",
      corregimiento: "David",
      address: "Urbanización Los Andes, Oficina 301",
      propertyType: "OFICINA",
      constructionArea: 60,
      title: "[DEMO] Oficina equipada en David, Chiriquí",
      description: "Oficina en edificio corporativo, lista para ocupar, con recepción compartida. Dato de demostración.",
      askingPrice: 95000,
      photos: [
        unsplash("1497366811353-6870744d04b2"),
        unsplash("1497366216548-37526070297c"),
        unsplash("1524758631624-e2822e304c36"),
      ],
    },
    {
      owner: seller1.id,
      fincaNumber: "100555",
      codigoUbicacion: "2001",
      province: "Coclé",
      district: "Antón",
      corregimiento: "El Chirú",
      address: "Carretera nacional, km 103, finca rústica",
      propertyType: "TERRENO",
      landArea: 5000,
      title: "[DEMO] Terreno rústico cerca de la costa",
      description: "Terreno de 5,000 m² apto para proyecto residencial o agrícola. Dato de demostración.",
      askingPrice: 75000,
      photos: [
        unsplash("1500382017468-9049fed747ef"),
        unsplash("1507525428034-b723cf961d3e"),
      ],
    },
    {
      owner: seller2.id,
      fincaNumber: "200321",
      codigoUbicacion: "8004",
      province: "Panamá",
      district: "Panamá",
      corregimiento: "Parque Lefevre",
      address: "Calle 2da, Casa 15B",
      propertyType: "CASA",
      landArea: 220,
      constructionArea: 160,
      bedrooms: 3,
      bathrooms: 2,
      parkingSpaces: 1,
      title: "[DEMO] Casa de una planta en Parque Lefevre",
      description: "Casa de una sola planta, tres recámaras, cercana a vías principales. Dato de demostración.",
      askingPrice: 145000,
      photos: [
        unsplash("1512917774080-9991f1c4c750"),
        unsplash("1502672260266-1c1ef2d93688"),
      ],
    },
  ];

  const createdProperties = [];
  for (const l of listingsData) {
    const property = await prisma.property.upsert({
      where: { fincaNumber_codigoUbicacion: { fincaNumber: l.fincaNumber, codigoUbicacion: l.codigoUbicacion } },
      update: { photos: l.photos },
      create: {
        ownerUserId: l.owner,
        fincaNumber: l.fincaNumber,
        codigoUbicacion: l.codigoUbicacion,
        province: l.province,
        district: l.district,
        corregimiento: l.corregimiento,
        address: l.address,
        propertyType: l.propertyType,
        landArea: l.landArea,
        constructionArea: l.constructionArea,
        bedrooms: l.bedrooms,
        bathrooms: l.bathrooms,
        parkingSpaces: l.parkingSpaces,
        isPH: l.isPH ?? false,
        phName: l.phName,
        isCorporateSeller: l.owner === seller2.id,
        description: l.description,
        photos: l.photos,
      },
    });

    await prisma.listing.upsert({
      where: { propertyId: property.id },
      update: {},
      create: {
        propertyId: property.id,
        title: l.title,
        description: l.description,
        askingPrice: l.askingPrice,
        visibility: "PUBLICA",
        status: "PUBLICADA",
      },
    });

    createdProperties.push(property);
  }

  // Private (unlisted) property, used for one private transaction.
  const privateProperty = await prisma.property.upsert({
    where: { fincaNumber_codigoUbicacion: { fincaNumber: "900111", codigoUbicacion: "9001" } },
    update: {},
    create: {
      ownerUserId: seller1.id,
      fincaNumber: "900111",
      codigoUbicacion: "9001",
      province: "Veraguas",
      district: "Santiago",
      corregimiento: "Santiago",
      address: "Residencial Las Lomas, Casa 8",
      propertyType: "CASA",
      landArea: 280,
      constructionArea: 150,
      bedrooms: 3,
      bathrooms: 2,
      parkingSpaces: 2,
      isEncumbered: true,
      description: "[DEMO] Propiedad privada (no listada públicamente), con hipoteca vigente pendiente de cancelación.",
    },
  });

  // --- Transactions -------------------------------------------------------

  const phProperty = createdProperties[0]; // PH apartment
  const houseProperty = createdProperties[1]; // individual seller's house
  const corporateProperty = createdProperties[2]; // corporate seller property

  async function ensureTransaction(params: {
    reference: string;
    propertyId: string;
    buyerId: string;
    sellerId: string;
    purchasePrice: number;
    status: Parameters<typeof prisma.transaction.upsert>[0]["create"]["status"];
    requiresPH?: boolean;
    requiresCorporate?: boolean;
    requiresMortgageCancellation?: boolean;
    requiresBankApproval?: boolean;
  }) {
    const depositPercentage = 10;
    const depositAmount = (params.purchasePrice * depositPercentage) / 100;
    return prisma.transaction.upsert({
      where: { reference: params.reference },
      update: {},
      create: {
        reference: params.reference,
        propertyId: params.propertyId,
        buyerId: params.buyerId,
        sellerId: params.sellerId,
        purchasePrice: params.purchasePrice,
        depositPercentage,
        depositAmount,
        cppDeadlineDays: 90,
        expectedClosingDate: projectedClosingDate(new Date(), 90),
        status: params.status,
        requiresPH: params.requiresPH ?? false,
        requiresCorporate: params.requiresCorporate ?? false,
        requiresMortgageCancellation: params.requiresMortgageCancellation ?? false,
        requiresBankApproval: params.requiresBankApproval ?? false,
      },
    });
  }

  const tx1 = await ensureTransaction({
    reference: "TX-DEMO-0001",
    propertyId: phProperty.id,
    buyerId: buyer1.id,
    sellerId: seller1.id,
    purchasePrice: 285000,
    status: "DOCUMENTS_PENDING",
    requiresPH: true,
  });

  const tx2 = await ensureTransaction({
    reference: "TX-DEMO-0002",
    propertyId: houseProperty.id,
    buyerId: buyer2.id,
    sellerId: seller1.id,
    purchasePrice: 165000,
    status: "CONTRACT_DRAFT",
  });

  const tx3 = await ensureTransaction({
    reference: "TX-DEMO-0003",
    propertyId: corporateProperty.id,
    buyerId: buyer1.id,
    sellerId: seller2.id,
    purchasePrice: 220000,
    status: "DEPOSIT_PENDING",
    requiresCorporate: true,
  });

  const tx4 = await ensureTransaction({
    reference: "TX-DEMO-0004",
    propertyId: privateProperty.id,
    buyerId: buyer2.id,
    sellerId: seller1.id,
    purchasePrice: 198000,
    status: "INFORMATION_PENDING",
    requiresMortgageCancellation: true,
  });

  // Show the closing workflow in action on the corporate-seller transaction.
  if (!(await prisma.notaryAppointment.findUnique({ where: { transactionId: tx3.id } }))) {
    const cppDeliveredAt = parseDateOnly(panamaDay());
    const signingDay = panamaDay(addPanamaBusinessDays(cppDeliveredAt, 7));
    await prisma.transaction.update({
      where: { id: tx3.id },
      data: {
        cppDeliveredAt,
        expectedClosingDate: closingDateFromCpp(cppDeliveredAt),
        representativeId: admin.id,
        notaryAppointment: {
          create: {
            scheduledAt: parsePanamaDateTime(`${signingDay}T10:00`),
            notaryName: "Notaría de demostración",
            address: "Calle 50, Ciudad de Panamá",
            notes: "Cita ficticia de demostración. Llegar 15 minutos antes con cédula vigente.",
          },
        },
      },
    });
  }

  // Seed a few tasks and a notification per demo transaction for a populated dashboard.
  for (const [tx, title] of [
    [tx1, "Cargar certificado de propiedad horizontal"],
    [tx2, "Revisar borrador de promesa de compraventa"],
    [tx3, "Confirmar abono reportado por el comprador"],
    [tx4, "Confirmar características de la transacción (hipoteca)"],
  ] as const) {
    // Keep re-runs from piling up duplicate tasks and notifications.
    if (await prisma.transactionTask.findFirst({ where: { transactionId: tx.id, title } })) continue;
    await prisma.transactionTask.create({
      data: {
        transactionId: tx.id,
        title,
        assignedTo: admin.id,
        priority: "MEDIA",
        status: "PENDIENTE",
        stage: 3,
      },
    });
    await prisma.notification.create({
      data: {
        userId: tx.buyerId,
        transactionId: tx.id,
        title: "Actualización de transacción",
        message: `La transacción ${tx.reference} tiene una nueva tarea pendiente: ${title}`,
      },
    });
  }

  console.log("Listo. Credenciales de demostración:");
  console.log(`  admin:      ${admin.email} / ${DEMO_PASSWORD}`);
  console.log(`  comprador1: ${buyer1.email} / ${DEMO_PASSWORD}`);
  console.log(`  comprador2: ${buyer2.email} / ${DEMO_PASSWORD}`);
  console.log(`  vendedor1:  ${seller1.email} / ${DEMO_PASSWORD}`);
  console.log(`  vendedor2:  ${seller2.email} / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
