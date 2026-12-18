// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import { countMinutesBetween, getDepartureTime, catchChance  } from "./catch";
import type { CatchChance, Departure, LoadState, SavedSite, Site, Status, TransportMode } from "./types";
import { assertNever } from "./utils";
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

function makeElement<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = "",
  text = "",
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.textContent = text;
  return node;
}

function createSiteRow(site: Site, ...buttons: HTMLButtonElement[]): HTMLLIElement {
  const li = makeElement("li", "search-result");
  li.dataset.siteId = String(site.id);
  li.append(makeElement("span", "search-result__name", site.name), ...buttons);
  return li;
}


export function createSiteElement(site: Site, index: number): HTMLLIElement {
  const li = createSiteRow(site, makeElement("button", "search-result__button", "Spara hållplats"));
  li.style.setProperty("--i", String(index));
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

export function createSavedSiteElement(site: SavedSite) {
  const show = makeElement("button", "search-result__button", "Visa avgångar");
  show.dataset.action = "show";
  const remove = makeElement("button", "search-result__button", "Ta bort");
  remove.dataset.action = "remove";
  return createSiteRow(site, show, remove)
}

export function createDepartureElement(departure: Departure, chance: CatchChance | null, index: number): HTMLLIElement {
  const li = makeElement("li", "departure-item");
  li.style.setProperty("--i", String(index));

  if (chance !== null) {
    const chanceEl = makeElement("span", "chance", chance);
    chanceEl.dataset.chance = chance;
    li.append(chanceEl);
  }

  const departureTime = getDepartureTime(departure.status);
  const time = makeElement("time", "", departureTime.toLocaleTimeString("sv-SE", {
    hour: "2-digit",
    minute: "2-digit",
  }));
  time.dateTime = departureTime.toISOString();

  li.append(
    makeElement("span", "departure__mode", MODE_LABEL[departure.mode]),
    makeElement("span", "departure__name", departure.line),
    makeElement("span", "departure__destination", departure.destination),
    time,
    makeElement("span", "", statusText(departure.status)),
  );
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
  return makeElement("li", "list__empty", text);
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