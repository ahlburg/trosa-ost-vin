import { createFileRoute } from "@tanstack/react-router";
import { WinesPage, winesQuery } from "@/pages/WinesPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/wine-list")({
  loader: ({ context }) => context.queryClient.ensureQueryData(winesQuery),
  head: () => pageHead("en", "wines", "summary_large_image"),
  component: WinesPage,
});
