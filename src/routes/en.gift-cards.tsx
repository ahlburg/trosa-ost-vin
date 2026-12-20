import { createFileRoute } from "@tanstack/react-router";
import { GiftPage } from "@/pages/GiftPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/gift-cards")({
  head: () => pageHead("en", "gift", "summary_large_image"),
  component: GiftPage,
});
