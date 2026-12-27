# Roadmap

- [x] Skapa en egen menyflik Vinlista med tabeller för Vita, Röda, Mousserande, Söta och Starkviner; Hemliga vinet under Vita och Pinot noir under Röda.

- [x] Presentkortssidan erbjuder de fasta beloppen 300, 500 och 1 000 kr, bekräftade av användaren; 500 kr är förvalt.
- [x] Förbered presentkortssidan för Swish i stället för Stripe; visa tydligt att betalning ännu inte är öppen.
- [x] Förbered provningssidan för Swish på samma sätt som presentkorten (avstängd knapp).
- [ ] Swish för provningar: lägg till pris per plats på provningarna och betalstatus på bokningarna när avtalet finns.
- [ ] Skaffa Swish Handel via banken – användaren har inget Swishavtal ännu; krävs innan automatiska webbetalningar kan öppnas.
- [ ] Koppla Swish efter att bankavtalet är klart och nödvändiga anslutningsuppgifter finns; kontrollera kompatibel säker anslutning innan integration väljs.
- [x] Bekräfta presentkortsbeloppen innan köp öppnas: 300, 500 och 1 000 kr är godkända fasta belopp.
- [ ] Skapa säkert Swish-köpflöde efter anslutning och bekräftade belopp; verifiera betalningen hos leverantören innan presentkort utfärdas och testa köpet.
- [ ] Visa presentkort med unik kod efter verifierad betalning och låt kunden skriva ut det – leveranssätt valt; väntar på fungerande Swish-köpflöde.

- [ ] Skicka nya provningsbokningar till vin@henrikahlberg.com via e-post – väntar på att en egen avsändardomän konfigureras och verifieras.

- [x] Lägg till samstämmiga genrebilder på alla sidor; publika sidor kontrollerade på mobil och dator, adminbildens placering granskad i koden.

- [ ] Verifiera åtkomst till användarens externa Supabase-projekt; adressen är angiven men databasen avvisar den sparade nyckeln. Publik nyckel väntar på svar.
- [x] Koppla Google Sheets-arket Vinlista och testa arkläsning samt tolkning av dess sju kolumner (5 importtester passerar).
- [ ] Kontrollera vintabellens kolumner och publika läsbehörighet när den externa databasen är ansluten.
- [ ] Synka vinerna från det kopplade Google Sheets-arket med säker adminåtgärd, upsert och borttagning av saknade rader.
- [ ] Hämta vinlistan från den externa databasen och visa responsiva vinkort med bild, pris och filtrering.
- [ ] Fler viner kan komma till vinkortet – lägg in dem i src/lib/wines.ts. Pinot noir (85 kr) och Hemliga vinet (98 kr) är inlagda.
- [x] Lägg till menyfliken ”Kommande provningar” och en sida med kommande provningar.
- [x] Låt gäster boka namn, e-post och antal platser; spara bokningarna säkert.
- [x] Skapa skyddad provningshantering för vin@henrikahlberg.com, med 12 platser som standard.
- [x] Testa bokning, platsgräns och provningshantering.
