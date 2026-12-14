// Gör om appens typer till element på sidan. Inget här hämtar, kontrollerar eller bestämmer. Det ritar bara.
//
// Filen tar emot ListItem, inte unknown. Den behöver inte fråga om titeln finns,
// för gränsen har redan lovat det.

import type { Site } from "./types";



export function createSiteElement(site: Site, index: number): HTMLLIElement {
  const li = document.createElement("li");
  li.className = "site-list";
  li.style.setProperty("--i", String(index));

  // TODO ändra klassnamnen och sätt rätt styling på det
  const body = document.createElement("div");
  body.className = "event__body"; 
  const siteName = document.createElement("h2");
  siteName.className = "event__title";
  siteName.textContent = site.name;

  const saveSiteBtn = document.createElement("button");
  saveSiteBtn.textContent = "Spara hållplats";
  saveSiteBtn.dataset.siteId = String(site.id);

  body.append(siteName, saveSiteBtn);
  li.append(body);
  return li;
}

export function renderList<T>(
  list: HTMLElement, 
  items: T[], 
  createEl: (item: T, index: number) => HTMLLIElement
): void {
  if (items.length === 0){
    const empty = document.createElement("li");
    empty.className = "events__empty";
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
