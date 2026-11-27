/** Code-mixed examiner phrases. `{x}` placeholders are filled by `fillTemplate`. */
import type { LanguageMode } from "@/types/language";

export interface PhraseSet {
  retry: string;
  nudge: string;
  intro: string;
  praise: string;
  partial: string;
  weak: string;
  missing: string;
  followUp: string;
  followUpQuestion: string;
  next: string;
  skip: string;
  summary: string;
  ready: string;
  almost: string;
  practice: string;
  question: string;
  practiceIntro: string;
}

export const PHRASES: Record<LanguageMode, PhraseSet> = {
  en: {
    retry: "Your voice is not clear. Please keep the mic closer and say it again.",
    nudge: "Say whatever you remember, or say 'skip'.",
    intro: "Hello! I am your viva examiner. We will do {n} questions. First question: {q}",
    praise: "Excellent! Your logic about {covered} is correct.",
    partial: "Good attempt. {covered} is correct.",
    weak: "No problem, let us understand it together.",
    missing: "But {missing} is also important. {hint}",
    followUp: "Now a follow-up question: {q}",
    followUpQuestion: "Explain a little more about {concept}, with an example.",
    next: "Okay, next question: {q}",
    skip: "No problem. {hint}",
    summary: "Your viva is complete. Your overall readiness is {overall} percent. {level} Practise {weak} again.",
    ready: "You are ready for the viva!",
    almost: "You are almost ready.",
    practice: "You need a little more practice.",
    question: "What is {term} in {topic}, and why is it important? Explain.",
    practiceIntro: "Let us practise {topic} again. {q}",
  },
  "gu-en": {
    retry: "Awaaz clear nathi aavti, please mic najik rakhine fari bolo.",
    nudge: "Jetlu yaad che etlu bolo, athva 'skip' kaho.",
    intro: "Namaste! Hu tamaro viva examiner chu. Aapde {n} prashna karishu. Pehlo prashna: {q}",
    praise: "Saras! {covered} vishe tamaro logic barabar che.",
    partial: "Saro prayas. {covered} sachu che.",
    weak: "Koi vaandho nahi, aapde saathe samjiye.",
    missing: "Pan {missing} pan mahatvanu che. {hint}",
    followUp: "Have ek follow-up prashna: {q}",
    followUpQuestion: "{concept} vishe thodu vadhare samjhavo, ek example sathe.",
    next: "Chalo, aagal no prashna: {q}",
    skip: "Koi vaandho nahi. {hint}",
    summary: "Tamaro viva puro thayo. Overall readiness {overall} taka che. {level} {weak} par fari practice karo.",
    ready: "Tame viva mate taiyar cho!",
    almost: "Tame lagbhag taiyar cho.",
    practice: "Thodi vadhare practice ni jarur che.",
    question: "{topic} ma {term} su che, ane te kem mahatvanu che? Samjhavo.",
    practiceIntro: "Chalo {topic} par fari practice kariye. {q}",
  },
  "hi-en": {
    retry: "Awaaz clear nahi aa rahi, please mic paas rakh kar phir se boliye.",
    nudge: "Jitna yaad hai utna bolo, ya 'skip' kaho.",
    intro: "Namaste! Main aapka viva examiner hoon. Hum {n} sawaal karenge. Pehla sawaal: {q}",
    praise: "Bahut badhiya! {covered} ke baare mein aapka logic sahi hai.",
    partial: "Achha try. {covered} sahi hai.",
    weak: "Koi baat nahi, saath mein samajhte hain.",
    missing: "Lekin {missing} bhi important hai. {hint}",
    followUp: "Ab ek follow-up sawaal: {q}",
    followUpQuestion: "{concept} ke baare mein thoda aur samjhaiye, ek example ke saath.",
    next: "Chaliye, agla sawaal: {q}",
    skip: "Koi baat nahi. {hint}",
    summary: "Aapka viva poora hua. Overall readiness {overall} percent hai. {level} {weak} par phir se practice kijiye.",
    ready: "Aap viva ke liye ready hain!",
    almost: "Aap lagbhag ready hain.",
    practice: "Thodi aur practice ki zaroorat hai.",
    question: "{term} kya hota hai, aur {topic} mein yeh kyun important hai? Samjhaiye.",
    practiceIntro: "Chaliye {topic} par phir se practice karte hain. {q}",
  },
  "mr-en": {
    retry: "Awaaz clear yet nahi, krupaya mic javal theva ani punha bola.",
    nudge: "Jevdha aathavta tevdha bola, kiwa 'skip' mhana.",
    intro: "Namaskar! Mi tumcha viva examiner aahe. Aapan {n} prashna karu. Pahila prashna: {q}",
    praise: "Chhan! {covered} baddal tumcha logic barobar aahe.",
    partial: "Changla prayatna. {covered} barobar aahe.",
    weak: "Kahi harkat nahi, aapan sobat samjun gheu.",
    missing: "Pan {missing} pan mahatvacha aahe. {hint}",
    followUp: "Aata ek follow-up prashna: {q}",
    followUpQuestion: "{concept} baddal thoda adhik samjhavun sanga, ek example sobat.",
    next: "Chala, pudhcha prashna: {q}",
    skip: "Kahi harkat nahi. {hint}",
    summary: "Tumcha viva purna zala. Overall readiness {overall} takke aahe. {level} {weak} var punha practice kara.",
    ready: "Tumhi viva sathi tayar aahat!",
    almost: "Tumhi jawal-jawal tayar aahat.",
    practice: "Thodi adhik practice garjechi aahe.",
    question: "{term} mhanje kay, ani {topic} madhe te ka mahatvacha aahe? Samjhavun sanga.",
    practiceIntro: "Chala {topic} var punha practice karuya. {q}",
  },
  "ta-en": {
    retry: "Saththam clear-a illa, mic-a pakkathula vechu thirumba sollunga.",
    nudge: "Ninaivu irukkuradha sollunga, illa 'skip' nu sollunga.",
    intro: "Vanakkam! Naan unga viva examiner. Naama {n} kelvigal paarpom. Mudhal kelvi: {q}",
    praise: "Romba nalla irukku! {covered} pathi unga logic correct.",
    partial: "Nalla muyarchi. {covered} correct.",
    weak: "Paravaillai, serndhu purinjukalam.",
    missing: "Aana {missing} um mukkiyam. {hint}",
    followUp: "Ippo oru follow-up kelvi: {q}",
    followUpQuestion: "{concept} pathi konjam detail-a, oru example oda sollunga.",
    next: "Sari, adutha kelvi: {q}",
    skip: "Paravaillai. {hint}",
    summary: "Unga viva mudinjiduchu. Overall readiness {overall} percent. {level} {weak} la thirumba practice pannunga.",
    ready: "Neenga viva-ku ready!",
    almost: "Neenga kitta thatta ready.",
    practice: "Innum konjam practice venum.",
    question: "{term} na enna, {topic}-la adhu yen mukkiyam? Vilakkunga.",
    practiceIntro: "Sari, {topic} la thirumba practice pannalam. {q}",
  },
};

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template
    .replace(/\{(\w+)\}/g, (_m, key: string) => String(values[key] ?? ""))
    .replace(/\s{2,}/g, " ")
    .trim();
}
