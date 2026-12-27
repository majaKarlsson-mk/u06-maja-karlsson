// Gränsen. Här går datan utifrån över till appens egna typer.
//
// In kommer unknown: svaret från fetch, och det som låg i localStorage.
// Ut kommer typerna från types.ts, eller ett besked om att datan inte gick att använda.
//
// Gränsen gör två saker:
//
//   1. Kontrollerar. Är det ett objekt? Finns fälten? Har de rätt typ?
//      Det är här dina type guards bor.
//
//   2. Översätter. Datan utifrån byggs om till appens språk.
//      Ta bara med det appen använder, och ge det appens egna namn.
//
// Ingen annan fil läser rådata. Allt innanför gränsen litar på typerna,
// och behöver därför inte kontrollera något en gång till.

import { TRANSPORT_MODES, type Departure, type Site, type TransportMode, type Status, type ParsedList, type SavedSite } from "./types";
import { countMinutesBetween } from "./catch";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isTransportMode(value: unknown): value is TransportMode {
  return TRANSPORT_MODES.some(mode => mode === value);
}

function parseDate(value:unknown): Date | null {
  if (typeof value !== "string") return null;

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseDeparture(data: unknown): Departure | null {
  if (!isRecord(data)) return null;
  if (typeof data.destination !== "string" || data.destination.trim() === "") return null;

  if (!isRecord(data.line)) return null;
  const { designation, transport_mode } = data.line;
  if(typeof designation !== "string" || !isTransportMode(transport_mode)) return null;

  const scheduled = parseDate(data.scheduled);
  if (!scheduled) return null;

  const expected = parseDate(data.expected);
 
  let status: Status;
  if (data.state === "CANCELLED") {
    status = { kind: "cancelled", scheduled };
  } else if (expected && countMinutesBetween(scheduled, expected) >= 1) {
    status = { kind: "late", scheduled, expected };
  } else {
    status = { kind: "onTime", time: expected ?? scheduled };
  }

  return {
    line: designation,
    mode: transport_mode,
    destination: data.destination,
    status
  }

}

function parseEach<T>(rawList: unknown[], parseItem: (raw: unknown) => T | null) {
  const parsed = rawList.map(parseItem);
  const items = parsed.filter(item => item !== null);
  return { items, skipped: parsed.length - items.length };
}

export function parseDepartures(data: unknown): ParsedList<Departure> {
  if (!isRecord(data) || !Array.isArray(data.departures)) {
    throw new Error("Svaret innehåller inga avgångar");
    
  }
  return parseEach(data.departures, parseDeparture)
}

function parseSite(value: unknown): Site | null {
  if (!isRecord(value)) return null;
  if ((typeof value.id !== "number" || typeof value.name !== "string" || value.name.trim() === "")) return null;

  return { id: value.id, name: value.name }
}

export function parseSites(data: unknown): ParsedList<Site>{
  if (!Array.isArray(data)) throw new Error("Listan för hållplatser saknas");
  return parseEach(data, parseSite);
}

function parseSavedSite(value: unknown): SavedSite | null {
  const site = parseSite(value);
  if (!site || !isRecord(value)) return null;

  const { walkMinutes } = value;
  if (typeof walkMinutes !== "number" || !Number.isFinite(walkMinutes) || walkMinutes < 0) return null;

  return {...site, walkMinutes };
}

export function parseSavedSites(data: unknown): ParsedList<SavedSite> {
  if (data === null) return { items: [], skipped: 0 };
  if (!Array.isArray(data)) throw new Error("Sparade hållplatser har fel format");

  return parseEach(data, parseSavedSite);
}

