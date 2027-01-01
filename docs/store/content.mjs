// What the store images show and say. Headlines stay short: Google wants at most 20% of an image to be text.

/** One tram line, one stop per screenshot. */
export const STOPS = [
  { key: "tickets", city: "PHA", theme: "Light",
    en: "Tickets by SMS", cs: "Jízdenka přes SMS" },
  { key: "cities", city: "BR", theme: "Light",
    en: "13 Czech cities", cs: "13 českých měst" },
  { key: "history", city: "PHA", theme: "Light",
    en: "Your ticket history", cs: "Přehled všech jízdenek" },
  { key: "night", city: "OST", theme: "Dark",
    en: "Ready for the night tram", cs: "I na noční linku" },
  { key: "info", city: "OL", theme: "Light",
    en: "Rules and routes at hand", cs: "Pravidla i spoje po ruce" },
];

export const FEATURE = {
  en: ["SMS Ticket", "Public transport in 13 Czech cities"],
  cs: ["SMS jízdenka", "MHD ve 13 českých městech"],
};

// A fixed moment, so every run gives the same images
export const NOW = new Date("2026-09-16T16:20:00+02:00");

const minutesAgo = (minutes) => new Date(NOW.getTime() - minutes * 60_000).toISOString();

const CITY = {
  PHA: { en: "Prague", cs: "Praha" },
  BR: { en: "Brno", cs: "Brno" },
  OL: { en: "Olomouc", cs: "Olomouc" },
  PIL: { en: "Pilsen", cs: "Plzeň" },
};

const DAY = 24 * 60;

// city, ticket, validity text, price, minutes ago, minutes of validity for a confirmed ticket
const PURCHASES = [
  ["PHA", "PHA90min", "90 min", 55, 14, 90],
  ["BR", "BR99", "24 h", 99, 310, DAY],
  ["PHA", "PHA30min", "30 min", 42, 2 * DAY + 95],
  ["OL", "DPMO", "50 min", 27, 5 * DAY + 400],
  ["PHA", "PHA24h", "24 h", 150, 9 * DAY + 480],
  ["PIL", "PMDP35M", "35 min", 28, 19 * DAY + 130],
  ["PHA", "PHA30min", "30 min", 42, 23 * DAY + 520],
  ["BR", "BR29", "75 min", 29, 30 * DAY + 60],
  ["BR", "BR29", "75 min", 29, 31 * DAY + 210],
  ["PHA", "PHA90min", "90 min", 55, 38 * DAY + 45],
];

export const history = (lang) => ({
  version: 3,
  purchases: PURCHASES.map(([city, ticketId, timeText, price, ago, valid], i) => ({
    id: `00000000-0000-4000-8000-${String(i + 1).padStart(12, "0")}`,
    cityId: city,
    cityName: CITY[city][lang],
    ticketId,
    timeText,
    price,
    preparedAt: minutesAgo(ago + 1),
    ...(valid && { validFrom: minutesAgo(ago), validUntil: minutesAgo(ago - valid), validitySource: "confirmed" }),
  })),
});

export const settings = (lang, stop) => ({
  Language: lang === "cs" ? "Czech" : "English",
  Theme: stop.theme,
  LastCitySelected: stop.city,
  FavoriteTicketIds: "PHA30min,PHA90min,BR29",
  CityTicketPHA: "PHA90min",
  CityTicketBR: "BR29",
  CityTicketOL: "DPMO",
  CityTicketOST: "DPO70",
});
