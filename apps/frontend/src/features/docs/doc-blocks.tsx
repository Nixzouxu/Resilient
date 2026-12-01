import type { ReactNode } from "react";

interface DocStepProps {
  number: number;
  title: string;
  children: ReactNode;
}

// Satu langkah panduan: nomor, judul, lalu isinya.
export function DocStep({ number, title, children }: DocStepProps) {
  return (
    <section className="rs-doc-step" aria-labelledby={`langkah-${number}`}>
      <h2 id={`langkah-${number}`}>
        <span className="rs-doc-num" aria-hidden="true">{number}</span>
        {title}
      </h2>
      <div className="rs-doc-body">{children}</div>
    </section>
  );
}

interface CalloutProps {
  title: string;
  tone?: "info" | "warn";
  children: ReactNode;
}

// Kotak catatan. Jenisnya selalu ditulis di judul, tidak hanya lewat warna.
export function Callout({ title, tone = "info", children }: CalloutProps) {
  return (
    <aside className={`rs-doc-callout rs-doc-callout-${tone}`}>
      <p className="rs-doc-callout-title">{title}</p>
      <div>{children}</div>
    </aside>
  );
}