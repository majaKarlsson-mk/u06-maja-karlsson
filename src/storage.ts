import type { SavedSite, SavedSitesStore } from "./types";
import { parseSavedSites } from "./parse";

export function createLocalStore(storage: Storage, key: string): SavedSitesStore {
    return {
        load() {
            const raw = storage.getItem(key);
            return parseSavedSites(raw === null ? null : JSON.parse(raw));
        },
        save(sites: SavedSite[]) {
            storage.setItem(key, JSON.stringify(sites));
        },
    };
}
