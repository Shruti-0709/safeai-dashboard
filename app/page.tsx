import { Dashboard } from '../components/dashboard/dashboard';

export default function Page() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <header className="mb-6">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Service health
        </h1>
        <p className="mt-2 text-slate-600">
          Review reliability across your services.
        </p>
      </header>
      <Dashboard />
    </main>
  );
}
