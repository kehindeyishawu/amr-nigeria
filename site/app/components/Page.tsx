import type { ReactNode } from "react";

export function PageIntro({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="pt-12 pb-10">
      <h1 className="max-w-[24ch] text-4xl font-bold sm:text-5xl">{title}</h1>
      <div className="prose-text mt-5 space-y-4 text-lg">{children}</div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-14 space-y-5">
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {children}
    </section>
  );
}

/** Something the reader must know before trusting a number. */
export function Caution({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="max-w-[75ch] rounded-xl bg-tint px-5 py-4 leading-relaxed">
      <p className="font-semibold">{title}</p>
      <div className="mt-1 space-y-2">{children}</div>
    </div>
  );
}
