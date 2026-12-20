import { createFileRoute } from "@tanstack/react-router";
import { TastingsPage, tastingsQuery } from "@/pages/TastingsPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/tastings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(tastingsQuery),
  head: () => pageHead("en", "tastings", "summary"),
  component: TastingsPage,
});
