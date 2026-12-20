import { cn } from "@/lib/utils";

const images = {
  cheese: { src: "/images/ostbricka.webp", alt: "Genrebild: ostbricka med bröd, honung och ett glas rött vin." },
  tasting: { src: "/images/provning.webp", alt: "Genrebild: gäster delar ost och vin under en provning." },
  bistro: { src: "/images/vinbar.webp", alt: "Genrebild: en trivsam vinbar med dukade bord och gröna växter." },
};

export function GenreImage({ subject, className }: { subject: keyof typeof images; className?: string }) {
  const image = images[subject];
  return <img src={image.src} alt={image.alt} width={1792} height={1008} decoding="async" className={cn("aspect-[16/7] w-full object-cover", className)} />;
}