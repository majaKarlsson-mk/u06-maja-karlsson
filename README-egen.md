## Anteckningar
Jag har valt att state innehåller "hela saningen" om applikationen. Så render ritas bara utifrån state objektet. och sedan har jag funktioner actions som ändrar state objektet. 

Jag använder mig av asserNever för att kompilatorn ska säga ifrån när inte mina switch cases täcker alla värden som kind kan ha. 

Jag ändrade mina typer för LoadingState och State. Jag gjorde så att LoadingState kunde användas direkt i State istället. Detta pga av att mina deparutres eller site hänger ihop med laddningsläget och datan för dessa finns endast i "loaded" state. Det gör också att site och deparutres har ett eget tillstånd, detta behövs eftersom de laddas obeeroende av varandra. Det somhör ihop ligger också ihop såsom att message hör till error handling och skipped handlar om datan. 

## Använding AI
frågat om designval och vad som är enklast att bygga. Tex hur jag ska göra med input för gångtiden som användaren själv sätter. AI gav förslag om ett inpult fäält bredvid sök fältet, men jag tyckte det blev oklart för vilken gång plats man angav minuterna för. Därför valde jag att göra det som en modal efter att man klikcat i spara hållplats. Det blev lite mer kod men jag uppfattar det som tydligare.