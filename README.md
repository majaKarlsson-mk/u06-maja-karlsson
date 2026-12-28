# Hinner jag?

## Om appen
Appen visar avgångarna från en vald hållplats. Användare kan söka efter hållplatser och spara dem. Sedan kan hen klicka på visa avgångar för en hållplats i taget. Avgångarna visas med tid, linje, transportmedel (tåg, buss osv), slut station samt en tagg hinner/missar/spring. Taggen räknas ut baserat på hur många minuter användaren har ta sig till hållplatsen om hen hinner, missar eller behöver springa för att hinna med avgången.

**Länk till appen:**
https://u06-hinner-jag-maja.netlify.app/

### Kör appen
```bash
npm install
npm run dev
```
| Kommando | Vad de gör |
| --- | --- |
| `npm install` | Installerar de verktyg som appen behöver |
| `npm run dev` | Startar appen lokalt |
| `npm run check` | kör typkontrollen (tsc) och ESlint |

**Testa appen med tasig data**
I address fältet efter addressen lägg in ?source=trasig. Då hämtar appen en "trasig" json fil repot istället för SL:s API. Tre avgångar har fel: tom destination, ett okänt trafikslag (ROCKET) och ett datum som inte går att läsa. Man ska se två avgångar (en sen och en inställd) och meddelandet 3 avgångar gick inte att läsa.

## Plan
Planen var att följa startrepots struktur, vilket den gjorde i början. Jag började med att skriva mina typer i types.ts. Därefter gjorde jag hämtning från SL och omvandla och kontrollera datan i parse.ts. Sedan påbörjade jag funktionerna för att söka och hämta hållplatserna och visa resultaten på sidan. Till sist gjorde jag sparningen i localstoarge och knappen uppdatera avgångar, och även kunna ta bort sparade hållplatser. Sedan gjorde jag trvå lite större ändringar. Den första är att `LoadState`slogs ihop med datan. Jag ansåg det som bättre eftersom datan bara finns när `LoadState`är `"loaded"`. State innehåller fortfarande laddningsläget men hänger ihop med datan. Det gjorde också att site och deparutres har ett eget tillstånd, detta behövs eftersom de laddas obeeroende av varandra.
Dessutom refakturera jag koden så att render är den enda funktionen som sköter renderingen i DOM:en. Innan så satte mina laddfunktioner `el.status.textContent`, vilket de inte gör längre. 

state innehåller alltså "hela sanningen" om applikationen, så render ritas bara utifrån state objektet. Det är mina action funktioner som ändrar state objektet. Detta gör att felsökning blir enklare, exempelvis om state ser fel ut så finns felet i en action. Uppdelningen gör det ocksp enklare att testa koden, exempelvis kan parseDepartures testas med en json fil eller en "hårdkodad" array med objekt. Logiken går också att återanvända, tex searchSites bryr sig inte om var datan kommer ifrån eller hur den ritas.

Jag ändrade också planen och gjorde större arkitektur ändringar i koden, efter våra föreläsningar och arkitektur och ports and adapter pattern och domain driven design. Jag ville öva och testa på hur jag själv skulle kunna implementera det i mitt egna projekt. Jag la därför till typerna `SavedSitesStore` (load, save) och `DepartureSource` (getSites, getDepartures) som är en portar som säger vad appen behöver, men inte hur. Sedan skapade jag adaptrar för detta som uppfyller portens krav `createLocalStore` med `localStorage` och `createHTTPSource` med `fetch`. Båda dessa skickar datan genom parse.ts. Kompilatorn kontrollerar att adaptern uppfyller portens krav. Detta gör att jag enkelt kan byta lagring och data källa, exempelvis `?source=trasig`.

Jag har försökt att träna på dependency injection genom att låta cathChance ta emot tex now som parameter istället för att anropa new Date() själv. Funktionen får det den behöäver istället för att hämta det själv och det gör att den går att testa/använda med vilken tid som helst. Och catch chance räknas från now, så svaret ändras ju hela tiden. Om jag istället hade sparat "hinner", "spring" eller "missar" i state, så skulle också svaret bli inaktuellt direkt. Nu räknas svaret fram i samband med varje rendering, och det gör alltså att den aktuella tiden används.

## Typerna i min app

### Datans väg
`fetch` → `unknown` → `parse.ts` → `ParsedList<Departure>` → `state.departures: LoadState<Departure[]>` → `render`

Gränsen är parse.ts som kontrollerar att datan har rätt typ och bygger också om datan till det appen vill ha.
1. `fetchJson` hämtar datan, som då är av typen `Promise<unkown>`. `response.json()`ger `Promise<any>`, men som jag sätter till typen `unkonwn`. Då TypeScript tvingar mig att kontrollera datan innan jag använder den.
2. `parse.ts` är gränsen. Där kontrolleras data med type guards tex `isRecord` och `isTransportMode`. Där översätts också datan till appens egna typer som tex `Departure`.
3. Dn rad som inte går att använda blir `null` och kan därmed filtreras bort. Parse returnerar `ParsedList`, alltså de filtrerade raderna (items) och hur många som inte klarade "kravet" (skipped). Saknas hela listan kastas ett fel.
4. `main`sparar resultatet i `LoadState`, aslltså `loading`, `loaded` eller `error` om något kastades. `render` visar sedan det. 

SL:s scheduled, expected och state blir en Status (onTime, late eller cancelled). Appen behöve bara veta om avgången går i tid. Med SL:s schedueled, expected och state måste svaret rälnas ut varje gång. Nu görs det bara en gång i `parseDeparture`. Varje läge har också bara de tider som de behöver. Om SL skulle göra ändirngar så stannar det också i parse.ts. De påverkar inte resten av applikationen. Exempelvis som när jag ändrade att minst en minut får räknas som sen. Jag ändrade bara på ett enda ställe och resten av appen behövde inte anpassas. 

### De sju delarna
[types.ts](src/types.ts#L42-L47)
Jag har flera egna typer, exempelvis `Departure`, `SavedSite`och `State`. `Departure` beskriver tex hur ett departure objekt ska se ut. `Deapurture` beskriver vad appen vill ha. SL:s api skickar tex med line.designation och scheduled/expected/state som blir line och status i min app. Det gör att resten av applikationen inte behöver veta hur datan från apit ser ut. Om den ändras kan jag ändra i `parse.ts` [parse.ts](src/parse.ts). Jag valde att använda mig av type då många av mina typer bygger på unioner, tex `Status`, `LoadState`och `CatchChance`. `Deparutre` och `Site`hade däremot kunna vara interface. Med type blev däremot sättet mer konsekvent. `SavedSite` hade kunna vara interface med `extends Site`, det hade även gett ett tydligt föe om två fält hade krockat vilket int `&` gör [types.ts](src/types.ts#L50-L52).

Jag använder mig av import type när jag importer typer [parse.ts](src/parse.ts#L17) [main.ts](src/main.ts#L1). Det gör att kompilatorn vet att det som importeras ska användas som typ ich inte som värde när koden körs. Det gör att ingen onödig kod finns kvar vid kompilering. Det blir enklare för mig att se vad som är typer. 

Jag använder `Status` some en discriminated union som byggs upp i `parseDeparture`[parse.ts](src/parse.ts#L48-L55). Där översätter jag SL:s state, scheduled och expected till `Status`. Exempelvis om state är "CANCELLED" sätter jag status till `{ kind: "cancelled", scheduled }`. Alltså varianten är cancelled och har därmed bara egenskapen som tar emot tiden för den planerade avgången, den behöver inte förväntad avgång pga den är inställd. Alla tre varianter en egenskap som är kind, detta gör att man kan kolla endast kind för att veta vilka andra fält som finns. I `getDepartureTime` och `statusText`använder jag switch på kiind och `assertNever` för att kolla så jag ej glömt kolla en kind [catch.ts](src/catch.ts#L10-L21) [render.ts](src/render.ts#L46-L57). Skickas ett värde som inte är never till funktionen har jag glömt checka din i switch, då ger typescript fel. Jag valde detta då istället för SL:s fält eftersom varje läge behöver olika tider, tex en avgång i tid behöver bara tiden den går och inställd bara den planerade tiden. 

`isTransportMode` tar emot ett värde (unkwon) och kollar om det finns i arrayen `TRANSPORT_MODES` [types.ts](src/types.ts#L38). Returtypen value is TransportMode gör att typescript kan smalna av värdet till TransPortModen om funktionen returnerar true [parse.ts](src/parse.ts#L24-L26). Arrayen behövs eftersom type inte finns när koden körts och kontrollen behöver ngåot att jämföra med. Den skapas också på ett ställe så om ett trafikslag läggs till följer typen och kontrollen med.

`SavedSite` är en intersection av `Site` och det användaren lägger in för gångtiden till hållplatsen [types.ts](src/types.ts#L50-L52). Sparad hållplats = id, name och gångtiden. `Site`kommer från den hämtade datan med användern själv lägger in gångtiden. De sätts sedan ihop i `addSavedSite`, som tar emot Site och walkminuts [sites.ts](src/sites.ts#L10-L15). Genom intersection så följer ändringar med till SavedSite från Site. 

`ParsedList<T>`är en generisk typ [types.ts](src/types.ts#L58-L61) och `parseEach<T>` en generisk funktion [parse.ts](src/parse.ts#L66-L70). T är en platshållare för en typ som bestämst när typen eler funktionen används. tex `ParsedList<Site>` har `items: Site[]`. `parseEach` tar en lista med unkown och en funktion (tex parseDeparture / parseSite) som tolkar en rad. Den filtrerar bort null och räknar hur många som ej klara gick igenom (skipped). T bestäms baserat på funktionen som skickas in med tex parseSite blir T Site. Detta gör att jag ej behöver upprepa samma logik flera gånger.

`MODE_LABEL` har typen `Record<TransportMode, string>` [render.ts](src/render.ts#L11-L19), så varje trafikslag måste ha en svensk text. Varje nyckel är därmed en TransportMode och varje värde en stärng. Glömmer jag en TransportMode ger typescript ett fel. Med `Readonly<SavedSite[]>` [sites.ts](src/sites.ts#L10) skulle typescript kasta fel om jag muterade orginal listan. Däremot skyddar det bara listan, jag skulle kunna ändra objekten i den.

### tsconfig.json
1. strict
Den slår på stränga kontroller, tex som att hantera null och undefined. Den stoppar också parametrar som får typen any. Exempelvis returnerar `findSite`, Site eller undefined. Med strict måste jag skriva `if (!site) return` för att undvika att appen krachar. 
2. verbarimModuleSyntax
Kräver `import type` eller `type`framför namnet när man importerar typer. De importerna tas sedan bort när koden byggs och övriga står kvar. Tex importeras mina typer i main med `import type { ... }` [main.ts](src/main.ts#L1). Det gör det enklare att se vad som bara är typer och vad som kommer finnas kvar när appen körs. Utan verbatimModuleSyntax så skulle man ej få fel om man glömmer "type". 
3. noUnusedLocals
Det ger fel för variabler och importer som inte används. Det är bra för att kunna städa gamla importer och ta bort sådant som ändå inte används. Utan den skulle sådant lätt kunna missas.

## Reflektion
### Bugg TypeScript
När jag la till Readonly råkade jag också ändra parametern i `searchSites` från `Site[]` till `SaveSite[]` (copy paste misstag). TypeScript gav fel när jag skickade in vanliga hållplatser eftersomd e saknar walkMinutes. Då förstod jag att jag gjort fel och kunde ändra till `Readonly<Site[]>`eftersom det gäller alla hållplatser.

### Bugg DevTools
När jag undersökte element panelen i DevTools så såg jag att `state.notice` aldrig nollställs, det står alltid "Välj en hållplats för att se avgångar." Något som jag sedan löste.

Vissa avgågnar visade "0 min sen", vilket borde vara att den är i tid. Jag tittade i Network och kollade Responsen och såg att expected och scheduled bara skiljde sig med några sekunder. tex 44:00 och 44:44. Jag satte en brytpunkt i `parseDeparture` där jag såg att avgången fick `{ kind: "late" ... }` pga den lilla tidsskillnaden. Villkoret som sätter late räknade en enda sekund som försening. Jag la till `countMinutesBetween` i villkoret så att gränsen använder nu samma funktion och kräver därmed en hel minut för att klassas som late. 


### Göra annorulunda
I min nuvarande kod anropar `render`, `catchChance` och `search sites`. Jag hade kunnat göra så att jag hade kunnat skicka in färdiga värden i `render` istället för att den ska behöva anropa de här. Jag hade exempelvis kunna göra kanske en typ för `DepartureView`, som då består av en `Departure` och även `chance` med `catchChance` eller `null`. aDäremot räknar inte `render` nånting. Reglerna ligger inte i `render`, utan de reglerna ligger ändå i catch.ts och sites.ts, som är rena funktioner. Så `render` anropar dem bara och vet inte hur de räknas ut. 

