import { createFileRoute } from "@tanstack/react-router";
import { VisitPage } from "@/pages/VisitPage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/visit")({
  head: () => pageHead("en", "visit", "summary_large_image"),
  component: VisitPage,
});
