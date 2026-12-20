import { createFileRoute } from "@tanstack/react-router";
import { BookTablePage } from "@/pages/BookTablePage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/boka-bord")({
  head: () => pageHead("sv", "book", "summary"),
  component: BookTablePage,
});
