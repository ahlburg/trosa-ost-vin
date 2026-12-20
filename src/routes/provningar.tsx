import { createFileRoute } from "@tanstack/react-router";
import { TastingsPage, tastingsQuery } from "@/pages/TastingsPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/provningar")({
  loader: ({ context }) => context.queryClient.ensureQueryData(tastingsQuery),
  head: () => pageHead("sv", "tastings", "summary"),
  component: TastingsPage,
});
