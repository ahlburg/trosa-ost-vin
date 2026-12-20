import { createFileRoute } from "@tanstack/react-router";
import { BookTablePage } from "@/pages/BookTablePage";
import { pageHead } from "@/lib/i18n";

export const Route = createFileRoute("/en/book-a-table")({
  head: () => pageHead("en", "book", "summary"),
  component: BookTablePage,
});
