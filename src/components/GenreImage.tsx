import { cn } from "@/lib/utils";
import { useT } from "@/lib/i18n";

const sources = {
  cheese: "/images/ostbricka.webp",
  tasting: "/images/provning.webp",
  bistro: "/images/vinbar.webp",
};

export function GenreImage({ subject, className }: { subject: keyof typeof sources; className?: string }) {
  const t = useT();
  return <img src={sources[subject]} alt={t.images[subject]} width={1792} height={1008} decoding="async" className={cn("aspect-[16/7] w-full object-cover", className)} />;
}
