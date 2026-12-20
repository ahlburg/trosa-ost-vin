import { createFileRoute } from "@tanstack/react-router";
import { MenuPage } from "@/pages/MenuPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/meny")({
  head: () => pageHead("sv", "menu", "summary_large_image"),
  component: MenuPage,
});
