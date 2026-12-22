import { PrivateTransactionForm } from "./private-transaction-form";

export default function NewPrivateTransactionPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-navy">Iniciar transacción privada</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">
        Úsala para una propiedad que no está publicada en el mercado. Invita a la contraparte con su correo electrónico.
      </p>
      <PrivateTransactionForm />
    </div>
  );
}
