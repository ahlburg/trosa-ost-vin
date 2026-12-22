import { useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { CalendarDays, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import { createTasting, deleteTasting, deleteTastingBooking, listAdminTastings, updateTastingMedia } from "@/lib/tastings.functions";
import { removeWineImageFile } from "@/lib/wine-image";
import { wineImagePath } from "@/lib/wine-admin";
import { getSupabaseConfig } from "@/integrations/supabase/config";
import { TastingMediaFields } from "@/components/TastingMediaFields";
import { DEFAULT_TASTING_CAPACITY, tastingInputSchema } from "@/lib/tasting-schemas";
import { tastingMediaSchema } from "@/lib/tasting-media";
import { formatBookingDate, formatTastingDate } from "@/lib/tasting-format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GenreImage } from "@/components/GenreImage";

const adminTastingsQuery = queryOptions({
  queryKey: ["admin-tastings"],
  queryFn: () => listAdminTastings(),
});

export const Route = createFileRoute("/_authenticated/admin/provningar")({
  loader: ({ context }) => context.queryClient.ensureQueryData(adminTastingsQuery),
  head: () => ({
    meta: [
      { title: "Hantera provningar | Trosa Ost & Vin" },
      { name: "description", content: "Lägg upp provningar och hantera gästbokningar för Trosa Ost & Vin." },
      { property: "og:title", content: "Hantera provningar | Trosa Ost & Vin" },
      { property: "og:description", content: "Intern hantering av provningar och bokningar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminTastingsPage,
  errorComponent: ({ error, reset }) => (
    <section className="mx-auto max-w-3xl px-6 py-24" role="alert">
      <h1 className="text-3xl text-primary">Provningarna kunde inte laddas</h1>
      <p className="mt-4 text-muted-foreground">{error instanceof Error ? error.message : "Okänt fel."}</p>
      <div className="mt-6 flex gap-3">
        <Button onClick={() => reset()}>Försök igen</Button>
        <Button asChild variant="outline"><a href="/">Till startsidan</a></Button>
      </div>
    </section>
  ),
});

function AdminTastingsPage() {
  const { data: tastings } = useSuspenseQuery(adminTastingsQuery);
  const queryClient = useQueryClient();
  const runCreate = useServerFn(createTasting);
  const runDeleteTasting = useServerFn(deleteTasting);
  const runDeleteBooking = useServerFn(deleteTastingBooking);
  const [busy, setBusy] = useState(false);
  const runUpdateMedia = useServerFn(updateTastingMedia);
  // Ikon och bilder för formuläret "ny provning"
  const [newEmoji, setNewEmoji] = useState("");
  const [newImages, setNewImages] = useState<string[]>([]);
  const [newUploads, setNewUploads] = useState<string[]>([]);
  // Redigering av ikon/bilder på befintlig provning
  const [editId, setEditId] = useState<string | null>(null);
  const [editEmoji, setEditEmoji] = useState("");
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editUploads, setEditUploads] = useState<string[]>([]);

  const toPath = (url: string) => wineImagePath(url, getSupabaseConfig().url);
  const cleanFiles = (urls: string[]) => Promise.all(urls.map((u) => removeWineImageFile(toPath(u))));

  function startEdit(t: { id: string; emoji: string | null; image_urls: string[] }) {
    void cleanFiles(editUploads);
    setEditUploads([]);
    setEditId(t.id);
    setEditEmoji(t.emoji ?? "");
    setEditImages(t.image_urls);
  }
  function cancelEdit() {
    void cleanFiles(editUploads);
    setEditUploads([]);
    setEditId(null);
  }
  async function saveEdit(tasting: { id: string; image_urls: string[] }) {
    const parsed = tastingMediaSchema.safeParse({ emoji: editEmoji, imageUrls: editImages });
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Kontrollera ikon och bilder."); return; }
    setBusy(true);
    try {
      await runUpdateMedia({ data: { id: tasting.id, ...parsed.data } });
      // Bort-valda bilder och oanvända uppladdningar städas ur lagringen.
      const dropped = tasting.image_urls.filter((u) => !editImages.includes(u));
      const unused = editUploads.filter((u) => !editImages.includes(u));
      await cleanFiles([...dropped, ...unused]);
      setEditUploads([]);
      setEditId(null);
      await refresh();
      toast.success("Ikon och bilder är sparade.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Det gick inte att spara.");
    } finally {
      setBusy(false);
    }
  }

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin-tastings"] }),
      queryClient.invalidateQueries({ queryKey: ["upcoming-tastings"] }),
    ]);
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const localDate = String(values.get("startsAt") ?? "");
    const parsed = tastingInputSchema.safeParse({
      title: values.get("title"),
      description: values.get("description"),
      titleEn: values.get("titleEn"),
      descriptionEn: values.get("descriptionEn"),
      startsAt: localDate ? new Date(localDate).toISOString() : "",
      capacity: values.get("capacity") || DEFAULT_TASTING_CAPACITY,
      emoji: newEmoji,
      imageUrls: newImages,
    });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Kontrollera uppgifterna om provningen.");
      return;
    }

    setBusy(true);
    try {
      await runCreate({ data: parsed.data });
      await cleanFiles(newUploads.filter((u) => !newImages.includes(u)));
      form.reset();
      setNewEmoji(""); setNewImages([]); setNewUploads([]);
      await refresh();
      toast.success("Provningen är publicerad på gästsidan.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Provningen kunde inte sparas.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTasting(id: string, title: string) {
    if (!window.confirm(`Ta bort ”${title}” och alla dess bokningar?`)) return;
    setBusy(true);
    try {
      const images = tastings.find((x) => x.id === id)?.image_urls ?? [];
      await runDeleteTasting({ data: { id } });
      await cleanFiles(images);
      await refresh();
      toast.success("Provningen har tagits bort.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Provningen kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteBooking(id: string, guestName: string) {
    if (!window.confirm(`Ta bort bokningen för ${guestName}?`)) return;
    setBusy(true);
    try {
      await runDeleteBooking({ data: { id } });
      await refresh();
      toast.success("Bokningen har tagits bort och platserna är lediga igen.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Bokningen kunde inte tas bort.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-12 md:py-16">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-8">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Administration</p>
          <h1 className="mt-2 text-4xl text-primary md:text-5xl">Hantera provningar</h1>
          <span className="mt-3 flex gap-4 text-sm"><Link to="/admin/bord" className="text-muted-foreground underline underline-offset-2">Bordsbokningar</Link><Link to="/admin/vin" className="text-muted-foreground underline underline-offset-2">Hantera viner</Link></span>
        </div>
        <p className="text-sm text-muted-foreground">vin@henrikahlberg.com</p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <div>
          <GenreImage subject="tasting" className="mb-6 max-h-48" />
          <h2 className="text-3xl text-primary">Lägg upp ny provning</h2>
          <p className="mt-2 text-sm text-muted-foreground">Den blir synlig för gäster direkt efter att du sparat.</p>
          <form className="mt-6 space-y-5 border border-border bg-card p-6" onSubmit={handleCreate}>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-title">Titel</label>
              <Input id="tasting-title" name="title" placeholder="Till exempel: Ost & vin – februari" minLength={2} maxLength={120} required />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-date">Datum och tid</label>
              <Input id="tasting-date" name="startsAt" type="datetime-local" required />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-capacity">Antal platser</label>
              <Input id="tasting-capacity" name="capacity" type="number" min={1} max={100} defaultValue={DEFAULT_TASTING_CAPACITY} required />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-description">Beskrivning</label>
              <Textarea id="tasting-description" name="description" rows={5} maxLength={1500} placeholder="Vad får gästerna uppleva?" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-title-en">Titel på engelska (valfritt)</label>
              <Input id="tasting-title-en" name="titleEn" maxLength={120} />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="tasting-description-en">Beskrivning på engelska (valfritt)</label>
              <Textarea id="tasting-description-en" name="descriptionEn" rows={4} maxLength={1500} />
            </div>
            <TastingMediaFields
              idPrefix="new-tasting"
              emoji={newEmoji}
              images={newImages}
              disabled={busy}
              onEmojiChange={setNewEmoji}
              onImagesChange={setNewImages}
              onUploaded={(u) => setNewUploads((l) => [...l, u])}
            />
            <Button type="submit" disabled={busy}>{busy ? "Sparar …" : "Publicera provning"}</Button>
          </form>
        </div>

        <div>
          <h2 className="text-3xl text-primary">Provningar och bokningar</h2>
          {tastings.length === 0 ? (
            <p className="mt-6 border-y border-border py-8 text-muted-foreground">Inga provningar har lagts upp ännu.</p>
          ) : (
            <div className="mt-6 space-y-6">
              {tastings.map((tasting) => {
                const bookedSeats = tasting.bookings.reduce((sum, booking) => sum + booking.party_size, 0);
                return (
                  <article key={tasting.id} className="border border-border bg-card p-6">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h3 className="text-2xl text-primary">{tasting.emoji && <span className="mr-2" aria-hidden="true">{tasting.emoji}</span>}{tasting.title}</h3>
                        <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><CalendarDays aria-hidden="true" /> {formatTastingDate(tasting.starts_at)}</p>
                        <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground"><Users aria-hidden="true" /> {bookedSeats} av {tasting.capacity} platser bokade</p>
                      </div>
                      <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => handleDeleteTasting(tasting.id, tasting.title)}>
                        <Trash2 aria-hidden="true" /> Ta bort provning
                      </Button>
                    </div>
                    {tasting.description && <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{tasting.description}</p>}
                    {editId === tasting.id ? (
                      <div className="mt-5 space-y-4 border border-border bg-background p-4">
                        <TastingMediaFields
                          idPrefix={`edit-${tasting.id}`}
                          emoji={editEmoji}
                          images={editImages}
                          disabled={busy}
                          onEmojiChange={setEditEmoji}
                          onImagesChange={setEditImages}
                          onUploaded={(u) => setEditUploads((l) => [...l, u])}
                        />
                        <div className="flex gap-3">
                          <Button type="button" size="sm" disabled={busy} onClick={() => saveEdit(tasting)}>Spara</Button>
                          <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={cancelEdit}>Avbryt</Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        {tasting.image_urls.slice(0, 4).map((u) => <img key={u} src={u} alt="" className="h-12 w-16 rounded object-cover" />)}
                        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => startEdit(tasting)}>
                          {tasting.emoji || tasting.image_urls.length ? "Ändra ikon och bilder" : "Lägg till ikon och bilder"}
                        </Button>
                      </div>
                    )}
                    <div className="mt-6 border-t border-border pt-5">
                      <h4 className="font-medium">Gäster</h4>
                      {tasting.bookings.length === 0 ? (
                        <p className="mt-3 text-sm text-muted-foreground">Inga bokningar ännu.</p>
                      ) : (
                        <ul className="mt-3 divide-y divide-border">
                          {tasting.bookings.map((booking) => (
                            <li key={booking.id} className="flex flex-wrap items-center justify-between gap-3 py-4 text-sm">
                              <div>
                                <p className="font-medium">{booking.guest_name} · {booking.party_size} {booking.party_size === 1 ? "plats" : "platser"}</p>
                                <a className="text-muted-foreground underline underline-offset-2" href={`mailto:${booking.guest_email}`}>{booking.guest_email}</a>
                                <p className="mt-1 text-xs text-muted-foreground">Bokad {formatBookingDate(booking.created_at)}</p>
                              </div>
                              <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={() => handleDeleteBooking(booking.id, booking.guest_name)}>
                                <Trash2 aria-hidden="true" /> Ta bort bokning
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
