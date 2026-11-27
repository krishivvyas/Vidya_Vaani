/**
 * Native-script versions of the examiner phrases, used only for the VOICE. Natural Indic voices
 * (Sarvam Bulbul, Edge "Online (Natural)", Google) pronounce native script correctly but read
 * romanized text with an English accent. English technical terms stay in Latin script.
 * Tamil currently speaks the romanized set.
 */
import type { LanguageMode } from "@/types/language";
import type { PhraseSet } from "./phrases";

export const SPEECH_PHRASES: Partial<Record<LanguageMode, PhraseSet>> = {
  "gu-en": {
    retry: "અવાજ ક્લિયર નથી આવતો, પ્લીઝ માઇક નજીક રાખીને ફરી બોલો.",
    nudge: "જેટલું યાદ છે એટલું બોલો, અથવા 'skip' કહો.",
    intro: "નમસ્તે! હું તમારો viva examiner છું. આપણે {n} પ્રશ્નો કરીશું. પહેલો પ્રશ્ન: {q}",
    praise: "સરસ! {covered} વિશે તમારું logic બરાબર છે.",
    partial: "સારો પ્રયાસ. {covered} સાચું છે.",
    weak: "કોઈ વાંધો નહીં, આપણે સાથે સમજીએ.",
    missing: "પણ {missing} પણ મહત્વનું છે. {hint}",
    followUp: "હવે એક follow-up પ્રશ્ન: {q}",
    followUpQuestion: "{concept} વિશે થોડું વધારે સમજાવો, એક example સાથે.",
    next: "ચાલો, આગળનો પ્રશ્ન: {q}",
    skip: "કોઈ વાંધો નહીં. {hint}",
    summary: "તમારો viva પૂરો થયો. Overall readiness {overall} ટકા છે. {level} {weak} પર ફરી practice કરો.",
    ready: "તમે viva માટે તૈયાર છો!",
    almost: "તમે લગભગ તૈયાર છો.",
    practice: "થોડી વધારે practice ની જરૂર છે.",
    question: "{topic} માં {term} શું છે, અને તે કેમ મહત્વનું છે? સમજાવો.",
    practiceIntro: "ચાલો {topic} પર ફરી practice કરીએ. {q}",
  },
  "hi-en": {
    retry: "आवाज़ साफ़ नहीं आ रही, प्लीज़ माइक पास रखकर फिर से बोलिए।",
    nudge: "जितना याद है उतना बोलो, या 'skip' कहो।",
    intro: "नमस्ते! मैं आपका viva examiner हूँ। हम {n} सवाल करेंगे। पहला सवाल: {q}",
    praise: "बहुत बढ़िया! {covered} के बारे में आपका logic सही है।",
    partial: "अच्छा try। {covered} सही है।",
    weak: "कोई बात नहीं, साथ में समझते हैं।",
    missing: "लेकिन {missing} भी important है। {hint}",
    followUp: "अब एक follow-up सवाल: {q}",
    followUpQuestion: "{concept} के बारे में थोड़ा और समझाइए, एक example के साथ।",
    next: "चलिए, अगला सवाल: {q}",
    skip: "कोई बात नहीं। {hint}",
    summary: "आपका viva पूरा हुआ। Overall readiness {overall} percent है। {level} {weak} पर फिर से practice कीजिए।",
    ready: "आप viva के लिए ready हैं!",
    almost: "आप लगभग ready हैं।",
    practice: "थोड़ी और practice की ज़रूरत है।",
    question: "{term} क्या होता है, और {topic} में यह क्यों important है? समझाइए।",
    practiceIntro: "चलिए {topic} पर फिर से practice करते हैं। {q}",
  },
  "mr-en": {
    retry: "आवाज क्लिअर येत नाही, कृपया माइक जवळ ठेवा आणि पुन्हा बोला।",
    nudge: "जेवढं आठवतंय तेवढं बोला, किंवा 'skip' म्हणा।",
    intro: "नमस्कार! मी तुमचा viva examiner आहे। आपण {n} प्रश्न करू। पहिला प्रश्न: {q}",
    praise: "छान! {covered} बद्दल तुमचं logic बरोबर आहे।",
    partial: "चांगला प्रयत्न। {covered} बरोबर आहे।",
    weak: "काही हरकत नाही, आपण सोबत समजून घेऊ।",
    missing: "पण {missing} पण महत्त्वाचं आहे। {hint}",
    followUp: "आता एक follow-up प्रश्न: {q}",
    followUpQuestion: "{concept} बद्दल थोडं अधिक समजावून सांगा, एका example सोबत।",
    next: "चला, पुढचा प्रश्न: {q}",
    skip: "काही हरकत नाही। {hint}",
    summary: "तुमचा viva पूर्ण झाला। Overall readiness {overall} टक्के आहे। {level} {weak} वर पुन्हा practice करा।",
    ready: "तुम्ही viva साठी तयार आहात!",
    almost: "तुम्ही जवळजवळ तयार आहात।",
    practice: "थोडी अधिक practice गरजेची आहे।",
    question: "{term} म्हणजे काय, आणि {topic} मध्ये ते का महत्त्वाचं आहे? समजावून सांगा।",
    practiceIntro: "चला {topic} वर पुन्हा practice करूया। {q}",
  },
};

/** Spoken "and" for joining lists, per voice variant. */
export const SPEECH_AND: Record<LanguageMode, { display: string; speech: string }> = {
  en: { display: "and", speech: "and" },
  "gu-en": { display: "ane", speech: "અને" },
  "hi-en": { display: "aur", speech: "और" },
  "mr-en": { display: "ani", speech: "आणि" },
  "ta-en": { display: "matrum", speech: "matrum" },
};
