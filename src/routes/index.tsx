import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/pages/HomePage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => pageHead("sv", "home", "summary_large_image"),
  component: HomePage,
});
