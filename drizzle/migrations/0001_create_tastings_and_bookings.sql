CREATE TABLE public.tastings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL CHECK (char_length(trim(title)) BETWEEN 2 AND 120),
  description TEXT NOT NULL DEFAULT '' CHECK (char_length(description) <= 1500),
  starts_at TIMESTAMPTZ NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 12 CHECK (capacity BETWEEN 1 AND 100),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tastings TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tastings TO authenticated;
GRANT ALL ON public.tastings TO service_role;
ALTER TABLE public.tastings ENABLE ROW LEVEL SECURITY;
CREATE INDEX tastings_starts_at_idx ON public.tastings (starts_at);

CREATE POLICY "Anyone can view upcoming tastings"
ON public.tastings FOR SELECT TO anon
USING (starts_at > now());
CREATE POLICY "Admins can view all tastings"
ON public.tastings FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can create tastings"
ON public.tastings FOR INSERT TO authenticated
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can update tastings"
ON public.tastings FOR UPDATE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')))
WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can delete tastings"
ON public.tastings FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE TABLE public.tasting_bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tasting_id UUID NOT NULL REFERENCES public.tastings(id) ON DELETE CASCADE,
  guest_name TEXT NOT NULL CHECK (char_length(trim(guest_name)) BETWEEN 2 AND 100),
  guest_email TEXT NOT NULL CHECK (char_length(guest_email) <= 255),
  party_size INTEGER NOT NULL CHECK (party_size BETWEEN 1 AND 12),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, DELETE ON public.tasting_bookings TO authenticated;
GRANT ALL ON public.tasting_bookings TO service_role;
ALTER TABLE public.tasting_bookings ENABLE ROW LEVEL SECURITY;
CREATE INDEX tasting_bookings_tasting_id_idx ON public.tasting_bookings (tasting_id, created_at DESC);

CREATE POLICY "Admins can view bookings"
ON public.tasting_bookings FOR SELECT TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins can delete bookings"
ON public.tasting_bookings FOR DELETE TO authenticated
USING ((select public.has_role((select auth.uid()), 'admin')));
