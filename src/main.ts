import type { Site, State } from "./types";
import "./style.css";
import { departureURL, fetchJson, SITES_URL } from "./api";
import { parseDepartures, parseSites, parseSavedSites } from "./parse";
import { addSavedSite, searchSites } from "./sites";
import { createDepartureElement, createSavedSiteElement, createSiteElement, renderList } from "./render";
import { catchChance } from "./catch";
import { readStorage, writeToStorage, SAVE_SITES_KEY } from "./storage";

// Vilken data som laddas: ?source=events (standard) | trasig | sl | broken
// Vilken hållplats, när källan är sl: ?site=1002
// Hur långsamt nätet låtsas vara: ?latency=1500 (millisekunder, standard 800)
// const params = new URLSearchParams(location.search);
// const url = urlFor(params.get("source"), params.get("site") ?? "1002");
// const latency = Number(params.get("latency") ?? 800);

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
// Exemplet vet väldigt lite. Vilka lägen kan din app vara i, och vad vet den i varje läge?
const state: State = {
  departures: [],
  sites: [],
  savedSites: [],
  selectedSiteId: null,
  sitesLoad: { kind: "idle" },
  departuresLoad: { kind: "idle" },
  query: "",
}
// const state: { items: ListItem[]; skipped: number } = {
//   items: [],
//   skipped: 0,
// };

// ---------- 3. Actions – de enda funktionerna som ändrar något ----------

// Ritar det som finns i state just nu.
function render(): void {
 // Bör kanske ligga här så de visas när man klikcar ladda data? sen ändra searchsite
  const now = new Date();

  if (state.query.trim() === "") {
    el.searchResults.replaceChildren();
  } else {
    renderList(el.searchResults, searchSites(state.sites, state.query), createSiteElement);
  }
  

  const walkMinutes = state.savedSites.find(s => s.id === state.selectedSiteId)?.walkMinutes ?? 0;
  renderList(el.departureList, state.departures, (departure, i) => createDepartureElement(departure, catchChance(departure, walkMinutes, now), i));

  renderList(el.savedSitesList, state.savedSites, createSavedSiteElement); 

  // const skipped = state.skipped > 0 ? ` ${state.skipped} gick inte att använda.` : "";
  // el.status.textContent = `Visar ${state.items.length} rader.${skipped}`;
}

type ButtonState = "idle" | "loading" | "success" | "error";

const BUTTON_LABEL: Record<ButtonState, string> = {
  idle: "Ladda data",
  loading: "Laddar…",
  success: "Klart!",
  error: "Försök igen",
};

let resetTimer: number | undefined;

// TypeScript säger bara vilket läge knappen är i. style.css bestämmer hur läget ser ut.
function setButtonState(buttonState: ButtonState): void {
  el.loadButton.dataset.state = buttonState;
  el.loadLabel.textContent = BUTTON_LABEL[buttonState];
  el.loadButton.disabled = buttonState === "loading";

  // "Klart!" är ett ögonblick: tillbaka till vila efter 1,5 sekunder.
  window.clearTimeout(resetTimer);
  if (buttonState === "success") {
    resetTimer = window.setTimeout(() => setButtonState("idle"), 1500);
  }
}

async function loadSites(): Promise<void> {
  el.status.textContent = "Hämtar hållplatser";
  state.sitesLoad = { kind: "loading" };
  try {
    const data = await fetchJson(SITES_URL, 10);
    const parsed = parseSites(data);
    state.sites = parsed.items;
    el.status.textContent = `Hämtade: ${parsed.items.length} hållplatser`;
    state.sitesLoad = { kind: "loaded" };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state.sitesLoad = { kind: "error", message: message };
    el.status.textContent = "Det gick inte att hållplateserna";
  }
  
}

async function loadDepartures(siteId: number): Promise<void> {
  state.departuresLoad = { kind: "loading" };
  el.status.textContent = "Hämtar avgångar";
  try {
    const departures = parseDepartures(
      await fetchJson(departureURL(siteId), 10),
    );
    state.departures = departures.items;
    state.departuresLoad = { kind: "loaded" };
    el.status.textContent = `Hämtade: ${departures.items.length} avgångar`;
    render()
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    state.departuresLoad = { kind: "error", message: message };
    el.status.textContent = "Det gick inte att hämta avgångarna";
    }
}

function saveSite(site: Site, walkMinutes: number): void {
  state.savedSites = addSavedSite(state.savedSites, site, walkMinutes);
  writeToStorage(SAVE_SITES_KEY, state.savedSites);
  render();
}

function loadSavedSites(): void {
  try {
    const parsed = parseSavedSites(readStorage(SAVE_SITES_KEY));
    state.savedSites = parsed.items;
    if (parsed.skipped > 0) {
      el.status.textContent = `${parsed.skipped} sparade hållplatser gick inte att hämta`;
    }
  } catch {
    state.savedSites = [];
    el.status.textContent = "Dina sparade hållplatser gick inte att läsa"
  }
  render();
}

// Hela vägen, i tre rader: hämta utifrån, gå över gränsen, spara i state.
async function load(): Promise<void> {
  setButtonState("loading");

  try {
    // const data = await fetchJson(url, latency); // utifrån: unknown
    // const parsed = parseList(data); // gränsen: unknown in, appens typer ut
    // state.items = parsed.items; // appen: härifrån litar vi på typerna
    // state.skipped = parsed.skipped;
    await loadSites();

    render();
    setButtonState("success");
  } catch (error) {
    // Det som kastas är också unknown.
    const message = error instanceof Error ? error.message : String(error);
    setButtonState("error");
    el.status.textContent = `Kunde inte ladda data (${message}).`;
  }
}

function setQuery(query: string): void {
  state.query = query;
  render();
}




// ---------- 4. Wiring – lyssna på vad användaren vill, anropa en action ----------

loadSavedSites();
void loadSites();


el.loadButton.addEventListener("click", () => void load());

el.siteForm.addEventListener("submit", (event) => event.preventDefault());
el.searchInput.addEventListener("input", () => setQuery(el.searchInput.value));

// Lyssnare på sitelist resultaren
el.searchResults.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button) return;

  const listItem = button.closest("li[data-site-id]");
  if (!(listItem instanceof HTMLElement)) return;

  const siteId = Number(listItem.dataset.siteId);
  if (!siteId) return;

  const site = state.sites.find(s => s.id === siteId);
  if(!site) return;
  
  el.saveDialog.dataset.siteId = String(siteId);
  el.saveDialogTitle.textContent = `Ange gångtiden till hållplatsen: ${site.name}`;
  el.walkInput.value = "";
  el.saveDialog.returnValue = "";
  el.saveDialog.showModal();
});

// Lyssnare för dialog
el.saveDialog.addEventListener("close", () => {
  if (el.saveDialog.returnValue !== "save") return;
  
  const siteId = Number(el.saveDialog.dataset.siteId);
  const site = state.sites.find(s => s.id === siteId);
  if (!site) return;

  el.searchInput.value = "";
  state.query = "";

  state.selectedSiteId = site.id;
  saveSite(site, el.walkInput.valueAsNumber);
  void loadDepartures(site.id);
});

el.cancelButton.addEventListener("click", () => el.saveDialog.close("cancel"));

// Sparade avgångar
el.savedSitesList.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("button");
  if (!button) return;

  const listItem = button.closest("li[data-site-id]");
  if (!(listItem instanceof HTMLElement)) return;

  const siteId = Number(listItem.dataset.siteId);
  if (!siteId) return
  state.selectedSiteId = siteId;
  void loadDepartures(siteId);
})
 