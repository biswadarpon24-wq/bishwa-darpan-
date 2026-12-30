export default function Flash({ ok, error }: { ok?: string; error?: string }) {
  if (!ok && !error) return null;
  return (
    <div
      role={error ? "alert" : "status"}
      className={`mb-4 rounded-md border px-4 py-3 text-sm ${
        error
          ? "border-brand bg-brand/10 text-brand-dark"
          : "border-green-700 bg-green-50 text-green-900"
      }`}
    >
      {error ?? ok}
    </div>
  );
}
