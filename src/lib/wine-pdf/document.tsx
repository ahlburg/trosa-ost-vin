// De tre mallarna för vinlistan som PDF. Filen är stor (PDF-motorn) och läses bara in när en PDF skapas.
import { Document, Font, Image, Page, StyleSheet, Text, View, pdf } from "@react-pdf/renderer";

import type { Dict } from "@/lib/i18n/sv";
import { formatPrice, formatVolume, wineOrigin, type WineRow, type WineSection } from "@/lib/wines";
import { hasGlass, shorten, winesForPdf, type WinePdfOptions } from "@/lib/wine-pdf/options";

const WINE = "#5a1022";
const INK = "#2a1a17";
const SOFT = "#6f5d55";
const LINE = "#d9c9b4";
const CREAM = "#f8f1e4";

// Obs: ange alltid fontSize i samma stil som lineHeight. Annars räknar PDF-motorn radavståndet på 18 punkter.
const COPY = {
  sv: { title: "Vinlista", prices: "Priser i kronor, inklusive moms", soldOut: "Slutsåld", standard: "Flaska 75 cl om inget annat anges" },
  en: { title: "Wine list", prices: "Prices in SEK, including VAT", soldOut: "Sold out", standard: "Bottle 75 cl unless otherwise stated" },
};
const ADDRESS = "Östra Långgatan 26, Trosa";

let registered = "";
export function registerFonts(base: string) {
  if (registered === base) return;
  registered = base;
  Font.register({
    family: "Fraunces",
    fonts: [
      { src: `${base}/fonts/Fraunces_400Regular.ttf` },
      { src: `${base}/fonts/Fraunces_400Regular_Italic.ttf`, fontStyle: "italic" },
      { src: `${base}/fonts/Fraunces_600SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.register({
    family: "Work Sans",
    fonts: [
      { src: `${base}/fonts/WorkSans_400Regular.ttf` },
      { src: `${base}/fonts/WorkSans_400Regular_Italic.ttf`, fontStyle: "italic" },
      { src: `${base}/fonts/WorkSans_600SemiBold.ttf`, fontWeight: 600 },
    ],
  });
  Font.registerHyphenationCallback((word) => [word]);
}

type Props = { sections: WineSection[]; t: Dict; opts: WinePdfOptions; logo: string };

const title = (w: WineRow) => [w.name, w.vintage].filter(Boolean).join(" ");

function useful(w: WineRow, t: Dict, opts: WinePdfOptions) {
  const l = opts.locale;
  return {
    origin: wineOrigin(w, t.wines),
    glass: hasGlass(w) ? formatPrice(w.glass_price_inc_vat!, l) : null,
    pour: hasGlass(w) && w.glass_pour_ml != null ? formatVolume(w.glass_pour_ml, l) : null,
    bottle: formatPrice(w.bottle_price_inc_vat, l),
    size: w.bottle_size_ml !== 750 ? formatVolume(w.bottle_size_ml, l) : null,
    notes: shorten((l === "en" ? w.tasting_notes_en || w.tasting_notes : w.tasting_notes) ?? null),
    soldOut: w.sold_out ? COPY[l].soldOut : null,
  };
}

/** Rubriken hålls ihop med avdelningens första vin, så att den aldrig hamnar ensam längst ner på en sida. */
function Rows({ wines, heading, row }: { wines: WineRow[]; heading: React.ReactNode; row: (w: WineRow) => React.ReactNode }) {
  return (
    <>
      {wines.map((w, i) => (
        <View key={w.id} wrap={false}>
          {i === 0 && heading}
          {row(w)}
        </View>
      ))}
    </>
  );
}

// ---------- 1. Klassisk ----------

const k = StyleSheet.create({
  page: { paddingTop: 52, paddingBottom: 66, paddingHorizontal: 66, fontFamily: "Work Sans", fontSize: 8.5, color: INK },
  outer: { position: "absolute", top: 22, left: 22, right: 22, bottom: 22, borderWidth: 1.2, borderColor: WINE },
  inner: { position: "absolute", top: 27, left: 27, right: 27, bottom: 27, borderWidth: 0.4, borderColor: WINE },
  logo: { width: 104, height: 99.4, alignSelf: "center" },
  h1: { fontFamily: "Fraunces", fontSize: 30, color: WINE, textAlign: "center", marginTop: 12, lineHeight: 1.2 },
  heading: { flexDirection: "row", alignItems: "center", marginTop: 24, marginBottom: 12 },
  rule: { flexGrow: 1, height: 0.6, backgroundColor: LINE },
  h2: { fontFamily: "Fraunces", fontStyle: "italic", fontSize: 18, color: WINE, marginHorizontal: 14, lineHeight: 1.2 },
  wine: { marginBottom: 12 },
  line: { flexDirection: "row", alignItems: "flex-end" },
  name: { fontFamily: "Fraunces", fontSize: 13, maxWidth: "66%", lineHeight: 1.25 },
  dots: { flexGrow: 1, borderBottomWidth: 0.8, borderBottomColor: "#b9a48e", borderStyle: "dotted", marginHorizontal: 6, marginBottom: 3.5 },
  price: { fontFamily: "Fraunces", fontSize: 12.5, lineHeight: 1.25 },
  meta: { fontSize: 9, color: SOFT, marginTop: 2, lineHeight: 1.35, maxWidth: "78%" },
  footer: { position: "absolute", bottom: 38, left: 66, right: 66, textAlign: "center", fontSize: 7.5, color: SOFT },
});

function Klassisk({ sections, t, opts, logo }: Props) {
  const c = COPY[opts.locale];
  return (
    <Page size="A4" style={k.page}>
      <View fixed style={k.outer} />
      <View fixed style={k.inner} />
      <Image src={logo} style={k.logo} />
      <Text style={k.h1}>{c.title}</Text>
      {sections.map((s) => (
        <Rows
          key={s.title}
          wines={s.wines}
          heading={<View style={k.heading}><View style={k.rule} /><Text style={k.h2}>{s.title}</Text><View style={k.rule} /></View>}
          row={(w) => {
            const d = useful(w, t, opts);
            const prices = [d.glass && `${t.wines.glass.toLowerCase()} ${d.glass}`, `${t.wines.bottle.toLowerCase()} ${d.bottle}`].filter(Boolean).join("   ");
            return (
              <View style={k.wine}>
                <View style={k.line}>
                  <Text style={k.name}>{title(w)}</Text>
                  <View style={k.dots} />
                  <Text style={k.price}>{d.soldOut ?? prices}</Text>
                </View>
                <Text style={k.meta}>{[w.producer, d.origin, d.size].filter(Boolean).join("  ·  ")}</Text>
                {w.grapes ? <Text style={[k.meta, { fontStyle: "italic", marginTop: 0 }]}>{w.grapes}</Text> : null}
              </View>
            );
          }}
        />
      ))}
      <Text fixed style={k.footer} render={({ pageNumber, totalPages }) => `${c.prices}. ${c.standard}.${totalPages > 1 ? `   ${pageNumber} / ${totalPages}` : ""}`} />
    </Page>
  );
}

// ---------- 2. Modern ----------

const m = StyleSheet.create({
  page: { paddingTop: 34, paddingBottom: 46, fontFamily: "Work Sans", fontSize: 8, color: INK },
  band: { marginTop: -34, marginBottom: 8, backgroundColor: WINE, paddingHorizontal: 40, paddingTop: 34, paddingBottom: 22, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end" },
  h1: { fontFamily: "Fraunces", fontWeight: 600, fontSize: 44, color: CREAM, lineHeight: 1.05 },
  place: { color: CREAM, textAlign: "right", fontSize: 8.5, lineHeight: 1.5 },
  body: { paddingHorizontal: 40 },
  heading: { flexDirection: "row", alignItems: "flex-end", marginTop: 15, paddingBottom: 5, borderBottomWidth: 1.4, borderBottomColor: WINE },
  h2: { flexGrow: 1, fontFamily: "Fraunces", fontWeight: 600, fontSize: 15, color: WINE, lineHeight: 1.2 },
  col: { width: 58, textAlign: "right" },
  colHead: { width: 58, textAlign: "right", fontSize: 7.5, color: SOFT, marginBottom: 1.5 },
  row: { flexDirection: "row", paddingVertical: 5.5, borderBottomWidth: 0.5, borderBottomColor: LINE },
  main: { width: 212, paddingRight: 12 },
  side: { flexGrow: 1, flexBasis: 0 },
  sideText: { fontSize: 9, color: SOFT, lineHeight: 1.35 },
  name: { fontWeight: 600, fontSize: 10.5, lineHeight: 1.25 },
  soft: { fontSize: 9, color: SOFT, marginTop: 1, lineHeight: 1.3 },
  num: { fontWeight: 600, fontSize: 10.5, lineHeight: 1.2 },
  tiny: { fontSize: 7.5, color: SOFT, marginTop: 1 },
  footer: { position: "absolute", bottom: 22, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: SOFT },
});

function Modern({ sections, t, opts }: Props) {
  const c = COPY[opts.locale];
  return (
    <Page size="A4" style={m.page}>
      <View style={m.band}>
        <Text style={m.h1}>{c.title}</Text>
        <Text style={m.place}>{`Trosa Ost & Vin\n${ADDRESS}`}</Text>
      </View>
      <View style={m.body}>
        {sections.map((s) => (
          <Rows
            key={s.title}
            wines={s.wines}
            heading={
              <View style={m.heading}>
                <Text style={m.h2}>{s.title}</Text>
                <Text style={m.colHead}>{t.wines.colGlass}</Text>
                <Text style={m.colHead}>{t.wines.colBottle}</Text>
              </View>
            }
            row={(w) => {
              const d = useful(w, t, opts);
              return (
                <View style={m.row}>
                  <View style={m.main}>
                    <Text style={m.name}>{title(w)}</Text>
                    <Text style={m.soft}>{w.producer}</Text>
                  </View>
                  <View style={m.side}>
                    <Text style={m.sideText}>{d.origin}</Text>
                    {w.grapes ? <Text style={[m.sideText, { fontStyle: "italic" }]}>{w.grapes}</Text> : null}
                  </View>
                  <View style={m.col}>
                    <Text style={m.num}>{d.soldOut ? "" : (d.glass ?? "–")}</Text>
                    {d.pour && !d.soldOut ? <Text style={m.tiny}>{d.pour}</Text> : null}
                  </View>
                  <View style={m.col}>
                    <Text style={d.soldOut ? [m.num, { fontSize: 8, color: SOFT }] : m.num}>{d.soldOut ?? d.bottle}</Text>
                    {d.size ? <Text style={m.tiny}>{d.size}</Text> : null}
                  </View>
                </View>
              );
            }}
          />
        ))}
      </View>
      <View fixed style={m.footer}>
        <Text>{`${c.prices}. ${c.standard}.`}</Text>
        <Text render={({ pageNumber, totalPages }) => (totalPages > 1 ? `${pageNumber} / ${totalPages}` : "")} />
      </View>
    </Page>
  );
}

// ---------- 3. Häfte ----------

const h = StyleSheet.create({
  cover: { backgroundColor: WINE, alignItems: "center", justifyContent: "center", fontFamily: "Work Sans" },
  label: { width: 250, backgroundColor: CREAM, paddingTop: 34, paddingBottom: 28, paddingHorizontal: 24, alignItems: "center" },
  labelLine: { position: "absolute", top: 7, left: 7, right: 7, bottom: 7, borderWidth: 0.7, borderColor: "#b48a4a" },
  logo: { width: 138, height: 131.9 },
  coverTitle: { fontFamily: "Fraunces", fontStyle: "italic", fontSize: 30, color: WINE, marginTop: 22, lineHeight: 1.2 },
  coverText: { fontSize: 8.5, color: SOFT, marginTop: 14 },
  page: { paddingTop: 36, paddingBottom: 46, paddingHorizontal: 38, fontFamily: "Work Sans", fontSize: 8, color: INK },
  h2: { fontFamily: "Fraunces", fontStyle: "italic", fontSize: 23, color: WINE, marginTop: 10, marginBottom: 12, lineHeight: 1.2 },
  wine: { flexDirection: "row", marginBottom: 14 },
  main: { flexGrow: 1, flexBasis: 0, paddingRight: 16 },
  name: { fontFamily: "Fraunces", fontWeight: 600, fontSize: 12, lineHeight: 1.25 },
  meta: { fontSize: 8.5, color: SOFT, marginTop: 1.5, lineHeight: 1.35 },
  notes: { fontSize: 9, marginTop: 4, lineHeight: 1.45 },
  prices: { width: 66, borderLeftWidth: 0.7, borderLeftColor: "#b48a4a", paddingLeft: 10 },
  priceLabel: { fontSize: 7.5, color: SOFT },
  price: { fontFamily: "Fraunces", fontSize: 12, color: WINE, lineHeight: 1.2, marginBottom: 3 },
  footer: { position: "absolute", bottom: 22, left: 38, right: 38, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: SOFT },
});

function Hafte({ sections, t, opts, logo }: Props) {
  const c = COPY[opts.locale];
  const l = opts.locale;
  return (
    <>
      <Page size="A5" style={h.cover}>
        <View style={h.label}>
          <View style={h.labelLine} />
          <Image src={logo} style={h.logo} />
          <Text style={h.coverTitle}>{c.title}</Text>
          <Text style={h.coverText}>{ADDRESS}</Text>
        </View>
      </Page>
      <Page size="A5" style={h.page}>
        {sections.map((s) => (
          <Rows
            key={s.title}
            wines={s.wines}
            heading={<Text style={h.h2}>{s.title}</Text>}
            row={(w) => {
              const d = useful(w, t, opts);
              return (
                <View style={h.wine}>
                  <View style={h.main}>
                    <Text style={h.name}>{title(w)}</Text>
                    <Text style={h.meta}>{[w.producer, d.origin].filter(Boolean).join("  ·  ")}</Text>
                    {w.grapes ? <Text style={[h.meta, { fontStyle: "italic", marginTop: 0 }]}>{w.grapes}</Text> : null}
                    {d.notes ? <Text style={h.notes}>{d.notes}</Text> : null}
                  </View>
                  <View style={h.prices}>
                    {d.soldOut ? <Text style={h.priceLabel}>{d.soldOut}</Text> : (
                      <>
                        {d.glass ? <><Text style={h.priceLabel}>{[t.wines.glass, d.pour].filter(Boolean).join(" ")}</Text><Text style={h.price}>{d.glass}</Text></> : null}
                        <Text style={h.priceLabel}>{`${t.wines.bottle} ${formatVolume(w.bottle_size_ml, l)}`}</Text>
                        <Text style={h.price}>{d.bottle}</Text>
                      </>
                    )}
                  </View>
                </View>
              );
            }}
          />
        ))}
        <View fixed style={h.footer}>
          <Text>{c.prices}</Text>
          <Text render={({ pageNumber }) => String(pageNumber)} />
        </View>
      </Page>
    </>
  );
}

export function WineListDocument(props: Props) {
  const Design = { klassisk: Klassisk, modern: Modern, hafte: Hafte }[props.opts.design];
  return (
    <Document title={`${COPY[props.opts.locale].title} – Trosa Ost & Vin`} author="Trosa Ost & Vin" language={props.opts.locale}>
      {Design(props)}
    </Document>
  );
}

export async function createWinePdf(wines: WineRow[], t: Dict, opts: WinePdfOptions, base: string): Promise<Blob> {
  registerFonts(base);
  const sections = winesForPdf(wines, opts, t.wines);
  return pdf(<WineListDocument sections={sections} t={t} opts={opts} logo={`${base}/images/logo.png`} />).toBlob();
}
