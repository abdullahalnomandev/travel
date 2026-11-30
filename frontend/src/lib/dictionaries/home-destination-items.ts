import type { Dictionary } from "./en";

type HomeDestinationItem = Dictionary["homeDestinations"]["items"][number] & {
  searchLocation: string;
};

const BASE: Array<
  Pick<HomeDestinationItem, "code" | "image" | "category" | "searchLocation">
> = [
  {
    searchLocation: "London",
    code: "LHR",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "New York",
    code: "JFK",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Rome",
    code: "FCO",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Barcelona",
    code: "BCN",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Paris",
    code: "CDG",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Berlin",
    code: "BER",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1560969184-10fe8719e047?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Athens",
    code: "ATH",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1464983953574-0892a716854b?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Los Angeles",
    code: "LAX",
    category: "city",
    image:
      "https://images.unsplash.com/photo-1444723121867-7a241cacace9?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Chamonix",
    code: "GVA",
    category: "ski",
    image:
      "https://images.unsplash.com/photo-1605540436563-5bca91932225?auto=format&fit=crop&w=900&q=80",
  },
  {
    searchLocation: "Aspen",
    code: "ASE",
    category: "ski",
    image:
      "https://images.unsplash.com/photo-1519904981063-b0cf448d479e?auto=format&fit=crop&w=900&q=80",
  },
];

type LabelRow = { name: string; airport: string };

const LABELS: Record<string, Record<string, LabelRow>> = {
  en: {
    LHR: { name: "London", airport: "London Heathrow Airport" },
    JFK: { name: "New York", airport: "New York JFK Airport" },
    FCO: { name: "Rome", airport: "Roma Fiumicino Airport" },
    BCN: { name: "Barcelona", airport: "Barcelona Airport" },
    CDG: { name: "Paris", airport: "Paris De Gaulle Airport" },
    BER: { name: "Berlin", airport: "Berlin Brandenburg Airport" },
    ATH: { name: "Athens", airport: "Athens Airport" },
    LAX: { name: "Los Angeles", airport: "Los Angeles Airport" },
    GVA: { name: "Chamonix", airport: "Geneva Airport" },
    ASE: { name: "Aspen", airport: "Aspen/Pitkin County Airport" },
  },
  zh: {
    LHR: { name: "伦敦", airport: "伦敦希思罗机场" },
    JFK: { name: "纽约", airport: "纽约肯尼迪国际机场" },
    FCO: { name: "罗马", airport: "罗马菲乌米奇诺机场" },
    BCN: { name: "巴塞罗那", airport: "巴塞罗那机场" },
    CDG: { name: "巴黎", airport: "巴黎戴高乐机场" },
    BER: { name: "柏林", airport: "柏林勃兰登堡机场" },
    ATH: { name: "雅典", airport: "雅典国际机场" },
    LAX: { name: "洛杉矶", airport: "洛杉矶国际机场" },
    GVA: { name: "霞慕尼", airport: "日内瓦机场" },
    ASE: { name: "阿斯彭", airport: "阿斯彭机场" },
  },
  ar: {
    LHR: { name: "لندن", airport: "مطار لندن هيثرو" },
    JFK: { name: "نيويورك", airport: "مطار جون إف كينيدي" },
    FCO: { name: "روما", airport: "مطار روما فيوميتشينو" },
    BCN: { name: "برشلونة", airport: "مطار برشلونة" },
    CDG: { name: "باريس", airport: "مطار باريس شارل ديغول" },
    BER: { name: "برلين", airport: "مطار برلين براندنبورغ" },
    ATH: { name: "أثينا", airport: "مطار أثينا" },
    LAX: { name: "لوس أنجلوس", airport: "مطار لوس أنجلوس" },
    GVA: { name: "شاموني", airport: "مطار جنيف" },
    ASE: { name: "أسبن", airport: "مطار مقاطعة بيتكين" },
  },
  es: {
    LHR: { name: "Londres", airport: "Aeropuerto de Londres-Heathrow" },
    JFK: { name: "Nueva York", airport: "Aeropuerto JFK de Nueva York" },
    FCO: { name: "Roma", airport: "Aeropuerto de Roma-Fiumicino" },
    BCN: { name: "Barcelona", airport: "Aeropuerto de Barcelona" },
    CDG: { name: "París", airport: "Aeropuerto de París-Charles de Gaulle" },
    BER: { name: "Berlín", airport: "Aeropuerto de Berlín Brandeburgo" },
    ATH: { name: "Atenas", airport: "Aeropuerto de Atenas" },
    LAX: { name: "Los Ángeles", airport: "Aeropuerto de Los Ángeles" },
    GVA: { name: "Chamonix", airport: "Aeropuerto de Ginebra" },
    ASE: { name: "Aspen", airport: "Aeropuerto del condado de Pitkin" },
  },
  fr: {
    LHR: { name: "Londres", airport: "Aéroport de Londres-Heathrow" },
    JFK: { name: "New York", airport: "Aéroport JFK de New York" },
    FCO: { name: "Rome", airport: "Aéroport de Rome-Fiumicino" },
    BCN: { name: "Barcelone", airport: "Aéroport de Barcelone" },
    CDG: { name: "Paris", airport: "Aéroport Paris-Charles de Gaulle" },
    BER: { name: "Berlin", airport: "Aéroport de Berlin-Brandebourg" },
    ATH: { name: "Athènes", airport: "Aéroport d'Athènes" },
    LAX: { name: "Los Angeles", airport: "Aéroport de Los Angeles" },
    GVA: { name: "Chamonix", airport: "Aéroport de Genève" },
    ASE: { name: "Aspen", airport: "Aéroport du comté de Pitkin" },
  },
  de: {
    LHR: { name: "London", airport: "Flughafen London Heathrow" },
    JFK: { name: "New York", airport: "Flughafen New York JFK" },
    FCO: { name: "Rom", airport: "Flughafen Rom-Fiumicino" },
    BCN: { name: "Barcelona", airport: "Flughafen Barcelona" },
    CDG: { name: "Paris", airport: "Flughafen Paris Charles de Gaulle" },
    BER: { name: "Berlin", airport: "Flughafen Berlin Brandenburg" },
    ATH: { name: "Athen", airport: "Flughafen Athen" },
    LAX: { name: "Los Angeles", airport: "Flughafen Los Angeles" },
    GVA: { name: "Chamonix", airport: "Flughafen Genf" },
    ASE: { name: "Aspen", airport: "Flughafen Pitkin County" },
  },
  it: {
    LHR: { name: "Londra", airport: "Aeroporto di Londra Heathrow" },
    JFK: { name: "New York", airport: "Aeroporto JFK di New York" },
    FCO: { name: "Roma", airport: "Aeroporto di Roma Fiumicino" },
    BCN: { name: "Barcellona", airport: "Aeroporto di Barcellona" },
    CDG: { name: "Parigi", airport: "Aeroporto di Parigi Charles de Gaulle" },
    BER: { name: "Berlino", airport: "Aeroporto di Berlino Brandenburg" },
    ATH: { name: "Atene", airport: "Aeroporto di Atene" },
    LAX: { name: "Los Angeles", airport: "Aeroporto di Los Angeles" },
    GVA: { name: "Chamonix", airport: "Aeroporto di Ginevra" },
    ASE: { name: "Aspen", airport: "Aeroporto di Pitkin County" },
  },
};

export function homeDestinationItemsFor(
  lang: string,
): Dictionary["homeDestinations"]["items"] {
  const localeLabels = LABELS[lang] ?? LABELS.en;
  const fallback = LABELS.en;

  return BASE.map((row) => {
    const label = localeLabels[row.code] ?? fallback[row.code];
    return {
      ...row,
      name: label.name,
      airport: label.airport,
    };
  });
}
