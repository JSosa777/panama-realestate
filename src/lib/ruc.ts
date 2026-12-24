/** DGI's e-Tax portal. There is no public API: the lookup is done by hand. */
export const ETAX_URL = "https://etax2.mef.gob.pa/";

/**
 * RUC of a property: finca number, location code and, once somebody has looked it up, the
 * verification digit. DGI publishes no formula for the digit, so it is never computed.
 */
export function assembleRuc(property: {
  fincaNumber: string;
  codigoUbicacion: string | null;
  rucDv?: string | null;
}): string | null {
  if (!property.codigoUbicacion) return null;
  const ruc = `${property.fincaNumber}-${property.codigoUbicacion}`;
  return property.rucDv ? `${ruc} DV ${property.rucDv}` : ruc;
}
