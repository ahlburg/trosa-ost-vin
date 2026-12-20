// Landsflaggor för vinlistans landsfilter (nationsflaggor från paketet country-flag-icons).
import type { ComponentProps } from "react";
import { AR, AT, AU, BG, BR, CA, CH, CL, CZ, DE, DK, ES, FR, GB, GE, GR, HR, HU, IL, IT, LB, MA, MD, NZ, PT, RO, SE, SI, SK, TR, US, UY, ZA } from "country-flag-icons/react/3x2";

type Flag = (props: Pick<ComponentProps<typeof FR>, "className" | "aria-hidden" | "preserveAspectRatio">) => React.JSX.Element | null;

const FLAGS: Record<string, Flag> = { AR, AT, AU, BG, BR, CA, CH, CL, CZ, DE, DK, ES, FR, GB, GE, GR, HR, HU, IL, IT, LB, MA, MD, NZ, PT, RO, SE, SI, SK, TR, US, UY, ZA };

// Landsnamn i databasen (svenska) -> landskod.
const COUNTRY_CODES: Record<string, string> = {
  Frankrike: "FR",
  Italien: "IT",
  Spanien: "ES",
  Tyskland: "DE",
  Österrike: "AT",
  Portugal: "PT",
  Sverige: "SE",
  Schweiz: "CH",
  Grekland: "GR",
  Ungern: "HU",
  Slovenien: "SI",
  Kroatien: "HR",
  Georgien: "GE",
  Libanon: "LB",
  Sydafrika: "ZA",
  "Nya Zeeland": "NZ",
  Australien: "AU",
  Storbritannien: "GB",
  England: "GB",
  Danmark: "DK",
  Rumänien: "RO",
  Bulgarien: "BG",
  Tjeckien: "CZ",
  Slovakien: "SK",
  Turkiet: "TR",
  Moldavien: "MD",
  Israel: "IL",
  Marocko: "MA",
  Argentina: "AR",
  Chile: "CL",
  USA: "US",
  Kanada: "CA",
  Uruguay: "UY",
  Brasilien: "BR",
};

// Länderna som alltid visas som filter i vinlistan (databasens landsnamn).
export const FEATURED_COUNTRIES = ["Italien", "Frankrike", "Sydafrika", "USA", "Nya Zeeland", "Tyskland", "Österrike", "Spanien"];

/** Flaggan för ett land, eller null om vi saknar den. */
export function flagFor(country: string): Flag | null {
  const code = COUNTRY_CODES[country];
  return (code && FLAGS[code]) || null;
}
