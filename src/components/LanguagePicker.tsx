"use client";
import { LANGUAGES } from "@/data/languages";
import type { LanguageMode } from "@/types/language";

export function LanguagePicker({ value, onChange }: { value: LanguageMode; onChange: (mode: LanguageMode) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-medium">
        Language mode <span aria-hidden="true" className="text-red-600">*</span>
      </legend>
      <div role="radiogroup" aria-required="true" aria-label="Language mode" className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {Object.values(LANGUAGES).map((lang) => (
          <label
            key={lang.mode}
            className={`cursor-pointer rounded-xl border-2 p-3 text-center transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500 ${
              value === lang.mode ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:border-brand-100"
            }`}
          >
            <input
              type="radio"
              name="language"
              value={lang.mode}
              checked={value === lang.mode}
              onChange={() => onChange(lang.mode)}
              className="sr-only"
            />
            <span className="block text-lg font-semibold">{lang.nativeLabel}</span>
            <span className="block text-xs text-slate-600">{lang.label}</span>
          </label>
        ))}
      </div>
      <p className="mt-2 text-sm text-slate-500">Example: “{LANGUAGES[value].example}”</p>
    </fieldset>
  );
}
