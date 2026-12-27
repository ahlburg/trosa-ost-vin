# Anteckningar för den som utvecklar projektet

- Stack: TanStack Start (SSR, serverfunktioner i `*.functions.ts`), React 19, Tailwind 4, shadcn/ui i `src/components/ui`, Supabase för databas och inloggning.
- Kommandon: `bun install`, `bun run dev`, `bun run test`, `bun run build`. Kör typkontroll med `npx tsc --noEmit`.
- Vinlistan på `/vinlista` hämtas från tabellen `wines` i Supabase (`src/lib/wines.functions.ts`). Gruppering, rubriker och formatering finns i `src/lib/wines.ts`. Bara kolumnerna i `WINE_COLUMNS` hämtas; inköpspris, marginal och leverantör får aldrig visas publikt. Kategorierna i databasen är Vitt, Rött, Rosé, Orange, Mousserande och "Sött / Starkvin". Menyn finns i `src/routes/meny.tsx`.
- Provningsbokningar går via `src/lib/tastings.functions.ts`. Platsgränsen och adminbehörighet tvingas av databasen (se `drizzle/migrations/`), inte bara av koden. Adminskrivningar kräver rollen admin på servern.
- Genrebilder: `GenreImage` läser `public/images/`. Håll bilderna åtskilda från bokningsdata.
- `src/routeTree.gen.ts` genereras av TanStack Router och ska inte redigeras för hand.
- Hemligheter (till exempel `SUPABASE_SERVICE_ROLE_KEY`) ligger bara i hostingens miljövariabler, aldrig i repot.
- Prisregeln för flaskpris finns både i den uträknade kolumnen `wines.utpris_flaska_inkl_moms` och i `suggestedBottlePrice` (`src/lib/wine-admin.ts`). Ändra båda. Gästerna ser `bottle_price_inc_vat`.
- Vingruppens prislista ligger i tabellen `vingruppen_prislista` (inköpspriser, bara admin får läsa). `art_nr` är inte unikt. Sökning, ifyllning och bildhämtning från vingruppen.se finns i `src/lib/vingruppen.ts`, `src/lib/vingruppen.functions.ts` och `src/components/VingruppenPicker.tsx`. Bildsökningen läser HTML från Vingruppens söksida och kan behöva justeras om de gör om sajten.
- Bild från systembolaget.se hämtas en i taget från en inklistrad länk eller ett artikelnummer (`src/lib/systembolaget.ts`, `src/lib/systembolaget.functions.ts`, `src/components/SystembolagetImage.tsx`). Adressen läses ur `og:image` på produktsidan. Systembolagets villkor kräver tillstånd för bilderna, och deras interna API ska inte användas.
- Vinlistan som PDF görs på `/admin/vinlista-pdf`. Mallarna (klassisk, modern, häfte) finns i `src/lib/wine-pdf/document.tsx` och byggs med `@react-pdf/renderer` i webbläsaren. Importera filen bara dynamiskt och aldrig på servern, annars växer Cloudflare-bygget. Typsnitten ligger i `public/fonts/`. Urvalet av viner finns i `src/lib/wine-pdf/options.ts` och bygger på samma publika kolumner som vinlistan.
