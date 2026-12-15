// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import { countMinutesBetween, getDepartureTime } from "./catch";
import type { CatchChance, Departure, SavedSite, Site, Status } from "./types";
import { assertNever } from "./utils";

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

  li.append(siteName, showDeparturesBtn);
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

  li.append(line, destination, time, status);
  return li;
}

export function renderList<T>(
  list: HTMLElement, 
  items: T[], 
  createEl: (item: T, index: number) => HTMLLIElement
): void {
  if (items.length === 0){
    const empty = document.createElement("li");
    empty.className = "list__empty";
    empty.textContent = "Inget att visa";
    list.replaceChildren(empty);
    return;
  }

  list.replaceChildren(...items.map(createEl))
}

// ---------- Exemplet ----------

// function itemToElement(item: ListItem, index: number): HTMLLIElement {
//   const li = document.createElement("li");
//   li.className = "event";
//   // --i är radens plats i listan. style.css använder den för att låta raderna glida in en i taget.
//   li.style.setProperty("--i", String(index));

//   const body = document.createElement("div");
//   body.className = "event__body";

//   const title = document.createElement("h2");
//   title.className = "event__title";
//   // textContent, inte innerHTML: texten kommer utifrån och ska aldrig tolkas som HTML.
//   title.textContent = item.title;

//   body.append(title);
//   li.append(body);
//   return li;
// }

// export function renderList(listEl: HTMLElement, items: ListItem[]): void {
//   if (items.length === 0) {
//     const empty = document.createElement("li");
//     empty.className = "events__empty";
//     empty.textContent = "Inget att visa.";
//     listEl.replaceChildren(empty);
//     return;
//   }

//   listEl.replaceChildren(...items.map(itemToElement));
// }
