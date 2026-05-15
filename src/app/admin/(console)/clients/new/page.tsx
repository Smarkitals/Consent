import { NewClientForm } from "./new-client-form";

export const metadata = { title: "New client — Smarkitals Consent" };

export default function NewClientPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Client management</h1>
        <p className="mt-1 text-sm text-slate-600">Add a taxpayer record for ITR filing consent workflows.</p>
      </div>
      <NewClientForm />
    </div>
  );
}
