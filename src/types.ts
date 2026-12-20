// Appens egna typer. Det här är appens språk.
//
// Börja här. Innan du skriver någon annan kod: vilka saker finns i din app, och vad vet appen om dem?
//
// Skriv typerna så som DIN app vill prata om sina saker, inte så som datan råkar se ut utifrån.
// Datan utifrån är någon annans språk. Några frågor att börja med:
//
//   Min vecka     I datan betyder price: 0 gratis, och soldOut: true att det inte går att boka.
//                 Två fält som tillsammans säger en sak. Vad vill din app kalla den saken?
//
//   Hinner jag?   I datan finns scheduled, expected och state.
//                 Det din app vill veta är: går den i tid, är den sen eller är den inställd?
//
//   Båda          Vilka lägen kan appen vara i? Vad vet den i varje läge, och vad vet den inte?
//                 Vad sparar användaren, och hur hänger det ihop med det som hämtas?
//
// Alla andra filer importerar sina typer härifrån, med import type.
// När du ändrar en typ här visar kompilatorn varje ställe som måste följa med.

// ---------- Exemplet ----------
//
// Startrepot innehåller ett enda litet exempel som går hela vägen från datan till sidan.
// Det tar bara med id och titel. Följ ListItem genom parse.ts, main.ts och render.ts,
// och byt sedan ut exemplet mot dina egna typer.


export type Status = 
  | { kind: "onTime"; time: Date }
  | { kind: "late"; scheduled: Date; expected: Date }
  | { kind: "cancelled"; scheduled: Date }

// En hållplats
export type Site = {
  id: number;
  name: string;
};

export const TRANSPORT_MODES = ["BUS", "METRO", "TRAIN", "TRAM", "FERRY", "SHIP", "TAXI"] as const;
export type TransportMode = (typeof TRANSPORT_MODES)[number];

// En avgång
export type Departure = {
  line: string;
  mode: TransportMode;
  destination: string;
  status: Status;
}

// Sparad hållplats + hur långt tid det tar att gå till den
export type SavedSite = {
  walkMinutes: number;
} & Site

// Råd till användaren för en avgång
export type CatchChance = "Hinner" | "Spring" | "Missar";

// Det gränsen lämnar tillbaka: raderna som gick att använda, och hur många som inte gick.
export type ParsedList<T> = {
  items: T[];
  skipped: number;
};

export type LoadState<T> = 
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "loaded"; data: T; skipped: number }

export type State = {
  departures: LoadState<Departure[]>;
  sites: LoadState<Site[]>;
  savedSites: SavedSite[];
  selectedSiteId: number | null;
  query: string,
  notice: string | null;
}

export type SavedSitesStore = {
  load(): ParsedList<SavedSite>;
  save(sites: Readonly<SavedSite[]>): void;
};

export type DepartureSource = {
  getSites(): Promise<ParsedList<Site>>;
  getDepartures(siteId: number): Promise<ParsedList<Departure>>;
}

