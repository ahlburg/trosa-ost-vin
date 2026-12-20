import { createFileRoute } from "@tanstack/react-router";
import { GiftPage } from "@/pages/GiftPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/presentkort")({
  head: () => pageHead("sv", "gift", "summary_large_image"),
  component: GiftPage,
});
