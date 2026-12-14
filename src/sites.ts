import type { Site } from "./types";

export function searchSites(sites: Site[], query: string): Site[] {
    const q = query.trim().toLowerCase();
    return sites.filter(site => site.name.trim().toLowerCase().includes(q));
}