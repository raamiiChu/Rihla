type City = { id: string; lat: number; lon: number };

/** Four stops from the route table in travel order, for the arcs. */
const CITIES: City[] = [
  { id: "tangier", lat: 35.76, lon: -5.83 },
  { id: "mecca", lat: 21.42, lon: 39.83 },
  { id: "delhi", lat: 28.61, lon: 77.21 },
  { id: "quanzhou", lat: 24.87, lon: 118.68 },
];

export type { City };
export { CITIES };
