import { queryOptions } from "@tanstack/react-query";

import { listSiteTexts } from "@/lib/site-texts.functions";

export const siteTextsQuery = queryOptions({
  queryKey: ["site-texts"],
  queryFn: () => listSiteTexts(),
  staleTime: 60_000,
});
