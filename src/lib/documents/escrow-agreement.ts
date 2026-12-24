import { Document, Packer } from "docx";
import { clause, documentHeader, formatAmount, signatureTable, warningBox } from "@/lib/documents/shared";
import { ESCROW_AGENT, FUNDS_BUSINESS_DAYS, KYC_BUSINESS_DAYS } from "@/lib/escrow";

export interface EscrowAgreementData {
  reference: string;
  buyerName: string;
  buyerEmail: string;
  sellerName: string;
  sellerEmail: string;
  fincaNumber: string;
  codigoUbicacion: string | null;
  address: string;
  district: string;
  province: string;
  purchasePrice: number;
  amount: number;
  generatedAt: Date;
}

export function buildEscrowAgreementDocx(data: EscrowAgreementData): Promise<Buffer> {
  const finca = `${data.fincaNumber}${data.codigoUbicacion ? `, código de ubicación ${data.codigoUbicacion}` : ""}`;

  const doc = new Document({
    sections: [
      {
        children: [
          ...documentHeader("CONTRATO DE DEPÓSITO EN GARANTÍA (ESCROW)", {
            reference: data.reference,
            generatedAt: data.generatedAt,
          }),
          warningBox(
            `DOCUMENTO BORRADOR — REQUIERE REVISIÓN LEGAL PROFESIONAL. Este documento es generado automáticamente y no constituye asesoría legal. No ha sido revisado ni aceptado por ${ESCROW_AGENT.name} y no obliga a ninguna de las personas mencionadas mientras no lo revise un abogado idóneo y lo firmen todas ellas.`,
          ),

          ...clause(
            "PRIMERA: PARTES",
            `${data.buyerName} (correo: ${data.buyerEmail}), en calidad de COMPRADOR; ${data.sellerName} (correo: ${data.sellerEmail}), en calidad de VENDEDOR; y ${ESCROW_AGENT.name}, con ${ESCROW_AGENT.license}, en calidad de AGENTE FIDUCIARIO.`,
          ),
          ...clause(
            "SEGUNDA: OBJETO",
            `El AGENTE FIDUCIARIO recibirá y conservará los fondos aquí descritos en relación con la promesa de compraventa de referencia ${data.reference}, sobre la finca (folio real) número ${finca}, ubicada en ${data.address}, distrito de ${data.district}, provincia de ${data.province}, con precio pactado de ${formatAmount(data.purchasePrice)}. En cuanto a la forma de entrega del abono, este contrato prevalece sobre lo dispuesto en la promesa.`,
          ),
          ...clause(
            "TERCERA: MONTO Y PLAZO DE LOS FONDOS",
            `El COMPRADOR entregará al AGENTE FIDUCIARIO la suma de ${formatAmount(data.amount)} dentro de los ${FUNDS_BUSINESS_DAYS} días hábiles siguientes a la firma. Si los fondos no se reciben en ese plazo, este contrato y la promesa de compraventa terminan automáticamente, sin responsabilidad para las partes.`,
          ),
          ...clause(
            "CUARTA: ENTREGA DE LA PROMESA",
            "La promesa de compraventa firmada no se entregará a las partes hasta que el AGENTE FIDUCIARIO confirme la recepción de los fondos.",
          ),
          ...clause(
            "QUINTA: CUSTODIA CONDICIONADA A LA DEBIDA DILIGENCIA (KYC)",
            `El AGENTE FIDUCIARIO mantendrá los fondos en una cuenta ómnibus, de forma condicionada, mientras completa la debida diligencia de las partes, que deberá concluir dentro de los ${KYC_BUSINESS_DAYS} días hábiles siguientes a la recepción de los fondos. Si no concluye satisfactoriamente en ese plazo, este contrato y la promesa terminan sin responsabilidad para las partes y el AGENTE FIDUCIARIO devolverá los fondos al COMPRADOR.`,
          ),
          ...clause(
            "SEXTA: LIBERACIÓN DE LOS FONDOS",
            "Completada la debida diligencia, el AGENTE FIDUCIARIO liberará los fondos conforme a la promesa de compraventa y a las instrucciones conjuntas y escritas de las partes, o a la orden de autoridad competente. [Condiciones de liberación, comisiones e impuestos por definir con el AGENTE FIDUCIARIO.]",
          ),
          ...clause(
            "SÉPTIMA: CÓMPUTO DE PLAZOS",
            "Son días hábiles los comprendidos de lunes a viernes, excepto los feriados nacionales de la República de Panamá. El día del hecho que inicia un plazo no se cuenta.",
          ),
          ...clause(
            "OCTAVA: FUNCIÓN DE LA PLATAFORMA",
            "La plataforma no es parte de este contrato, no recibe, custodia ni transfiere fondos y no realiza la debida diligencia. Solo lleva un registro administrativo de los hitos que le son informados.",
          ),

          signatureTable([
            { role: "COMPRADOR", name: data.buyerName },
            { role: "VENDEDOR", name: data.sellerName },
            { role: "AGENTE FIDUCIARIO", name: ESCROW_AGENT.name },
          ]),
        ],
      },
    ],
  });

  return Packer.toBuffer(doc);
}
