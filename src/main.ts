import type { SavedSite, Site, State } from "./types";
import "./style.css";
import { createHTTPSource, departureURL, SITES_URL } from "./api";
import { addSavedSite, removeSaveSite } from "./sites";
import { createSavedSiteElement, renderDepartures, renderList, renderRefreshButton, renderSearchResults } from "./render";
import { createLocalStore} from "./storage";
import { errorMessage } from "./utils";



function departuresUrlFor(source: string | null): (siteId: number) => string {
  if (source === "trasig") return () => "/data/departures-trasig.json";
  return departureURL;
}

const params = new URLSearchParams(location.search);
const source = createHTTPSource(SITES_URL, departuresUrlFor(params.get("source")));
const store = createLocalStore(localStorage, "savedSite");


// ---------- 1. el – alla delar av sidan som vi uppdaterar ----------

function find(selector: string): HTMLElement {
  const found = document.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Hittar inte ${selector} i index.html`);
  return found;
}

function findButton(selector: string): HTMLButtonElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLButtonElement)) throw new Error(`${selector} är inte en knapp`);
  return found;
}

function findInput(selector: string): HTMLInputElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLInputElement)) throw new Error(`${selector} är inte ett input element`);
  return found;
}

function findDialog(selector: string): HTMLDialogElement {
  const found = document.querySelector(selector);
  if (!(found instanceof HTMLDialogElement)) throw new Error(`${selector} är inte en dialog`);
  return found;
}

const el = {
  loadButton: findButton("#load-button"),
  loadLabel: find(".load-button__label"),
  status: find("#status"),
  savedSitesList: find("#saved-stops"),
  siteForm: find("#site-form"),
  searchInput: findInput("#site-search"),
  searchResults: find("#search-results"),
  departureList: find("#departures"),
  saveDialog: findDialog("#save-dialog"),
  saveDialogTitle: find("#save-dialog-title"),
  walkInput: findInput("#walk-minutes"),
  cancelButton: findButton("#cancel-button"),
};

// ---------- 2. state – allt appen vet just nu ----------

// state innehåller bara appens egna typer, aldrig unknown.

const state: State = {
  departures: { kind: "idle" },
  sites: { kind: "idle" },
  savedSites: [],
  selectedSiteId: null,
  query: "",
  notice: "Välj en hållplats för att se avgångar.",
}

// ---------- 3. Actions – de enda funktionerna som ändrar något ----------

function findSite(siteId: number): Site | undefined {
  if (state.sites.kind !== "loaded") return undefined;
  return state.sites.data.find(s => s.id === siteId);
 }

// Ritar det som finns i state just nu.
function render(): void {

  const now = new Date();
  const walkMinutes = state.savedSites.find(s => s.id === state.selectedSiteId)?.walkMinutes ?? 0;

  el.status.textContent = state.notice ?? "";
  renderRefreshButton(el.loadButton, el.loadLabel, state.departures);
  renderSearchResults(el.searchResults, state.sites, state.query);
  renderDepartures(el.departureList, state.departures, walkMinutes, now);
  renderList(el.savedSitesList, state.savedSites, createSavedSiteElement);
}

async function loadSites(): Promise<void> {
  state.sites = { kind: "loading" };
  render();
  try {
    const parsed = await source.getSites();
    state.sites = { kind: "loaded", data: parsed.items, skipped: parsed.skipped };

  } catch (error) {
    state.sites = { kind: "error", message: errorMessage(error) };
  }
  render();
}

async function loadDepartures(siteId: number): Promise<void> {
  state.departures = { kind: "loading" };
  render();
  try {
    const parsed = await source.getDepartures(siteId);
    if (siteId !== state.selectedSiteId) return; // undvik att anropa nya avgångar om användaren har hunnit välja något annat innan svaret har kommit.
    state.departures = { kind: "loaded", data: parsed.items, skipped: parsed.skipped };

  } catch (error) {
    if (siteId !== state.selectedSiteId) return;
    state.departures = { kind: "error", message: errorMessage(error) };
  }
  render();
}

function updateSavedSites(change: (sites: SavedSite[]) => SavedSite[]): void {
  state.savedSites = change(state.savedSites);
  try {
    store.save(state.savedSites);
    state.notice = null;
  } catch {
    state.notice = "Ändringen kunde inte sparas."
  }
  render();
}

function saveSite(site: Site, walkMinutes: number): void {
  updateSavedSites(sites => addSavedSite(sites, site, walkMinutes))
}

function removeSite(siteId: number): void {
  if (state.selectedSiteId === siteId) {
    state.selectedSiteId = null;
    state.departures = { kind: "idle" };
  }
  updateSavedSites(sites => removeSaveSite(sites, siteId));
}

function loadSavedSites(): void {
  try {
    const parsed = store.load();
    state.savedSites = parsed.items;
    if (parsed.skipped > 0) {
      state.notice = `${parsed.skipped} sparade hållplatser gick inte att hämta`;
    }
  } catch {
    state.savedSites = [];
    state.notice = "Dina sparade hållplatser gick inte att läsa"
  }
  render();
}

function setQuery(query: string): void {
  state.query = query;
  render();
}

function selectSite(siteId: number): void {
  state.selectedSiteId = siteId;
  state.notice = null;
  void loadDepartures(siteId);
}

function refreshDepartures(): void {
  if (state.selectedSiteId === null) return;
  void loadDepartures(state.selectedSiteId);
}

function confirmSave(site: Site, walkMinutes: number): void {
  state.query = "";
  selectSite(site.id);
  saveSite(site, walkMinutes);
}

// ---------- 4. Wiring – lyssna på vad användaren vill, anropa en action ----------

function onSiteClick(
  list: HTMLElement,
  handler: (siteId: number, button: HTMLButtonElement) => void,
): void {
  list.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    
    const button = event.target.closest("button");
    if (!button) return;

    const listItem = button.closest("li[data-site-id]");
    if (!(listItem instanceof HTMLElement)) return;

    const siteId = Number(listItem.dataset.siteId);
    if (!siteId) return;

    handler(siteId, button);
  })
}

loadSavedSites();
void loadSites();

el.loadButton.addEventListener("click", refreshDepartures);

el.siteForm.addEventListener("submit", (event) => event.preventDefault());
el.searchInput.addEventListener("input", () => setQuery(el.searchInput.value));

// Lyssnare på sitelist resultaren
onSiteClick(el.searchResults, (siteId) => {
  const site = findSite(siteId);
  if (!site) return; 

  el.saveDialog.dataset.siteId = String(siteId);
  el.saveDialogTitle.textContent = `Ange gångtiden till hållplatsen: ${site.name}`;
  el.walkInput.value = "";
  el.saveDialog.returnValue = "";
  el.saveDialog.showModal();
});

// Lyssnare för dialog
el.saveDialog.addEventListener("close", () => {
  if (el.saveDialog.returnValue !== "save") return;
  
  const site = findSite(Number(el.saveDialog.dataset.siteId));
  if (!site) return;

  el.searchInput.value = "";
  confirmSave(site, el.walkInput.valueAsNumber);
});

el.cancelButton.addEventListener("click", () => el.saveDialog.close("cancel"));

// Sparade avgångar
onSiteClick(el.savedSitesList, (siteId, button) => {
  if (button.dataset.action === "remove") {
    removeSite(siteId);
  } else {
    selectSite(siteId)
  }
});

 