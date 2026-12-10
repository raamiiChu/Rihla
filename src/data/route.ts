import { type Coordinates, STOPS } from "./stops";
import { STATION_WEIGHTS, type StationId } from "./timeline";

/**
 * Places the route passes through that are not stations. No narration is
 * shown for them; they keep the line on the globe close to the journey.
 */
export type WaypointId =
  | "tlemcen"
  | "algiers"
  | "bejaia"
  | "tunis"
  | "tripoli"
  | "alexandria"
  | "cairo"
  | "jerusalem"
  | "damascus"
  | "medina"
  | "najaf"
  | "basra"
  | "isfahan"
  | "shiraz"
  | "baghdad"
  | "tabriz"
  | "aden"
  | "zeila"
  | "mogadishu"
  | "mombasa"
  | "kilwa"
  | "dhofar"
  | "qalhat"
  | "hormuz"
  | "alanya"
  | "antalya"
  | "konya"
  | "sinop"
  | "caffa"
  | "astrakhan"
  | "constantinople"
  | "newSaray"
  | "bukhara"
  | "daulatabad"
  | "cambay"
  | "calicut"
  | "ceylon"
  | "chittagong"
  | "samudra"
  | "quilon"
  | "aleppo"
  | "sardinia"
  | "tenes"
  | "ceuta"
  | "gibraltar"
  | "malaga"
  | "granada"
  | "marrakesh"
  | "sijilmasa"
  | "taghaza"
  | "walata"
  | "maliCapital"
  | "gao"
  | "takedda"
  | "tuwat";

/** Any place on the route: a station's town or a waypoint. */
export type PlaceId = StationId | WaypointId;

/**
 * One step of the route. `{ station }` marks the visit that is the station;
 * passing the same town again (Mecca, the Maldives, Fez) is `{ place }`.
 * A waypoint cannot be written as `{ station }`.
 */
export type Visit = { station: StationId } | { place: PlaceId };

/**
 * Where each waypoint is. Stations are not repeated here: their coordinates
 * come from `STOPS`. Uncertain sites carry a comment naming the candidate.
 */
export const WAYPOINTS: Record<WaypointId, Coordinates> = {
  tlemcen: { lat: 34.88, lon: -1.32 },
  algiers: { lat: 36.75, lon: 3.06 },
  bejaia: { lat: 36.75, lon: 5.06 },
  tunis: { lat: 36.81, lon: 10.18 },
  tripoli: { lat: 32.89, lon: 13.19 },
  alexandria: { lat: 31.2, lon: 29.92 },
  cairo: { lat: 30.04, lon: 31.24 },
  jerusalem: { lat: 31.78, lon: 35.23 },
  damascus: { lat: 33.51, lon: 36.29 },
  medina: { lat: 24.47, lon: 39.61 },
  najaf: { lat: 31.99, lon: 44.33 },
  basra: { lat: 30.51, lon: 47.81 },
  isfahan: { lat: 32.65, lon: 51.67 },
  shiraz: { lat: 29.59, lon: 52.58 },
  baghdad: { lat: 33.31, lon: 44.36 },
  tabriz: { lat: 38.08, lon: 46.29 },
  aden: { lat: 12.79, lon: 45.02 },
  zeila: { lat: 11.35, lon: 43.47 },
  mogadishu: { lat: 2.05, lon: 45.32 },
  mombasa: { lat: -4.04, lon: 39.67 },

  // Kilwa Kisiwani, the island town.
  kilwa: { lat: -8.96, lon: 39.51 },

  // Zafar, the ruins at Al-Baleed near Salalah.
  dhofar: { lat: 17.01, lon: 54.13 },

  // The ruined city, not the modern village.
  qalhat: { lat: 22.69, lon: 59.38 },

  // New Hormuz, on the island.
  hormuz: { lat: 27.06, lon: 56.46 },
  alanya: { lat: 36.54, lon: 32.0 },
  antalya: { lat: 36.9, lon: 30.7 },
  konya: { lat: 37.87, lon: 32.48 },
  sinop: { lat: 42.03, lon: 35.15 },

  // Today's Feodosia.
  caffa: { lat: 45.03, lon: 35.38 },
  astrakhan: { lat: 46.35, lon: 48.04 },
  constantinople: { lat: 41.01, lon: 28.98 },

  // Uncertain: the usual identification, the site at Tsarev on the Akhtuba.
  newSaray: { lat: 48.65, lon: 45.37 },
  bukhara: { lat: 39.77, lon: 64.42 },
  daulatabad: { lat: 19.94, lon: 75.21 },

  // Today's Khambhat.
  cambay: { lat: 22.31, lon: 72.62 },
  calicut: { lat: 11.25, lon: 75.78 },

  // The island stands for the whole visit: Adam's Peak, which he climbed.
  ceylon: { lat: 6.81, lon: 80.5 },
  chittagong: { lat: 22.34, lon: 91.83 },

  // Approximate: Samudera Pasai, east of today's Lhokseumawe.
  samudra: { lat: 5.15, lon: 97.25 },

  // Today's Kollam.
  quilon: { lat: 8.89, lon: 76.61 },
  aleppo: { lat: 36.2, lon: 37.16 },

  // The island stands for the stop at sea; the port is not named. Cagliari.
  sardinia: { lat: 39.22, lon: 9.12 },
  tenes: { lat: 36.51, lon: 1.31 },
  ceuta: { lat: 35.89, lon: -5.32 },
  gibraltar: { lat: 36.14, lon: -5.35 },
  malaga: { lat: 36.72, lon: -4.42 },
  granada: { lat: 37.18, lon: -3.6 },
  marrakesh: { lat: 31.63, lon: -7.99 },

  // The ruins beside Rissani.
  sijilmasa: { lat: 31.28, lon: -4.28 },

  // The abandoned salt workings.
  taghaza: { lat: 23.6, lon: -5.0 },
  walata: { lat: 17.3, lon: -7.03 },

  // Uncertain: he neither names nor locates it. Niani, one candidate among
  // several; the copy never names the place.
  maliCapital: { lat: 11.38, lon: -8.38 },
  gao: { lat: 16.27, lon: -0.04 },

  // Uncertain: the ruins at Azelik, the usual identification.
  takedda: { lat: 17.52, lon: 6.78 },

  // Buda (Bouda), the oasis in Tuwat where he stopped.
  tuwat: { lat: 28.02, lon: -0.43 },
};

/**
 * The whole journey in order, from Tangier to Fez. The order follows ORIAS,
 * with AramcoWorld (Bullis, "The Longest Hajj") where ORIAS is silent.
 */
export const ROUTE: readonly Visit[] = [
  // 1325–1326: along North Africa to Egypt and Syria, then the first hajj.
  { station: "tangier" },
  { place: "tlemcen" },
  { place: "algiers" },
  { place: "bejaia" },
  { place: "tunis" },
  { place: "tripoli" },
  { place: "alexandria" },
  { place: "cairo" },
  { place: "jerusalem" },
  { place: "damascus" },
  { place: "medina" },
  { station: "mecca" },

  // Iraq and Persia, back to Mecca.
  { place: "najaf" },
  { place: "basra" },
  { place: "isfahan" },
  { place: "shiraz" },
  { place: "baghdad" },
  { place: "tabriz" },
  { place: "baghdad" },
  { place: "mecca" },

  // Down the Red Sea and the East African coast.
  { place: "aden" },
  { place: "zeila" },
  { place: "mogadishu" },
  { place: "mombasa" },
  { place: "kilwa" },
  // Inferred: Dhofar from AramcoWorld, Qalhat from ORIAS, Hormuz "probably"
  // in ORIAS.
  { place: "dhofar" },
  { place: "qalhat" },
  { place: "hormuz" },
  { place: "mecca" },

  // Anatolia, the Black Sea and the Golden Horde.
  { place: "cairo" },
  { place: "damascus" },
  { place: "alanya" },
  { place: "antalya" },
  { place: "konya" },
  { place: "sinop" },
  { place: "caffa" },
  { place: "astrakhan" },
  { place: "constantinople" },
  { place: "astrakhan" },
  { place: "newSaray" },

  // Central Asia to India.
  { place: "bukhara" },
  { station: "samarkand" },
  { station: "delhi" },

  // The embassy towards China, by way of the Maldives.
  { place: "daulatabad" },
  { place: "cambay" },
  { place: "calicut" },
  { station: "maldives" },
  { place: "ceylon" },
  // Inferred: AramcoWorld has him back in the Maldives before Bengal.
  { place: "maldives" },
  { place: "chittagong" },
  { place: "samudra" },
  { station: "quanzhou" },

  // The way home.
  { place: "samudra" },
  { place: "quilon" },
  { place: "calicut" },
  { place: "dhofar" },
  { place: "hormuz" },
  { place: "baghdad" },
  { place: "damascus" },
  { place: "aleppo" },
  { place: "cairo" },
  { place: "mecca" },
  // Inferred: ORIAS only says he left Egypt in a small ship.
  { place: "cairo" },
  { place: "tunis" },
  { place: "sardinia" },
  { place: "tenes" },
  // 1349: AramcoWorld's order; ORIAS first reaches Fez in 1351. To be
  // checked against Gibb before the copy is written.
  { place: "fez" },

  // Al-Andalus.
  { place: "tangier" },
  { place: "ceuta" },
  { place: "gibraltar" },
  { place: "malaga" },
  { place: "granada" },
  { place: "marrakesh" },
  { place: "fez" },

  // Across the Sahara to Mali and back.
  { place: "sijilmasa" },
  { place: "taghaza" },
  { place: "walata" },
  { place: "maliCapital" },
  { station: "timbuktu" },
  // AramcoWorld's gloss; his own words are "a town whose name I forget".
  { place: "gao" },
  { place: "takedda" },
  { place: "tuwat" },
  { place: "sijilmasa" },
  { station: "fez" },
];

/** Whether a place is one of the stations, which `STOPS` locates. */
export const isStationId = (id: PlaceId): id is StationId => {
  return STATION_WEIGHTS.some(({ id: stationId }) => stationId === id);
};

/** The place a visit goes to, whether or not it is the station. */
export const getVisitPlace = (visit: Visit): PlaceId => {
  if ("station" in visit) {
    return visit.station;
  }

  return visit.place;
};

/** A place's coordinates, from `STOPS` for stations and `WAYPOINTS` otherwise. */
export const getPlaceCoordinates = (id: PlaceId): Coordinates => {
  if (isStationId(id)) {
    return STOPS[id].coordinates;
  }

  return WAYPOINTS[id];
};
