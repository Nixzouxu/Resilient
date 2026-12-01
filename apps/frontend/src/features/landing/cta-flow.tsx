import type { CSSProperties } from "react";
import "./cta-flow.css";

interface FlowStep {
  title: string;
  text: string;
  tone: "bad" | "accent" | "ok";
}

// Keempat langkah ini adalah kejadian nyata di produk (sudah terbukti saat uji
// matikan dan hidupkan layanan), bukan data contoh.
const STEPS: FlowStep[] = [
  { title: "Gagal dicek 3 kali berturut-turut", text: "Agent memeriksa layanan Anda tiap beberapa detik.", tone: "bad" },
  { title: "Status berubah menjadi bermasalah", text: "Langsung tampil di dasbor dan tercatat di log.", tone: "bad" },
  { title: "Satu pesan masuk ke Telegram", text: "Tidak ada pesan berulang selama gangguan berlanjut.", tone: "accent" },
  { title: "Layanan pulih, satu pesan lagi", text: "Status kembali sehat dan ikut tercatat.", tone: "ok" },
];

// Pengganti panel dekoratif kosong di kartu ajakan. Menjelaskan kalimat
// "Anda akan tahu lebih dulu" lewat urutan kejadian saat layanan mati.
export function CtaFlow() {
  return (
    <div className="rs-flow" role="group" aria-labelledby="rs-flow-title">
      <p id="rs-flow-title" className="rs-flow-title">Begini cara Anda tahu lebih dulu</p>
      <ol className="rs-flow-list">
        {STEPS.map((step, index) => (
          <li
            key={step.title}
            className={`rs-flow-step rs-flow-${step.tone}`}
            style={{ "--i": index } as CSSProperties}
          >
            <span className="rs-flow-dot" aria-hidden="true" />
            <div>
              <strong>{step.title}</strong>
              <span>{step.text}</span>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}