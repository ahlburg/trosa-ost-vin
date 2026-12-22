import { z } from "zod";

export const MAX_TASTING_IMAGES = 6;
export const MAX_TASTING_EMOJIS = 4;

// Förslag som visas som knappar i admin. Man kan också skriva eller klistra in egna.
export const EMOJI_SUGGESTIONS = ["🍷", "🥂", "🍾", "🧀", "🍇", "🥖", "🫒", "🍯", "🎶", "🕯️", "🇮🇹", "🇫🇷", "🇪🇸", "⭐"] as const;

export function emojiCount(value: string): number {
  if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
    return [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(value)].length;
  }
  return [...value].length;
}

export const tastingMediaSchema = z.object({
  emoji: z.preprocess(
    (v) => (typeof v === "string" && v.trim() === "" ? null : typeof v === "string" ? v.trim() : v),
    z
      .string()
      .max(40, "Ikonen är för lång.")
      .refine((v) => emojiCount(v) <= MAX_TASTING_EMOJIS, `Högst ${MAX_TASTING_EMOJIS} ikoner.`)
      .nullable(),
  ),
  imageUrls: z.array(z.string().max(500)).max(MAX_TASTING_IMAGES, `Högst ${MAX_TASTING_IMAGES} bilder.`),
});
export type TastingMedia = z.infer<typeof tastingMediaSchema>;
