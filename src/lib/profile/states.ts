/**
 * Indian states (28) and union territories (8), for the shop profile.
 * Client-safe. Codes follow ISO 3166-2:IN (current codes: CG, OD, TS, UK, DH).
 * The code is what we store; the names are for display only.
 */
export type IndianRegion = { code: string; en: string; hi: string; kind: "state" | "ut" };

export const INDIAN_STATES = [
  { code: "AP", en: "Andhra Pradesh", hi: "आंध्र प्रदेश", kind: "state" },
  { code: "AR", en: "Arunachal Pradesh", hi: "अरुणाचल प्रदेश", kind: "state" },
  { code: "AS", en: "Assam", hi: "असम", kind: "state" },
  { code: "BR", en: "Bihar", hi: "बिहार", kind: "state" },
  { code: "CG", en: "Chhattisgarh", hi: "छत्तीसगढ़", kind: "state" },
  { code: "GA", en: "Goa", hi: "गोवा", kind: "state" },
  { code: "GJ", en: "Gujarat", hi: "गुजरात", kind: "state" },
  { code: "HR", en: "Haryana", hi: "हरियाणा", kind: "state" },
  { code: "HP", en: "Himachal Pradesh", hi: "हिमाचल प्रदेश", kind: "state" },
  { code: "JH", en: "Jharkhand", hi: "झारखंड", kind: "state" },
  { code: "KA", en: "Karnataka", hi: "कर्नाटक", kind: "state" },
  { code: "KL", en: "Kerala", hi: "केरल", kind: "state" },
  { code: "MP", en: "Madhya Pradesh", hi: "मध्य प्रदेश", kind: "state" },
  { code: "MH", en: "Maharashtra", hi: "महाराष्ट्र", kind: "state" },
  { code: "MN", en: "Manipur", hi: "मणिपुर", kind: "state" },
  { code: "ML", en: "Meghalaya", hi: "मेघालय", kind: "state" },
  { code: "MZ", en: "Mizoram", hi: "मिज़ोरम", kind: "state" },
  { code: "NL", en: "Nagaland", hi: "नागालैंड", kind: "state" },
  { code: "OD", en: "Odisha", hi: "ओडिशा", kind: "state" },
  { code: "PB", en: "Punjab", hi: "पंजाब", kind: "state" },
  { code: "RJ", en: "Rajasthan", hi: "राजस्थान", kind: "state" },
  { code: "SK", en: "Sikkim", hi: "सिक्किम", kind: "state" },
  { code: "TN", en: "Tamil Nadu", hi: "तमिलनाडु", kind: "state" },
  { code: "TS", en: "Telangana", hi: "तेलंगाना", kind: "state" },
  { code: "TR", en: "Tripura", hi: "त्रिपुरा", kind: "state" },
  { code: "UP", en: "Uttar Pradesh", hi: "उत्तर प्रदेश", kind: "state" },
  { code: "UK", en: "Uttarakhand", hi: "उत्तराखंड", kind: "state" },
  { code: "WB", en: "West Bengal", hi: "पश्चिम बंगाल", kind: "state" },
  { code: "AN", en: "Andaman and Nicobar Islands", hi: "अंडमान और निकोबार द्वीपसमूह", kind: "ut" },
  { code: "CH", en: "Chandigarh", hi: "चंडीगढ़", kind: "ut" },
  { code: "DH", en: "Dadra and Nagar Haveli and Daman and Diu", hi: "दादरा और नगर हवेली और दमन और दीव", kind: "ut" },
  { code: "DL", en: "Delhi", hi: "दिल्ली", kind: "ut" },
  { code: "JK", en: "Jammu and Kashmir", hi: "जम्मू और कश्मीर", kind: "ut" },
  { code: "LA", en: "Ladakh", hi: "लद्दाख", kind: "ut" },
  { code: "LD", en: "Lakshadweep", hi: "लक्षद्वीप", kind: "ut" },
  { code: "PY", en: "Puducherry", hi: "पुदुच्चेरी", kind: "ut" },
] as const satisfies readonly IndianRegion[];

export type StateCode = (typeof INDIAN_STATES)[number]["code"];

const BY_CODE = new Map<string, IndianRegion>(INDIAN_STATES.map((s) => [s.code, s]));

export function isStateCode(value: unknown): value is StateCode {
  return typeof value === "string" && BY_CODE.has(value);
}

/** Display name of a state code ("RJ" -> "Rajasthan" / "राजस्थान"), or the code if unknown. */
export function stateName(code: string, locale: "en" | "hi" = "en"): string {
  const region = BY_CODE.get(code);
  return region ? region[locale] : code;
}
