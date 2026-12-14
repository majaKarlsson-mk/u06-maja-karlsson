export const SITES_URL = "/data/sites.json";

export function departureURL(siteId: number): string {
  return `https://transport.integration.sl.se/v1/sites/${siteId}/departures`;
}
// Låtsas att nätet är långsamt, så att laddningsläget hinner synas.
function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Svaret är unknown. TypeScript kan inte veta vad som kommer över nätet.
// Det är din kod som ska kontrollera svaret innan resten av appen använder det.
export async function fetchJson(url: string, latency: number): Promise<unknown> {
  await wait(latency);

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
