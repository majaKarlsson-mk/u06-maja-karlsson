import type { Site } from "./types";

export function searchSites(sites: Site[], query: string): Site[] {
    const q = query.trim().toLowerCase();
    if (q === "") return [];
    return sites.filter(site => site.name.trim().toLowerCase().includes(q))
        .slice(0, 10);
}