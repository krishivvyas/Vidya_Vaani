import { VivaApp } from "@/components/VivaApp";

export default function HomePage() {
  return (
    <main id="main-content" className="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 py-8" tabIndex={-1}>
      <header className="text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Vidya<span className="text-brand-600">Vaani</span>
        </h1>
        <p className="mt-1 text-slate-600">Viva practice in your mother tongue + English. Bolo, samjhao, score karo.</p>
      </header>
      <VivaApp />
    </main>
  );
}
