import {
  AlignmentType,
  BorderStyle,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { formatDate } from "@/lib/utils";

/** Unlike formatUSD, keeps the cents: a contract must state the exact amount. */
export function formatAmount(value: number): string {
  return `USD ${new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)}`;
}

export function clause(title: string, body: string) {
  return [
    new Paragraph({
      spacing: { before: 240, after: 80 },
      children: [new TextRun({ text: title, bold: true })],
    }),
    new Paragraph({ text: body, spacing: { after: 120 } }),
  ];
}

export function documentHeader(title: string, meta: { reference: string; detail?: string; generatedAt: Date }) {
  const details = [`Referencia: ${meta.reference}`, meta.detail, `Generado el ${formatDate(meta.generatedAt)}`];
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: title, bold: true, size: 32 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [new TextRun({ text: "República de Panamá", italics: true, size: 22 })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 300 },
      children: [new TextRun({ text: details.filter(Boolean).join("  ·  "), size: 18, color: "666666" })],
    }),
  ];
}

export function warningBox(text: string) {
  return new Paragraph({
    shading: { fill: "FEF3E2" },
    spacing: { after: 300 },
    children: [new TextRun({ text, bold: true, size: 18 })],
  });
}

export function signatureTable(signers: { role: string; name: string }[]) {
  const line = { style: BorderStyle.SINGLE, size: 1, color: "CCCCCC" };
  const cell = (child: Paragraph, bottom: number) =>
    new TableCell({ children: [child], margins: { top: 120, bottom, left: 120, right: 120 } });
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: { top: line, bottom: line, left: line, right: line, insideHorizontal: line, insideVertical: line },
    rows: [
      new TableRow({
        children: signers.map((s) => cell(new Paragraph({ children: [new TextRun({ text: s.role, bold: true })] }), 360)),
      }),
      new TableRow({ children: signers.map((s) => cell(new Paragraph(`Nombre: ${s.name}`), 120)) }),
    ],
  });
}
