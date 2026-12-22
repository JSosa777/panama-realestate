export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 prose prose-slate">
      <h1 className="text-3xl font-bold text-navy">Política de privacidad</h1>
      <p className="mt-4 text-slate-600">
        Esta plataforma de demostración almacena los datos que proporcionas (perfil, propiedades,
        documentos y datos de transacciones) en una base de datos privada, utilizada únicamente
        para fines de esta demostración. Los documentos cargados son privados y solo accesibles
        por las partes autorizadas de cada transacción y por administradores.
      </p>
      <p className="mt-4 text-slate-600">
        No se comparte información con terceros. Esta es una versión de demostración y no debe
        usarse para transacciones reales con datos personales sensibles o información confidencial.
      </p>
    </div>
  );
}
