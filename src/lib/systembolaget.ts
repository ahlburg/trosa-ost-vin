export const SYSTEMBOLAGET_ORIGIN = "https://www.systembolaget.se";
const IMAGE_ORIGIN = "https://product-cdn.systembolaget.se";
export const MAX_SYSTEMBOLAGET_IMAGE_BYTES = 12 * 1024 * 1024;

export type SystembolagetImage = {
  title: string;
  pageUrl: string;
  base64: string;
  type: string;
};

function parseUrl(url: string, base?: string): URL | null {
  try {
    return new URL(url, base);
  } catch {
    return null;
  }
}

/** Systembolagets egen sökning, som öppnas i en ny flik. */
export function systembolagetSearchUrl(query: string): string {
  const q = query.replace(/\s+/g, " ").trim();
  return `${SYSTEMBOLAGET_ORIGIN}/sortiment/${q ? `?q=${encodeURIComponent(q)}` : ""}`;
}

/**
 * Produktsidans adress ur en inklistrad länk eller ett artikelnummer, annars null.
 * Bara produktsidor på systembolaget.se godtas, så att servern aldrig hämtar något annat.
 */
export function systembolagetPageUrl(input: string): string | null {
  const text = input.trim();
  const number = /^(?:nr\.?\s*)?(\d{3,9})$/i.exec(text)?.[1];
  if (number) return `${SYSTEMBOLAGET_ORIGIN}/${number}`;
  const url = parseUrl(/^(?:www\.)?systembolaget\.se\//i.test(text) ? `https://${text}` : text);
  if (!url || !/^https?:$/.test(url.protocol)) return null;
  if (!/^(?:www\.)?systembolaget\.se$/.test(url.hostname)) return null;
  if (url.port || url.username || url.password) return null;
  if (!/^\/(?:produkt\/[^/]+\/[^/]+|\d{3,9})\/?$/.test(url.pathname)) return null;
  return `${SYSTEMBOLAGET_ORIGIN}${url.pathname}`;
}

const decodeEntities = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n: string) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

function metaContent(html: string, property: string): string | null {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? []) {
    if (!new RegExp(`\\b(?:property|name)="${property}"`, "i").test(tag)) continue;
    const content = /\bcontent="([^"]*)"/i.exec(tag)?.[1];
    if (content) return decodeEntities(content).trim();
  }
  return null;
}

/** Namn och produktbild ur en produktsida. Bilden är null när Systembolaget inte har någon. */
export function parseSystembolagetProduct(html: string): {
  title: string;
  imageUrl: string | null;
} {
  const image = parseUrl(metaContent(html, "og:image") ?? "");
  const isProductImage =
    image?.origin === IMAGE_ORIGIN &&
    /^\/productimages\/[^?#]+\.(?:png|jpe?g|webp)$/i.test(image.pathname);
  return {
    title: metaContent(html, "og:title") ?? "",
    imageUrl: isProductImage ? `${IMAGE_ORIGIN}${image.pathname}` : null,
  };
}

/** Bildformatet ur filens första byte. Systembolaget anger inte bildformatet i sitt svar. */
export function imageType(bytes: Uint8Array): string | null {
  const head = String.fromCharCode(...bytes.subarray(0, 12));
  if (head.startsWith("\x89PNG\r\n\x1a\n")) return "image/png";
  if (head.startsWith("\xff\xd8\xff")) return "image/jpeg";
  if (head.startsWith("RIFF") && head.slice(8) === "WEBP") return "image/webp";
  return null;
}
