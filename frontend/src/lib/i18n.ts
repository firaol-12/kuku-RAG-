import type { Language, LanguageCode } from "./types";

// NOTE: Afaan Oromoo, Amharic and Tigrinya strings should be reviewed by a native speaker.
export const LANGUAGES: Record<LanguageCode, Language> = {
  en: {
    code: "en",
    label: "English",
    nativeLabel: "English",
    placeholder: "Ask anything about your documents…",
    greeting: "Hello, I am DocAsk, your document assistant",
  },
  om: {
    code: "om",
    label: "Afaan Oromoo",
    nativeLabel: "Afaan Oromoo",
    placeholder: "Waa'ee galmee keessanii waan barbaaddan gaafadhaa…",
    greeting: "Akkam, ani DocAsk, gargaaraa galmee keessaniiti",
  },
  am: {
    code: "am",
    label: "Amharic",
    nativeLabel: "አማርኛ",
    placeholder: "ስለ ሰነዶችዎ ማንኛውንም ነገር ይጠይቁ…",
    greeting: "ሰላም፣ እኔ DocAsk ነኝ፣ የሰነድ ረዳትዎ",
  },
  ti: {
    code: "ti",
    label: "Tigrinya",
    nativeLabel: "ትግርኛ",
    placeholder: "ብዛዕባ ሰነዳትኩም ዝኾነ ነገር ሕተቱ…",
    greeting: "ሰላም፡ ኣነ DocAsk እየ፡ ሓጋዚ ሰነዳትኩም",
  },
};

export const LANGUAGE_ORDER: LanguageCode[] = ["om", "am", "ti", "en"];

export type SuggestionKind = "summarize" | "find" | "translate" | "compare";

export const SUGGESTION_PROMPTS: Record<SuggestionKind, Record<LanguageCode, string>> = {
  summarize: {
    en: "Summarize the key points of this document.",
    om: "Qabxiilee ijoo galmee kanaa cuunfii naaf kenni.",
    am: "የዚህን ሰነድ ዋና ዋና ነጥቦች አጠቃልልልኝ።",
    ti: "ቀንዲ ነጥብታት እዚ ሰነድ ጠቕልለለይ።",
  },
  find: {
    en: "What documents are required to register farmland?",
    om: "Lafa qonnaa galmeessuuf ragaaleen maal fa'i barbaachisu?",
    am: "የእርሻ መሬት ለማስመዝገብ ምን ምን ሰነዶች ያስፈልጋሉ?",
    ti: "መሬት ሕርሻ ንምምዝጋብ እንታይ ሰነዳት የድልዩ?",
  },
  translate: {
    en: "Explain the main section of this document in Afaan Oromoo.",
    om: "Kutaa ijoo galmee kanaa Afaan Amaaraatiin naaf ibsi.",
    am: "የዚህን ሰነድ ዋና ክፍል በአፋን ኦሮሞ አብራራልኝ።",
    ti: "ቀንዲ ክፋል እዚ ሰነድ ብእንግሊዝኛ ኣብርሃለይ።",
  },
  compare: {
    en: "Compare the main differences between these documents.",
    om: "Garaagarummaa ijoo galmeewwan kanneen gidduu jiru naaf madaali.",
    am: "በእነዚህ ሰነዶች መካከል ያሉትን ዋና ልዩነቶች አወዳድርልኝ።",
    ti: "ኣብ መንጎ እዞም ሰነዳት ዘሎ ቀንዲ ፍልልያት ኣወዳድረለይ።",
  },
};
