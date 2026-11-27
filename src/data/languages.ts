import type { LanguageInfo, LanguageMode } from "@/types/language";

export const LANGUAGES: Record<LanguageMode, LanguageInfo> = {
  en: {
    mode: "en", label: "English", nativeLabel: "English", bcp47: "en-IN",
    example: "What is a deadlock in an operating system?",
  },
  "gu-en": {
    mode: "gu-en", label: "Gujarati + English", nativeLabel: "ગુજરાતી", bcp47: "gu-IN",
    example: "Operating system ma deadlock su che?",
  },
  "hi-en": {
    mode: "hi-en", label: "Hinglish", nativeLabel: "हिंदी", bcp47: "hi-IN",
    example: "Deadlock kya hota hai, samjhaiye?",
  },
  "mr-en": {
    mode: "mr-en", label: "Marathi + English", nativeLabel: "मराठी", bcp47: "mr-IN",
    example: "Deadlock mhanje kay, samjhavun sanga?",
  },
  "ta-en": {
    mode: "ta-en", label: "Tamil + English", nativeLabel: "தமிழ்", bcp47: "ta-IN",
    example: "Deadlock na enna, vilakkunga?",
  },
};
