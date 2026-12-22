import { PropertyWizard } from "./property-wizard";

export default function NewPropertyPage() {
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-navy mb-6">Registrar nueva propiedad</h1>
      <PropertyWizard />
    </div>
  );
}
