# Trosa Ost & Vin

Hemsida för ost- och vinbaren Trosa Ost & Vin: meny, vinlista, provningar med bokning, besöksinfo, presentkort och en inloggad adminsida för provningar.

Byggd med TanStack Start (React 19), Vite, Tailwind CSS 4 och Supabase.

## Köra lokalt

```sh
bun install            # eller: npm install
cp .env.example .env   # fyll i Supabase-uppgifterna
bun run dev            # http://localhost:8080
```

Övriga kommandon: `bun run test`, `bun run build`, `bun run lint`.

## Miljövariabler

Se `.env.example`. På hostingen läggs samma namn in som miljövariabler. Bara publika nycklar behövs. Service role-nyckeln används inte och får aldrig ligga i koden eller i webbläsaren.

## Bilder

Genrebilderna ligger i `public/images/` (`ost-vin.webp`, `ostbricka.webp`, `provning.webp`, `vinbar.webp`). Byt ut filerna med samma namn för att byta bild.

## Databas

Tabeller och funktioner för provningar och bokningar finns som SQL i `drizzle/migrations/`. De är redan körda i projektet `ghpdynlumvrxdsjsakfx`. Vid ett nytt projekt körs de i ordning (0000, 0001, 0002) i Supabase SQL Editor, och sedan ger du adminkontot rollen admin i tabellen `user_roles`.

## Publicering

Standardmålet är Cloudflare (`bun run build` skapar `.output/` och en `wrangler.json`). Vercel och Netlify väljs automatiskt när bygget körs hos dem. Sätt `NITRO_PRESET` för att välja ett annat mål.
