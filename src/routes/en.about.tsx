import { createFileRoute } from "@tanstack/react-router";
import { AboutPage } from "@/pages/AboutPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/about")({
  head: () => pageHead("en", "about", "summary_large_image"),
  component: AboutPage,
});
