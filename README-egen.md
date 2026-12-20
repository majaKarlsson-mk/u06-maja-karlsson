# Hinner jag?

## Om appen
Appen visar avgångarna från en vald hållplats. Användare kan söka efter hållplatser och spara dem. Sedan kan hen klicka på visa avgångar för en hållplats i taget. Avgångarna visas med tid, linje, transportmedel (tåg, buss osv), slut station samt en tagg hinner/missar/spring. Taggen räknas ut baserat på hur många minuter användaren har ta sig till hållplatsen om hen hinner, missar eller behöver springa för att hinna med avgången.

**Länk till appen:**

### Kör appen
```bash
npm install
npm run dev
```
| Kommando | 
| --- | --- |
| `npm install` | Installerar de verktyg som appen behöver |
| `npm run dev` | Startar appen lokalt |
| `npm run check` | kör typkontrollen (tsc) och ESlint |

**Testa appen med tasig data**
I address fältet efter addressen lägg in ?source=trasig. Då hämtar appen en "trasig" json fil repot istället för SL:s API. Tre avgångar har fel: tom destination, ett okänt trafikslag (ROCKET) och ett datum som inte går att läsa. Man ska se två avgångar (en sen och en inställd) och meddelandet 3 avgångar gick inte att läsa.

## Plan
Planen var att följa startrepots struktur, vilket den gjorde i början. Sedan gjorde jag trvå lite större ändringar. Den första är att `LoadState`slogs ihop med datan. Jag ansåg det som bättre eftersom datan bara finns när `LoadState`är `"loaded"`. State innehåller fortfarande laddningsläget men hänger ihop med datan. Det gjorde också att site och deparutres har ett eget tillstånd, detta behövs eftersom de laddas obeeroende av varandra.
Dessutom refakturera jag koden så att render är den enda funktionen som sköter renderingen i DOM:en. Innan så satte mina laddfunktioner `el.status.textContent`, vilket de inte gör längre. 

state innehåller alltså "hela sanningen" om applikationen, så render ritas bara utifrån state objektet. Det är mina action funktioner som ändrar state objektet. Detta gör att felsökning blir enklare, exempelvis om state ser fel ut så finns felet i en action. Uppdelningen gör det ocksp enklare att testa koden, exempelvis kan parseDepartures testas med en json fil eller en "hårdkodad" array med objekt. Logiken går också att återanvända, tex searchSites bryr sig inte om var datan kommer ifrån eller hur den ritas.

Jag ändrade också planen och gjorde större arkitektur ändringar i koden, efter våra föreläsningar och arkitektur och ports and adapter pattern och domain driven design. Jag ville öva och testa på hur jag själv skulle kunna implementera det i mitt egna projekt. Jag la därför till typerna `SavedSitesStore` (load, save) och `DepartureSource` (getSites, getDepartures) som är en portar som säger vad appen behöver, men inte hur. Sedan skapade jag adaptrar för detta som uppfyller portens krav `createLocalStore` med `localStorage` och `createHTTPSource` med `fetch`. Båda dessa skickar datan genom parse.ts. Kompilatorn kontrollerar att adaptern uppfyller portens krav. Detta gör att jag enkelt kan byta lagring och data källa, exempelvis `?source=trasig`.


## Anteckningar
Jag har valt att state innehåller "hela saningen" om applikationen. Så render ritas bara utifrån state objektet. och sedan har jag funktioner actions som ändrar state objektet. 

Jag använder mig av asserNever för att kompilatorn ska säga ifrån när inte mina switch cases täcker alla värden som kind kan ha. 

Jag ändrade mina typer för LoadingState och State. Jag gjorde så att LoadingState kunde användas direkt i State istället. Detta pga av att mina deparutres eller site hänger ihop med laddningsläget och datan för dessa finns endast i "loaded" state. Det gör också att site och deparutres har ett eget tillstånd, detta behövs eftersom de laddas obeeroende av varandra. Det somhör ihop ligger också ihop såsom att message hör till error handling och skipped handlar om datan. 

Jag har valt att bara main får ändra stat och röra domen. parse.ts, catch.ts och sites.ts är renea funktioner (skriv varför)

Jag har försökt att träna på dependency injection genom att låta cathChance ta emot tex now som parameter istället för att anropa new Date() själv. Funktionen får det den behöäver istället för att hämta det själv och det gör att den går att testa/använda med vilken tid som helst. Och catch chance räknas från now, så svaret ändras ju hela tiden. Om jag istället hade sparat "hinner", "spring" eller "missar" i state, så skulle också svaret bli inaktuellt direkt. Nu räknas svaret fram i samband med varje rendering, och det gör alltså att den aktuella tiden används. 

Jag skapade en typ för hur saved sites storage ska se ut. Om objektet inte uppfyller kravet för porten, så kommer det att kasta ett fel. Sen gjorde jag en create local storage som ska ha formen av den här porten och skapar ett objekt med load och en save-funktion för just local storage. Med denna ändring så är det alltså själva adaptern som kommer att anropa den, och inte main.ts som tidigare. 


Ändring: Actions är de enda funktionera som ska kunna ändra något och wiring ska ta input får användaren och anropa en action. Min kod gjorde inte detta då då till exempel dialogen satte state.query=""  och state.selectedId direkt. Dessutom fanns upprepningar i koden där wiring läser state på flera ställen och uppreppade dessutom samma sökning. 
Genom att ändra detta blir felsökning lättare. Jag vet att jag ska leta i actions om det blir fel i state. Jag la till findSite som endast läser state. 

Skapade en generic funktion för att skapa HTML element, jag upprepdade mig många gånger när jag skapade list element med klass och text content. makeElement har en typ HTMLElementTagNameMap som kopplar ihop tagg och elementtyp. K extend keyof HTMLElementTagNameMap gör att K måste vara en av taggarna i den typen: "button" _> HTMLButtonElement osv. om returtypen bara hade varit HTMLElement hade TypeScript inte
känt till .dateTime tex.

Jag har lagt in utility-typen Readonly aså mina funktioner i sites.ts, catch.ts och parse.ts är rena funktioner, och de ska inte ändra eller mutera originalarrayen, utan de ska alltid returnera en ny lista och får alltså inte ändra den som kommer in.

Först var det ju egentligen bara något som jag gjorde, alltså att jag aldrig muterade originallistan. Men med utility-typen `Readonly` kommer också kompilatorn att kontrollera det och kasta eller ge mig error om jag försöker att mutera originalarrayen. Däremot skyddar det bara själva arrayen, så objekten där inne går fortfarande att ändra. Det går att nestla readonly för att undvika att inte heller kunna mutera objekten inuti. 


## Buggar
När jag la till `read only` så upptäckte TS-kompilatorn en bugg, och det är min funktion `search sites` som tog in `saved site`. Eftersom jag hade satt `read only` så fick jag fel när jag anropade `search sites` med typ en `site` i min renderSearchResult. Detta löste jag med att behålla `read only`, men bara byta ut typen till `site` i searchSites, den ska ju kunna söka alla sites och inte bara de sparade. 

## Kunde göra annorlunda
I min nuvarande kod anropar `render`, `catchance` och `search sites`. Jag hade kunnat göra så att jag hade kunnat skicka in färdiga värden i `render` istället för att den ska behöva anropa de här. Jag hade exempelvis kunna göra kanske en typ för `DepartureView`, som då består av en `Departure` och även `chance` med `getChance` eller `null`. aDäremot räknar inte `render` nånting. Reglerna ligger inte i `render`, utan de reglerna ligger ändå i catch.ts och sites.ts, som är rena funktioner. Så `render` anropar dem bara och vet inte hur de räknas ut. 


## Använding AI
frågat om designval och vad som är enklast att bygga. Tex hur jag ska göra med input för gångtiden som användaren själv sätter. AI gav förslag om ett inpult fäält bredvid sök fältet, men jag tyckte det blev oklart för vilken gång plats man angav minuterna för. Därför valde jag att göra det som en modal efter att man klikcat i spara hållplats. Det blev lite mer kod men jag uppfattar det som tydligare.

## Att göra
filtrering??
