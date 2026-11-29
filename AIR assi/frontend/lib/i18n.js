/**
 * Trilingual Localization Service (English, Hindi, Marathi)
 * Translates navigation, labels, impact metrics, and health advisories.
 */

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "mr", label: "मराठी" }
];

const DICTIONARY = {
  en: {
    app_title: "Air Quality Assistant",
    tagline: "Atmospheric Health Monitor",
    search_placeholder: "Search city (e.g. Delhi, London, Mumbai)...",
    locate_me: "Locate",
    senior_mode: "Large Text",
    sign_in: "Sign in",
    create_account: "Create account",
    logout: "Logout",
    profile_settings: "Profile & Lifestyle",
    refresh: "Refresh",
    live_reading: "Live telemetry",
    cpcb_aqi: "CPCB / US AQI",
    who_guideline: "WHO 24h Guideline Benchmarks",
    cleanest_window: "Optimal Clean Air Window",
    daily_routine_title: "Personalized Low-Emission Routine",
    daily_routine_sub: "Hour-by-hour exposure mitigation and travel schedule",
    indoor_hacks_title: "Indoor Air Quality Hacks",
    indoor_hacks_sub: "Practical home defense tailored to your budget and room layout",
    alternatives_title: "Sustainable Daily Alternatives",
    alternatives_sub: "Cleaner choices that cut neighbourhood particulate emissions",
    impact_title: "Your Choices This Week",
    impact_sub: "Traceable estimate of inhaled pollution avoided and emissions saved",
    mark_done: "Mark as Done",
    done: "Completed",
    estimate_label: "Estimate",
    formula: "Formula",
    assumption: "Assumption",
    source: "Source",
    ask_day_btn: "Plan My Day with AI",
    smoke_spotter_btn: "Spot Smoke / Hazard",
    share_whatsapp: "Share via WhatsApp",
    delete_my_data: "Delete My Data",
    medical_disclaimer: "Scientific advisory estimate only; not clinical medical advice. In case of severe breathing difficulty or chest pain, seek immediate emergency care."
  },
  hi: {
    app_title: "वायु गुणवत्ता सहायक",
    tagline: "पारिवारिक वायु स्वास्थ्य मॉनिटर",
    search_placeholder: "शहर खोजें (उदा. दिल्ली, मुंबई, लखनऊ)...",
    locate_me: "स्थान खोजें",
    senior_mode: "बड़ा टेक्स्ट",
    sign_in: "साइन इन करें",
    create_account: "खाता बनाएं",
    logout: "लॉगआउट",
    profile_settings: "प्रोफ़ाइल और जीवनशैली",
    refresh: "रिफ्रेश",
    live_reading: "लाइव रीडिंग",
    cpcb_aqi: "CPCB वायु गुणवत्ता सूचकांक",
    who_guideline: "WHO 24-घंटे मानक तुलना",
    cleanest_window: "दिन का सबसे स्वच्छ समय",
    daily_routine_title: "व्यक्तिगत कम-उत्सर्जन दिनचर्या",
    daily_routine_sub: "समय अनुसार प्रदूषण से बचाव और यात्रा की योजना",
    indoor_hacks_title: "घर के अंदर स्वच्छ हवा के उपाय",
    indoor_hacks_sub: "आपके बजट और कमरों के अनुसार व्यावहारिक उपाय",
    alternatives_title: "टिकाऊ पर्यावरण विकल्प",
    alternatives_sub: "धुआं और कार्बन उत्सर्जन कम करने वाले दैनिक विकल्प",
    impact_title: "इस सप्ताह आपका व्यक्तिगत प्रभाव",
    impact_sub: "बचाई गई जहरीली हवा और कार्बन उत्सर्जन का अनुमान",
    mark_done: "पूर्ण चिह्नित करें",
    done: "सम्पन्न",
    estimate_label: "अनुमानित",
    formula: "सूत्र",
    assumption: "मान्यता",
    source: "स्रोत",
    ask_day_btn: "दिन की योजना बनाएं (AI)",
    smoke_spotter_btn: "धुआं / खतरा पहचानें",
    share_whatsapp: "व्हाट्सएप पर शेयर करें",
    delete_my_data: "मेरा डेटा हटाएं",
    medical_disclaimer: "वैज्ञानिक सलाह केवल जानकारी हेतु है; यह चिकित्सकीय निदान नहीं है। सांस लेने में गंभीर तकलीफ होने पर तुरंत चिकित्सक से संपर्क करें।"
  },
  mr: {
    app_title: "हवा गुणवत्ता सहाय्यक",
    tagline: "कुटुंब हवा आरोग्य मॉनिटर",
    search_placeholder: "शहर शोधा (उदा. मुंबई, पुणे, नागपूर)...",
    locate_me: "स्थान शोधा",
    senior_mode: "मोठा मजकूर",
    sign_in: "साइन इन करा",
    create_account: "खाते तयार करा",
    logout: "लॉगआउट",
    profile_settings: "प्रोफाइल व जीवनशैली",
    refresh: "ताजे करा",
    live_reading: "थेट मोजणी",
    cpcb_aqi: "CPCB हवा निर्देशांक",
    who_guideline: "WHO मार्गदर्शक मानके",
    cleanest_window: "दिवसातील सर्वात स्वच्छ वेळ",
    daily_routine_title: "कमी-उत्सर्जन दैनंदिन दिनचर्या",
    daily_routine_sub: "प्रदूषणापासून बचावासाठी वेळोवेळी मार्गदर्शन",
    indoor_hacks_title: "घरातील हवा शुद्ध ठेवण्याचे उपाय",
    indoor_hacks_sub: "तुमच्या बजेटनुसार घरातील उपायांची यादी",
    alternatives_title: "शाश्वत पर्यावरणपूरक पर्याय",
    alternatives_sub: "परिसरातील धूर आणि कार्बन कमी करणारे दैनंदिन पर्याय",
    impact_title: "या आठवड्यातील तुमचा प्रभाव",
    impact_sub: "टाळलेले प्रदूषण आणि वाचवलेले कार्बन उत्सर्जन",
    mark_done: "पूर्ण म्हणून नोंदवा",
    done: "पूर्ण झाले",
    estimate_label: "अंदाजित",
    formula: "सूत्र",
    assumption: "गृहितक",
    source: "संदर्भ",
    ask_day_btn: "दिवसाचे नियोजन करा (AI)",
    smoke_spotter_btn: "धूर / प्रदूषण ओळखा",
    share_whatsapp: "व्हॉट्सॲपवर शेअर करा",
    delete_my_data: "माझा डेटा हटवा",
    medical_disclaimer: "वैज्ञानिक मार्गदर्शन माहितीसाठी आहे; हा वैद्यकीय सल्ला नाही. तीव्र श्वास घेण्यास त्रास झाल्यास तात्काळ डॉक्टरांशी संपर्क साधा."
  }
};

let currentLang = localStorage.getItem("aq_lang") || "en";
const listeners = [];

export function getLanguage() {
  return currentLang;
}

export function setLanguage(lang) {
  if (DICTIONARY[lang]) {
    currentLang = lang;
    localStorage.setItem("aq_lang", lang);
    listeners.forEach((fn) => fn(lang));
  }
}

export function onLanguageChange(fn) {
  listeners.push(fn);
  return () => {
    const idx = listeners.indexOf(fn);
    if (idx > -1) listeners.splice(idx, 1);
  };
}

export function t(key) {
  const dict = DICTIONARY[currentLang] || DICTIONARY.en;
  return dict[key] || DICTIONARY.en[key] || key;
}
