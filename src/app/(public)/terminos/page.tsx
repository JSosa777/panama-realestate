export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 prose prose-slate">
      <h1 className="text-3xl font-bold text-navy">Términos y condiciones</h1>
      <p className="mt-4 text-slate-600">
        Esta es una plataforma de demostración (MVP) para la gestión de compraventas inmobiliarias
        en Panamá. El uso de la plataforma no constituye asesoría legal, notarial, tributaria ni
        financiera. Toda la información registral es suministrada por los propios usuarios y se
        encuentra pendiente de verificación oficial ante el Registro Público de Panamá.
      </p>
      <p className="mt-4 text-slate-600">
        La plataforma no recibe, custodia ni transfiere fondos. Cualquier confirmación de abono
        dentro del sistema es un registro administrativo interno, no una operación financiera real.
      </p>
      <p className="mt-4 text-slate-600">
        Los documentos generados (incluyendo la promesa de compraventa) son borradores que
        requieren revisión por un abogado idóneo antes de su firma.
      </p>
    </div>
  );
}
