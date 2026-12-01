"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface CodeBlockProps {
  code: string;
  label?: string;
}

// Blok perintah dengan tombol salin. Teks panjang bergulir di dalam kotaknya sendiri,
// jadi halaman tidak ikut melebar di layar ponsel.
export function CodeBlock({ code, label }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Salin gagal (misalnya izin ditolak): pengguna masih bisa memilih teksnya manual.
    }
  };

  return (
    <div className="rs-doc-code">
      <div className="rs-doc-code-bar">
        <span>{label ?? "Perintah"}</span>
        <button type="button" onClick={handleCopy} className="rs-doc-copy">
          {copied ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
          {copied ? "Tersalin" : "Salin"}
        </button>
      </div>
      <pre tabIndex={0}><code>{code}</code></pre>
    </div>
  );
}