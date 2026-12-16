// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import { countMinutesBetween, getDepartureTime } from "./catch";
import type { CatchChance, Departure, LoadState, SavedSite, Site, Status, TransportMode } from "./types";
import { assertNever } from "./utils";
import { catchChance } from "./catch";
import { searchSites } from "./sites";

const MODE_LABEL: Record<TransportMode, string> = {
  BUS: "Buss",
  METRO: "Tunnelbana",
  TRAIN: "Tåg",
  TRAM: "Spårvagn",
  FERRY: "Färja",
  SHIP: "Båt",
  TAXI: "Taxi"
}

export function createSiteElement(site: Site, index: number): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "search-result";
  li.style.setProperty("--i", String(index));
  li.dataset.siteId = String(site.id);

  const siteName = document.createElement("span");
  siteName.className = "search-result__name";
  siteName.textContent = site.name;

  const saveBtn = createButton("Spara hållplats", "search-result__button");

  li.append(siteName, saveBtn);
  return li;
}

function statusText(status: Status): string {
  switch(status.kind) {
    case "onTime":
      return "I tid";
    case "late":
      return `${countMinutesBetween(status.scheduled, status.expected)} min sen`;
    case "cancelled":
      return "Inställd";
      default: 
        return assertNever(status);
  }
}

function createButton(text: string, className: string){
  const button = document.createElement("button");
  button.className = className;
  button.textContent = text;
  return button;
}

export function createSavedSiteElement(site: SavedSite) {
  const li = document.createElement("li");
  li.dataset.siteId = String(site.id);
  // TODO kanske ändra klassnamnen.
  li.className = "search-result";
  const siteName = document.createElement("span");
  siteName.className = "search-result__name";
  siteName.textContent = site.name;

  const showDeparturesBtn = createButton("Visa avgångar", "search-result__button");
  showDeparturesBtn.dataset.action = "show";

  const removeBtn = createButton("Ta bort", "search-result__button");
  removeBtn.dataset.action = "remove";


  li.append(siteName, showDeparturesBtn, removeBtn);
  return li;

}

export function createDepartureElement(departure: Departure, chance: CatchChance | null, index: number): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "departure-item";
  li.style.setProperty("--i", String(index));

  const line = document.createElement("span");
  line.className = "departure__name";
  line.textContent = departure.line;

  const destination = document.createElement("span");
  destination.className = "departure__destination";
  destination.textContent = departure.destination;

  const status = document.createElement("span");
  status.textContent = statusText(departure.status);

  // Lägg span med klass chance och visa chance
  if (chance !== null) {
    const chanceEl = document.createElement("span");
    chanceEl.className = "chance";
    chanceEl.dataset.chance = chance;
    chanceEl.textContent = chance;
    li.append(chanceEl)
  }

  const departureTime = getDepartureTime(departure.status);
  const time = document.createElement("time");
  time.dateTime = departureTime.toISOString();
  time.textContent = departureTime.toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit"
  }); 

  const mode = document.createElement("span");
  mode.textContent = MODE_LABEL[departure.mode];
  mode.className = "departure__mode";

  li.append(mode, line, destination, time, status);
  return li;
}

export function renderList<T>(
  list: HTMLElement, 
  items: T[], 
  createEl: (item: T, index: number) => HTMLLIElement,
  emptyText = "Inget att visa",
): void {
  if (items.length === 0){
    renderMessage(list, emptyText);
    return;
  }
  list.replaceChildren(...items.map(createEl))
}

export function renderDepartures(list: HTMLElement,
   load: LoadState<Departure[]>, 
   walkMinutes: number, 
   now: Date): void {
    switch(load.kind) {
      case "idle":
        renderMessage(list, "Välj en hållplats för att se avgångar");
        break;
      case "loading":
        renderMessage(list, "Hämtar avgångar...");
        break;
      case "error":
        renderMessage(list, `Något gick fel: ${load.message}`);
        break;
      case "loaded":
        renderList(
          list,
          load.data,
          (departure, i) => createDepartureElement(departure, catchChance(departure.status, walkMinutes, now), i),
          "Inga avgångar just nu",
        );
        if (load.skipped > 0) {
          list.append(createMessageElement(`${load.skipped} avgångar gick inte att läsa`));
        }
        break;
      default:
        assertNever(load)
    }
   }

function createMessageElement(text: string): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "list__empty"; // behåll klassen, så ser det ut som förut
  li.textContent = text;
  return li;
}

function renderMessage(el: HTMLElement, text: string){
  el.replaceChildren(createMessageElement(text))
}
export function renderSearchResults(list: HTMLElement, load: LoadState<Site[]>, query: string): void {
  if (query.trim() === "") {
    list.replaceChildren();
    return;
  }
  switch(load.kind){
    case "idle":
    case "loading":
      renderMessage(list, "Hämtar hållplatser");
      break;
    case "error":
      renderMessage(list, `Något gick fel: ${load.message}`);
      break
    case "loaded":
      renderList(
        list,
        searchSites(load.data, query),
        createSiteElement,
        "Ingen hållplats matchar",
      );
      if (load.skipped > 0) {
        list.append(createMessageElement(`${load.skipped} hållplatser gick inte att läsa`));
      }
      break;
      default: 
        assertNever(load);
  }
}

export function renderRefreshButton(button: HTMLButtonElement, label: HTMLElement, state: LoadState<Departure[]>): void {
  button.dataset.state = state.kind;
  switch(state.kind) {
  case "idle":
    label.textContent = "Uppdatera avgångar";
    button.disabled = true;
    break;
  case "loading":
    label.textContent = "Laddar";
    button.disabled = true;
    break;
  case "error":
    label.textContent = "Något gick fel, försök igen";
    button.disabled = false;
    break;
  case "loaded":
    label.textContent = "Uppdatera avgångar";
    button.disabled = false;
    break;
  default:
    assertNever(state)
  }
    
}