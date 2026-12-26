import type { Chat, DocumentFile, LanguageCode, SourcePassage } from "./types";

export const SAMPLE_DOCUMENTS: DocumentFile[] = [
  { id: "doc-land", name: "Land-use-guide.pdf", sizeBytes: 2_480_000, pages: 42, status: "ready", progress: 100 },
  { id: "doc-farm", name: "Farming-handbook.pdf", sizeBytes: 5_120_000, pages: 118, status: "ready", progress: 100 },
  { id: "doc-policy", name: "Policy-summary.pdf", sizeBytes: 860_000, pages: 12, status: "ready", progress: 100 },
];

/** Passages the mock retriever draws from, keyed by document id. */
export const SAMPLE_PASSAGES: Record<string, Omit<SourcePassage, "score" | "id">[]> = {
  "doc-land": [
    {
      documentId: "doc-land",
      documentName: "Land-use-guide.pdf",
      page: 7,
      text: "To register rural land holdings, the applicant must submit a completed application form, a valid kebele identification card, and a sketch map of the parcel endorsed by the local land administration committee.",
      highlight: "a completed application form, a valid kebele identification card, and a sketch map of the parcel",
    },
    {
      documentId: "doc-land",
      documentName: "Land-use-guide.pdf",
      page: 9,
      text: "Where the land was acquired through inheritance or gift, a certified copy of the transfer document must accompany the application. Registration is completed within 30 working days of a complete submission.",
      highlight: "Registration is completed within 30 working days",
    },
    {
      documentId: "doc-land",
      documentName: "Land-use-guide.pdf",
      page: 14,
      text: "Holders receive a second-level landholding certificate that lists every person with a use right, including spouses, who must be named jointly on the certificate.",
      highlight: "including spouses, who must be named jointly",
    },
  ],
  "doc-farm": [
    {
      documentId: "doc-farm",
      documentName: "Farming-handbook.pdf",
      page: 23,
      text: "Crop rotation between cereals and legumes such as faba bean or chickpea restores soil nitrogen and reduces pest pressure in the following season.",
      highlight: "restores soil nitrogen and reduces pest pressure",
    },
    {
      documentId: "doc-farm",
      documentName: "Farming-handbook.pdf",
      page: 51,
      text: "Terracing on slopes steeper than 15% is recommended to reduce erosion. Community watershed groups can request technical support from the woreda agriculture office.",
      highlight: "Terracing on slopes steeper than 15%",
    },
  ],
  "doc-policy": [
    {
      documentId: "doc-policy",
      documentName: "Policy-summary.pdf",
      page: 3,
      text: "The policy guarantees free access to rural land for citizens who wish to make a living from agriculture, and prohibits the sale or mortgage of land.",
      highlight: "prohibits the sale or mortgage of land",
    },
    {
      documentId: "doc-policy",
      documentName: "Policy-summary.pdf",
      page: 5,
      text: "Disputes over landholding are first heard by the kebele land administration committee before being referred to the woreda court.",
      highlight: "first heard by the kebele land administration committee",
    },
  ],
};

/** Canned answers in each language. Citations use [n] markers that map to the returned sources. */
export const SAMPLE_ANSWERS: Record<LanguageCode, string> = {
  en: `To register farmland you need to submit three things to your local land administration office [1]:

- **A completed application form**
- **A valid kebele identification card**
- **A sketch map of the parcel**, endorsed by the local land administration committee

If you received the land through inheritance or as a gift, also attach a certified copy of the transfer document. Registration is usually completed within **30 working days** after a complete submission [2].

Spouses with a use right must be named jointly on the landholding certificate [3].`,
  om: `Lafa qonnaa galmeessuuf waajjira bulchiinsa lafaa naannoo keessaniitti waan sadii dhiyeessuu qabdu [1]:

- **Unka iyyannoo guutame**
- **Waraqaa eenyummaa ganda seeraa**
- **Kaartaa lafa sanaa**, kan koreen bulchiinsa lafaa naannoo mirkaneesse

Lafa dhaalaan ykn kennaan argattan yoo ta'e, waraqaa dabarsaa mirkanaa'e waliin dhiyeessaa. Galmeen guyyoota hojii **30** keessatti xumurama [2].

Haadha manaa fi abbaa manaa mirga itti fayyadamaa qaban waraqaa ragaa irratti waliin barreeffamuu qabu [3].`,
  am: `የእርሻ መሬት ለማስመዝገብ ለአካባቢዎ የመሬት አስተዳደር ጽሕፈት ቤት ሦስት ነገሮችን ማቅረብ አለብዎት [1]፦

- **የተሞላ የማመልከቻ ቅጽ**
- **ሕጋዊ የቀበሌ መታወቂያ ካርድ**
- በአካባቢው የመሬት አስተዳደር ኮሚቴ የተረጋገጠ **የመሬቱ ንድፍ ካርታ**

መሬቱን በውርስ ወይም በስጦታ ካገኙት፣ የተረጋገጠ የዝውውር ሰነድ ቅጂ ያያይዙ። ምዝገባው የተሟላ ማመልከቻ ከቀረበ በኋላ በ**30 የሥራ ቀናት** ውስጥ ይጠናቀቃል [2]።

የመጠቀም መብት ያላቸው ባለትዳሮች በይዞታ ማረጋገጫ ሰርተፍኬቱ ላይ በጋራ መመዝገብ አለባቸው [3]።`,
  ti: `መሬት ሕርሻ ንምምዝጋብ ናብ ቤት ጽሕፈት ምምሕዳር መሬት ከባቢኹም ሰለስተ ነገራት ከተቕርቡ ኣለኩም [1]፦

- **ዝተመልአ ቅጥዒ ሕቶ**
- **ሕጋዊ መንነት ወረቐት ቀበሌ**
- ብኮሚቴ ምምሕዳር መሬት ከባቢ ዝተረጋገጸ **ንድፊ ካርታ መሬት**

መሬት ብውርሻ ወይ ብህያብ እንተረኺብኩሞ፡ ዝተረጋገጸ ቅዳሕ ሰነድ ምስግጋር ኣተሓሒዝኩም ኣቕርቡ። ምዝገባ ምሉእ ሕቶ ምስ ቀረበ ኣብ ውሽጢ **30 መዓልታት ስራሕ** ይዛዘም [2]።

መሰል ምጥቃም ዘለዎም ሰብ ሓዳር ኣብ ምስክር ወረቐት ዋንነት ብሓባር ክምዝገቡ ኣለዎም [3]።`,
};

export const SAMPLE_CHATS: Chat[] = [
  { id: "chat-1", title: "Registering farmland", documentIds: ["doc-land"], messages: [] },
  { id: "chat-2", title: "Required documents", documentIds: ["doc-land", "doc-policy"], messages: [] },
];
