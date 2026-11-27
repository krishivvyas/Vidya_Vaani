/** Saved studio preferences (language mode, auto-listen) in localStorage. */
import { STORAGE_KEYS } from "@/constants";
import type { LanguageMode } from "@/types/language";
import { isLanguageMode } from "@/utils/validate";

export function loadPrefs(fallback: LanguageMode): { language: LanguageMode; autoListen: boolean } {
  const saved = window.localStorage.getItem(STORAGE_KEYS.languageMode);
  return {
    language: isLanguageMode(saved) ? saved : fallback,
    autoListen: window.localStorage.getItem(STORAGE_KEYS.autoListen) !== "false",
  };
}

export function savePref(key: keyof typeof STORAGE_KEYS, value: string): void {
  window.localStorage.setItem(STORAGE_KEYS[key], value);
}

/** Voice command on the scorecard: "practice", "fari", "phir se", "punha", "thirumba". */
export const PRACTICE_COMMAND = /practice|weak|fari|phir se|punha|thirumba|प्रैक्टिस|પ્રેક્ટિસ/;

export const NOT_HEARD =
  "We could not catch that. Tap the mic, speak close to it, and pause when you finish. Live captions work best in Chrome or Edge.";
