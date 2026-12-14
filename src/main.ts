import type { State } from "./types";
import "./style.css";
import { departureURL, fetchJson, SITES_URL } from "./api";
import { parseSites } from "./parse";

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

const el = {
  loadButton: findButton("#load-button"),
  loadLabel: find(".load-button__label"),
  status: find("#status"),
  savedSitesList: find("#saved-stops"),
  siteForm: find("#site-form"),
  searchInput: find("#site-search"),
  searchResults: find("#search-results")
};

// ---------- 2. state – allt appen vet just nu ----------

// state innehåller bara appens egna typer, aldrig unknown.
// Exemplet vet väldigt lite. Vilka lägen kan din app vara i, och vad vet den i varje läge?
const state: State = {
  departures: [],
  sites: [],
  savedSites: [],
  selectedSiteId: null,
  load: { kind: "idle" },
}
// const state: { items: ListItem[]; skipped: number } = {
//   items: [],
//   skipped: 0,
// };

// ---------- 3. Actions – de enda funktionerna som ändrar något ----------

// Ritar det som finns i state just nu.
function render(): void {
  // renderList(el.list, state.items);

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
  state.load = { kind: "loading" };
  try {
    const data = await fetchJson(SITES_URL, 10);
    const parsed = parseSites(data);
    state.sites = parsed.items;
    el.status.textContent = `Hämtade: ${parsed.items.length} hållplatser`;
    state.load = { kind: "loaded" };
  } catch (error) {
    if (error instanceof Error){
        console.error(`Något gick fel vid hämtningen av hållplatserna: ${error.message}`);
        state.load = { kind: "error", message: error.message }
      }
    state.load = { kind: "error", message: "Okänt fel" };
    el.status.textContent = "Det gick inte att hämta hållplatserna";
  }
  
}

// Hela vägen, i tre rader: hämta utifrån, gå över gränsen, spara i state.
async function load(): Promise<void> {
  setButtonState("loading");

  try {
    // const data = await fetchJson(url, latency); // utifrån: unknown
    // const parsed = parseList(data); // gränsen: unknown in, appens typer ut
    // state.items = parsed.items; // appen: härifrån litar vi på typerna
    // state.skipped = parsed.skipped;

    render();
    setButtonState("success");
    console.log(await fetchJson(departureURL(1003), 5))
  } catch (error) {
    // Det som kastas är också unknown.
    const message = error instanceof Error ? error.message : String(error);
    setButtonState("error");
    el.status.textContent = `Kunde inte ladda data (${message}).`;
  }
}




// ---------- 4. Wiring – lyssna på vad användaren vill, anropa en action ----------

void loadSites();
console.log(state)
el.loadButton.addEventListener("click", () => void load());
