/**
 * Mother-tongue -> English concept words, so an answer spoken in Gujarati, Hindi or Marathi
 * earns credit for the same ideas as an English one ("અલગ" = "different") without any AI key.
 * Variants may be native script or romanized; all are normalized to Latin before matching.
 * Keys are the English words that rubric keywords use.
 */
export const CONCEPT_LEXICON: Record<string, readonly string[]> = {
  different: ["alag", "અલગ", "अलग", "vegla", "vegle", "वेगळा", "वेगळे", "वेगळं", "bhinn", "ભિન્ન", "भिन्न", "judu", "juda", "જુદું", "જુદા"],
  same: ["sarkhu", "sarkhun", "સરખું", "સરખા", "saman", "samaan", "સમાન", "समान", "sarkha", "सारखा", "सारखं", "સમાન", "ekaj", "એક જ", "ek hi", "एक ही", "ek jaisa", "एक जैसा"],
  many: ["vadhare", "વધારે", "anek", "અનેક", "अनेक", "kai", "कई", "ghana", "ઘણા", "ઘણું", "jast", "जास्त", "khup", "खूप", "jyada", "zyada", "ज़्यादा", "ज्यादा", "bahut", "बहुत", "adhik", "अधिक"],
  more: ["vadhare", "વધારે", "jyada", "ज़्यादा", "ज्यादा", "jast", "जास्त", "adhik", "अधिक"],
  form: ["roop", "rup", "રૂપ", "रूप", "swaroop", "svarup", "સ્વરૂપ", "स्वरूप", "prakar", "પ્રકાર", "प्रकार"],
  forms: ["roop", "rup", "રૂપ", "रूप", "swaroop", "સ્વરૂપ", "स्वरूप", "prakar", "પ્રકાર", "प्रकार"],
  type: ["taip", "ટાઇપ", "टाइप", "prakar", "પ્રકાર", "प्रकार"],
  types: ["taip", "ટાઇપ", "टाइप", "prakar", "પ્રકાર", "प्रकार"],
  name: ["naam", "nam", "નામ", "नाम", "nav", "नाव"],
  one: ["ek", "એક", "एक"],
  number: ["ank", "અંક", "अंक", "sankhya", "સંખ્યા", "संख्या"],
  use: ["upyog", "ઉપયોગ", "उपयोग", "vapar", "वापर", "istemal", "इस्तेमाल"],
  reuse: ["farithi upyog", "ફરીથી ઉપયોગ", "phir se use", "punha vapar", "पुन्हा वापर", "dobara upyog", "दोबारा उपयोग"],
  reusability: ["farithi upyog", "ફરીથી ઉપયોગ", "punha vapar", "पुन्हा वापर", "dobara upyog", "दोबारा उपयोग"],
  flexibility: ["lachak", "લવચીક", "लचीला", "lachila", "lavchik", "लवचिक"],
  wait: ["rah", "raah", "રાહ", "राह", "intezaar", "intezar", "इंतज़ार", "vaat", "वाट", "thambne", "थांबणे"],
  waiting: ["rah", "raah", "રાહ", "intezaar", "इंतज़ार", "vaat", "वाट"],
  resource: ["sansadhan", "સંસાધન", "संसाधन", "sadhan", "સાધન", "साधन"],
  hold: ["pakad", "પકડ", "पकड़", "pakdi", "dharun", "धरून"],
  holding: ["pakad", "પકડ", "पकड़", "pakdi", "dharun", "धरून"],
  circular: ["chakra", "ચક્ર", "चक्र", "gol", "ગોળ", "गोल", "vartul", "વર્તુળ", "वर्तुळ"],
  cycle: ["chakra", "ચક્ર", "चक्र", "vartul", "વર્તુળ", "वर्तुळ"],
  blocked: ["atak", "અટક", "અટકી", "अटक", "ruk", "रुक", "adak", "अडक"],
  stuck: ["atak", "અટક", "અટકી", "अटक", "fasa", "फँसा", "fasay", "ફસાય", "adakla", "अडकला"],
  forcibly: ["jabardasti", "જબરદસ્તી", "जबरदस्ती", "baljabri", "बळजबरी", "chhin", "छीन"],
  order: ["kram", "ક્રમ", "क्रम"],
  safe: ["surakshit", "સુરક્ષિત", "सुरक्षित"],
  example: ["udaharan", "ઉદાહરણ", "उदाहरण"],
  forever: ["hamesha", "હંમેશા", "हमेशा", "kayam", "કાયમ", "कायम"],
  indefinitely: ["hamesha", "હંમેશા", "हमेशा", "kayam", "કાયમ", "कायम", "anant", "અનંત", "अनंत"],
  progress: ["pragati", "પ્રગતિ", "प्रगति"],
  decided: ["nakki", "નક્કી", "तय", "thharav", "ठरव"],
  time: ["samay", "સમય", "समय", "vel", "वेळ", "vakhat", "વખત"],
  parent: ["mata pita", "pita", "પિતા", "पिता", "palak", "પાલક"],
  child: ["balak", "બાળક", "बालक", "bachcha", "बच्चा"],
  need: ["jarur", "જરૂર", "ज़रूरत", "जरूरत", "garaj", "गरज"],
  advance: ["pehle thi", "પહેલેથી", "pahle se", "पहले से", "aadhi", "आधी"],
  maximum: ["vadhuma vadhu", "વધુમાં વધુ", "adhiktam", "अधिकतम", "jastit jast", "जास्तीत जास्त"],
};

/** "More than one" phrases mean "many" in all three languages. */
export const PHRASE_GLOSSES: Record<string, readonly string[]> = {
  many: ["ek karta vadhare", "એક કરતાં વધારે", "ek se jyada", "एक से ज़्यादा", "एक से ज्यादा", "ek peksha jast", "एकापेक्षा जास्त"],
};
