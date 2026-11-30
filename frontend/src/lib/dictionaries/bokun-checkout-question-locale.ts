import type { BokunQuestionGroups, BokunPresentedQuestion } from "@/components/tour/BokunCheckoutQuestionFields";

function norm(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

/** English source strings from Bokun → per-locale copy. Missing keys keep the API text. */
const TABLE: Record<string, Record<string, string>> = {
  zh: {
    "Booking details": "预订详情",
    "Additional contact details": "其他联系信息",
    "Pickup questions": "接客相关问题",
    "Drop-off questions": "下车相关问题",
    "Arrival Flight No": "抵达航班号",
    "Enter your flight number.": "请输入您的航班号。",
    "(e.g. UA 864, BA 923, QA 233, etc)": "（例如 UA 864、BA 923、QA 233 等）",
    "Cruise Ship Info": "邮轮信息",
    "Enter your cruise ship.": "请输入您乘坐的邮轮名称。",
    "(e.g. Brilliance of the Seas, etc)": "（例如海洋光辉号等）",
    "Arrival Time": "抵达时间",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "请输入抵达时间。请使用上午/下午或 24 小时制。",
    "(eg. 8pm, 20:30 etc)": "（例如 20:30、晚上 8 点等）",
    "Disembarkation Time": "下船时间",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "请输入下船时间。请使用上午/下午或 24 小时制。",
    "Departure Flight No": "出发航班号",
    "Enter your departure flight number.": "请输入出发航班号。",
    "Hotel Name": "酒店名称",
    "Enter your hotel name.": "请输入酒店名称。",
    "Pickup address": "接客地址",
    "Drop-off address": "下车地址",
    "Select…": "请选择…",
  },
  ar: {
    "Booking details": "تفاصيل الحجز",
    "Additional contact details": "تفاصيل اتصال إضافية",
    "Pickup questions": "أسئلة الاستلام",
    "Drop-off questions": "أسئلة الإنزال",
    "Arrival Flight No": "رقم رحلة الوصول",
    "Enter your flight number.": "أدخل رقم رحلتك.",
    "(e.g. UA 864, BA 923, QA 233, etc)": "(مثال: UA 864، BA 923، QA 233، إلخ)",
    "Cruise Ship Info": "معلومات السفينة السياحية",
    "Enter your cruise ship.": "أدخل اسم السفينة السياحية.",
    "(e.g. Brilliance of the Seas, etc)": "(مثال: Brilliance of the Seas، إلخ)",
    "Arrival Time": "وقت الوصول",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "أدخل وقت الوصول. استخدم ص/م أو الساعة بنظام 24.",
    "(eg. 8pm, 20:30 etc)": "(مثال: 8 مساءً، 20:30، إلخ)",
    "Disembarkation Time": "وقت النزول من السفينة",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "أدخل وقت النزول. استخدم ص/م أو الساعة بنظام 24.",
    "Select…": "اختر…",
  },
  es: {
    "Booking details": "Detalles de la reserva",
    "Additional contact details": "Datos de contacto adicionales",
    "Pickup questions": "Preguntas de recogida",
    "Drop-off questions": "Preguntas de bajada",
    "Arrival Flight No": "N.º de vuelo de llegada",
    "Enter your flight number.": "Introduzca su número de vuelo.",
    "(e.g. UA 864, BA 923, QA 233, etc)": "(p. ej. UA 864, BA 923, QA 233, etc.)",
    "Cruise Ship Info": "Información del crucero",
    "Enter your cruise ship.": "Introduzca su crucero.",
    "(e.g. Brilliance of the Seas, etc)": "(p. ej. Brilliance of the Seas, etc.)",
    "Arrival Time": "Hora de llegada",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "Introduzca la hora de llegada. Use AM/PM o formato 24 h.",
    "(eg. 8pm, 20:30 etc)": "(p. ej. 20:30, 8 p. m., etc.)",
    "Disembarkation Time": "Hora de desembarque",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "Introduzca la hora de desembarque. Use AM/PM o formato 24 h.",
    "Select…": "Seleccionar…",
  },
  fr: {
    "Booking details": "Détails de la réservation",
    "Additional contact details": "Coordonnées supplémentaires",
    "Pickup questions": "Questions de prise en charge",
    "Drop-off questions": "Questions de dépose",
    "Arrival Flight No": "N° de vol d'arrivée",
    "Enter your flight number.": "Saisissez votre numéro de vol.",
    "(e.g. UA 864, BA 923, QA 233, etc)": "(ex. UA 864, BA 923, QA 233, etc.)",
    "Cruise Ship Info": "Informations croisière",
    "Enter your cruise ship.": "Saisissez le nom du navire.",
    "(e.g. Brilliance of the Seas, etc)": "(ex. Brilliance of the Seas, etc.)",
    "Arrival Time": "Heure d'arrivée",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "Saisissez l'heure d'arrivée. Indiquez AM/PM ou le format 24 h.",
    "(eg. 8pm, 20:30 etc)": "(ex. 20h30, 20 h, etc.)",
    "Disembarkation Time": "Heure de débarquement",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "Saisissez l'heure de débarquement. Indiquez AM/PM ou le format 24 h.",
    "Select…": "Sélectionner…",
  },
  de: {
    "Booking details": "Buchungsdetails",
    "Additional contact details": "Zusätzliche Kontaktdaten",
    "Pickup questions": "Fragen zur Abholung",
    "Drop-off questions": "Fragen zur Abgabe",
    "Arrival Flight No": "Ankunftsflugnummer",
    "Enter your flight number.": "Geben Sie Ihre Flugnummer ein.",
    "(e.g. UA 864, BA 923, QA 233, etc)": "(z. B. UA 864, BA 923, QA 233 usw.)",
    "Cruise Ship Info": "Kreuzfahrtschiff",
    "Enter your cruise ship.": "Geben Sie Ihr Schiff ein.",
    "(e.g. Brilliance of the Seas, etc)": "(z. B. Brilliance of the Seas usw.)",
    "Arrival Time": "Ankunftszeit",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "Geben Sie die Ankunftszeit ein. AM/PM oder 24-Stunden-Format.",
    "(eg. 8pm, 20:30 etc)": "(z. B. 20:30, 20 Uhr usw.)",
    "Disembarkation Time": "Zeit der Ausschiffung",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "Geben Sie die Ausschiffungszeit ein. AM/PM oder 24-Stunden-Format.",
    "Select…": "Auswählen…",
  },
  it: {
    "Booking details": "Dettagli prenotazione",
    "Additional contact details": "Contatti aggiuntivi",
    "Pickup questions": "Domande sul pick-up",
    "Drop-off questions": "Domande sul drop-off",
    "Arrival Flight No": "N. volo di arrivo",
    "Enter your flight number.": "Inserisci il numero del volo.",
    "(e.g. UA 864, BA 923, QA 233, etc)": "(es. UA 864, BA 923, QA 233, ecc.)",
    "Cruise Ship Info": "Informazioni nave",
    "Enter your cruise ship.": "Inserisci la nave da crociera.",
    "(e.g. Brilliance of the Seas, etc)": "(es. Brilliance of the Seas, ecc.)",
    "Arrival Time": "Orario di arrivo",
    "Enter your arrival time. Please indicate AM/PM or use the 24-hour clock.":
      "Inserisci l'orario di arrivo. Usa AM/PM o formato 24 ore.",
    "(eg. 8pm, 20:30 etc)": "(es. 20:30, 20:00, ecc.)",
    "Disembarkation Time": "Orario di sbarco",
    "Enter your disembarkation time. Please indicate AM/PM or use the 24-hour clock.":
      "Inserisci l'orario di sbarco. Usa AM/PM o formato 24 ore.",
    "Select…": "Seleziona…",
  },
};

const GUEST_LABEL: Record<string, (n: string) => string> = {
  zh: (n) => `旅客 ${n}`,
  ar: (n) => `الضيف ${n}`,
  es: (n) => `Huésped ${n}`,
  fr: (n) => `Voyageur ${n}`,
  de: (n) => `Gast ${n}`,
  it: (n) => `Ospite ${n}`,
};

export function localizeBokunCheckoutString(
  lang: string,
  text: string | null | undefined,
): string {
  if (text == null || text === "") return text ?? "";
  if (lang === "en") return text;

  const guest = text.match(/^Guest (\d+)$/i);
  if (guest) {
    const fn = GUEST_LABEL[lang];
    return fn ? fn(guest[1]) : text;
  }

  const map = TABLE[lang];
  if (!map) return text;

  const n = norm(text);
  return map[n] ?? map[text] ?? text;
}

function localizeQuestion(
  lang: string,
  question: BokunPresentedQuestion,
): BokunPresentedQuestion {
  const options = question.options?.map((opt) => ({
    ...opt,
    label: localizeBokunCheckoutString(lang, opt.label),
  }));

  return {
    ...question,
    label: localizeBokunCheckoutString(lang, question.label),
    help: question.help
      ? localizeBokunCheckoutString(lang, question.help)
      : question.help,
    placeholder: question.placeholder
      ? localizeBokunCheckoutString(lang, question.placeholder)
      : question.placeholder,
    options,
  };
}

function localizeList(
  lang: string,
  list?: BokunPresentedQuestion[],
): BokunPresentedQuestion[] | undefined {
  if (!list?.length) return list;
  return list.map((q) => localizeQuestion(lang, q));
}

export function localizeBokunQuestionGroups(
  lang: string,
  groups: BokunQuestionGroups | null | undefined,
): BokunQuestionGroups | null | undefined {
  if (!groups || lang === "en") return groups;

  return {
    extra_contact: localizeList(lang, groups.extra_contact),
    booking: localizeList(lang, groups.booking),
    pickup: localizeList(lang, groups.pickup),
    dropoff: localizeList(lang, groups.dropoff),
    passengers: groups.passengers?.map((p) => ({
      ...p,
      label: localizeBokunCheckoutString(lang, p.label),
      details: localizeList(lang, p.details),
      questions: localizeList(lang, p.questions),
    })),
  };
}

export function localizedBokunSectionTitle(lang: string, section: string): string {
  return localizeBokunCheckoutString(lang, section);
}
