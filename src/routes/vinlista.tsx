import { createFileRoute } from "@tanstack/react-router";
import { WinesPage, winesQuery } from "@/pages/WinesPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/vinlista")({
  loader: ({ context }) => context.queryClient.ensureQueryData(winesQuery),
  head: () => pageHead("sv", "wines", "summary_large_image"),
  component: WinesPage,
});
