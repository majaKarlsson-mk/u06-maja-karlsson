export const SAVE_SITES_KEY = "savedSite";

export function readStorage(key: string): unknown {
    const raw = localStorage.getItem(key);
    return raw === null ? null : JSON.parse(raw);
}

export function writeToStorage(key: string, value: unknown): void {
    localStorage.setItem(key, JSON.stringify(value));
}