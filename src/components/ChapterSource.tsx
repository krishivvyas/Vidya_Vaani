"use client";
import { useState } from "react";
import { SAMPLE_CHAPTERS } from "@/data/samples";

export function ChapterSource({ onSample, onFile }: { onSample: (id: string) => void; onFile: (file: File) => void }) {
  const [file, setFile] = useState<File | null>(null);
  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (file) onFile(file);
        }}
      >
        <label htmlFor="chapter-file" className="font-medium">
          Upload chapter (PDF or photo) <span aria-hidden="true" className="text-red-600">*</span>
        </label>
        <input
          id="chapter-file"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,image/*,text/plain"
          required
          aria-required="true"
          aria-describedby="chapter-help"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="rounded-lg border border-slate-300 p-2 file:mr-3 file:rounded-md file:border-0 file:bg-brand-100 file:px-3 file:py-1"
        />
        <p id="chapter-help" className="text-xs text-slate-500">PDFs are read directly; photos use OCR. Max 8 MB.</p>
        <button type="submit" disabled={!file} className="self-start rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50">
          Start viva with my chapter
        </button>
      </form>
      <SampleList onSample={onSample} />
    </div>
  );
}

function SampleList({ onSample }: { onSample: (id: string) => void }) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-slate-700">No chapter handy? Try a sample:</p>
      <div className="flex flex-wrap gap-2">
        {SAMPLE_CHAPTERS.map((s) => (
          <button key={s.id} type="button" onClick={() => onSample(s.id)} className="rounded-xl border-2 border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-medium text-indigo-900 hover:border-indigo-400">
            {s.title}
          </button>
        ))}
      </div>
    </div>
  );
}
