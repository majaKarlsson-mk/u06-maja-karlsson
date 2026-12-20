import type { SavedSite, Site } from "./types";

export function searchSites(sites: Readonly<SavedSite[]>, query: string): Site[] {
    const q = query.trim().toLowerCase();
    if (q === "") return [];
    return sites.filter(site => site.name.trim().toLowerCase().includes(q))
        .slice(0, 10);
}

export function addSavedSite(savedSites: Readonly<SavedSite[]>, site: Site, walkMinutes: number): SavedSite[] {
    if(savedSites.some(s => s.id === site.id)) {
        return savedSites.map(s => s.id === site.id ? { ...s, walkMinutes } : s);
    }
    return [...savedSites, {...site, walkMinutes }];
};

export function removeSaveSite(savedSites: Readonly<SavedSite[]>, siteId: number): SavedSite[]{
    return savedSites.filter(s => s.id !== siteId);
}