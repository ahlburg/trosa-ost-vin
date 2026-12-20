import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/pages/HomePage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/")({
  head: () => pageHead("en", "home", "summary_large_image"),
  component: HomePage,
});
