import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  AlignmentType,
  Table,
  TableRow,
  TableCell,
  WidthType,
  BorderStyle,
} from "docx";
import { formatDate, formatUSD } from "@/lib/utils";

export interface PromiseAgreementData {
  reference: string;
  version: number;
  buyerName: string;
  buyerEmail: string;
  sellerName: string;
  sellerEmail: string;
  fincaNumber: string;
  codigoUbicacion: string | null;
  province: string;
  district: string;
  corregimiento: string;
  address: string;
  purchasePrice: number;
  depositPercentage: number;
  depositAmount: number;
  depositDeadline: Date | null;
  closingDeadline: Date;
  cppDeadline: Date;
  requiresPH: boolean;
  requiresCorporate: boolean;
  requiresMortgageCancellation: boolean;
  requiresBankApproval: boolean;
  observations?: string;
  generatedAt: Date;
}

function clause(title: string, body: string) {
  return [
    new Paragraph({
      spacing: { before: 240, after: 80 },
      children: [new TextRun({ text: title, bold: true })],
    }),
    new Paragraph({ text: body, spacing: { after: 120 } }),
  ];
}

export function buildPromiseAgreementDocx(data: PromiseAgreementData): Promise<Buffer> {
  const obligations: string[] = [
    "Presentar paz y salvo municipal del impuesto de inmueble sobre la finca objeto de esta promesa.",
    "Presentar paz y salvo de IDAAN vigente al momento del cierre.",
    "Entregar la Carta Promesa de Pago (CPP) dentro del plazo acordado.",
  ];
  if (data.requiresPH) obligations.push("Presentar certificado de propiedad horizontal vigente del inmueble.");
  if (data.requiresCorporate)
    obligations.push("Presentar registro corporativo, resolución y evidencia de representación legal del vendedor, por tratarse de un vendedor de naturaleza corporativa.");
  if (data.requiresMortgageCancellation)
    obligations.push("Gestionar y presentar evidencia de cancelación de hipoteca o gravamen existente sobre la finca antes de la inscripción de la escritura pública.");
  if (data.requiresBankApproval)
    obligations.push("Presentar evidencia de aprobación de financiamiento bancario del comprador.");

  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({ text: "PROMESA DE COMPRAVENTA", bold: true, size: 32 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 60 },
            children: [
              new TextRun({ text: "República de Panamá", italics: true, size: 22 }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: `Referencia: ${data.reference}  ·  Versión ${data.version}  ·  Generado el ${formatDate(data.generatedAt)}`,
                size: 18,
                color: "666666",
              }),
            ],
          }),
          new Paragraph({
            shading: { fill: "FEF3E2" },
            spacing: { after: 300 },
            children: [
              new TextRun({
                text: "DOCUMENTO BORRADOR — REQUIERE REVISIÓN LEGAL PROFESIONAL. Este documento es generado automáticamente a partir de información suministrada por las partes y no constituye asesoría legal. Debe ser revisado por un abogado idóneo antes de su firma.",
                bold: true,
                size: 18,
              }),
            ],
          }),

          ...clause(
            "PRIMERA: PARTES",
            `Entre ${data.sellerName} (correo: ${data.sellerEmail}), en calidad de VENDEDOR, y ${data.buyerName} (correo: ${data.buyerEmail}), en calidad de COMPRADOR, se celebra la presente promesa de compraventa sobre el inmueble identificado en la cláusula segunda.`,
          ),

          ...clause(
            "SEGUNDA: IDENTIFICACIÓN DEL INMUEBLE",
            `Finca (folio real) número ${data.fincaNumber}${data.codigoUbicacion ? `, código de ubicación ${data.codigoUbicacion}` : ""}, ubicada en ${data.address}, corregimiento de ${data.corregimiento}, distrito de ${data.district}, provincia de ${data.province}, República de Panamá. La información registral fue suministrada por las partes y se encuentra pendiente de verificación ante el Registro Público.`,
          ),

          ...clause(
            "TERCERA: PRECIO DE VENTA",
            `El precio pactado de venta del inmueble es de ${formatUSD(data.purchasePrice)}, pagadero en los términos que las partes acuerden en esta promesa.`,
          ),

          ...clause(
            "CUARTA: ARRAS / ABONO",
            `El COMPRADOR entregará al VENDEDOR, en concepto de arras sujetas a revisión legal, la suma de ${formatUSD(data.depositAmount)}, equivalente al ${data.depositPercentage}% del precio de venta, a más tardar el ${formatDate(data.depositDeadline)}. Esta plataforma no recibe ni custodia fondos; la confirmación del abono es únicamente un registro administrativo basado en la evidencia aportada por las partes.`,
          ),

          ...clause(
            "QUINTA: CARTA PROMESA DE PAGO (CPP) Y FECHA DE CIERRE",
            `La Carta Promesa de Pago (CPP) deberá entregarse a más tardar el ${formatDate(data.cppDeadline)}. Entregada la CPP, se pagarán los impuestos de la operación y las partes comparecerán ante notario público para firmar la escritura dentro de los diez (10) días hábiles siguientes. De entregarse la CPP en su fecha límite, el cierre se estima para el ${formatDate(data.closingDeadline)}. El VENDEDOR deberá llevar a la firma los originales de los documentos requeridos.`,
          ),

          new Paragraph({
            spacing: { before: 240, after: 80 },
            children: [new TextRun({ text: "SEXTA: OBLIGACIONES DOCUMENTALES", bold: true })],
          }),
          ...obligations.map(
            (o) =>
              new Paragraph({
                bullet: { level: 0 },
                text: o,
                spacing: { after: 60 },
              }),
          ),

          ...clause(
            "SÉPTIMA: OBSERVACIONES",
            data.observations?.trim() ? data.observations : "Sin observaciones adicionales registradas.",
          ),

          ...clause(
            "OCTAVA: NATURALEZA DEL DOCUMENTO",
            "El presente documento es un borrador generado a partir de información suministrada por las partes dentro de la plataforma. No sustituye la revisión de un abogado idóneo en Panamá, ni implica verificación registral, notarial, tributaria o bancaria alguna. Las partes reconocen que los plazos y porcentajes aquí indicados son de naturaleza comercial y están sujetos a negociación y revisión legal antes de su firma.",
          ),

          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
              left: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
              right: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
              insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
              insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" },
            },
            rows: [
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "VENDEDOR", bold: true })] })] , margins: { top: 120, bottom: 360, left: 120, right: 120 }}),
                  new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "COMPRADOR", bold: true })] })] , margins: { top: 120, bottom: 360, left: 120, right: 120 }}),
                ],
              }),
              new TableRow({
                children: [
                  new TableCell({ children: [new Paragraph(`Nombre: ${data.sellerName}`)], margins: { top: 120, bottom: 120, left: 120, right: 120 } }),
                  new TableCell({ children: [new Paragraph(`Nombre: ${data.buyerName}`)], margins: { top: 120, bottom: 120, left: 120, right: 120 } }),
                ],
              }),
            ],
          }),
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}
