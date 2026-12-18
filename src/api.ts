import type { DepartureSource } from "./types";
import { parseDepartures, parseSites } from "./parse";

export const SITES_URL = "/data/sites.json";

export function departureURL(siteId: number): string {
  return `https://transport.integration.sl.se/v1/sites/${siteId}/departures`;
}

// Svaret är unknown. TypeScript kan inte veta vad som kommer över nätet.
// Det är din kod som ska kontrollera svaret innan resten av appen använder det.
export async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  // Vites utvecklingsserver svarar med index.html när en fil saknas. Det är inte data.
  if (!response.headers.get("content-type")?.includes("json")) {
    throw new Error("svaret är inte JSON");
  }

  const data: unknown = await response.json();
  return data;
}


export function createHTTPSource(
  sitesURL: string,
  departuresURL: (siteId: number) => string,
): DepartureSource {
  return {
    getSites: async () => parseSites(await fetchJson(sitesURL)),
    getDepartures: async (siteId) => parseDepartures(await fetchJson(departuresURL(siteId))),
  };
}