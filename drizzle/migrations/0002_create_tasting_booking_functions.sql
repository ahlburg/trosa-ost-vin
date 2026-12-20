CREATE OR REPLACE FUNCTION public.list_upcoming_tastings()
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  starts_at TIMESTAMPTZ,
  capacity INTEGER,
  booked_seats INTEGER,
  available_seats INTEGER
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    t.id,
    t.title,
    t.description,
    t.starts_at,
    t.capacity,
    COALESCE(SUM(b.party_size), 0)::INTEGER AS booked_seats,
    (t.capacity - COALESCE(SUM(b.party_size), 0))::INTEGER AS available_seats
  FROM public.tastings AS t
  LEFT JOIN public.tasting_bookings AS b ON b.tasting_id = t.id
  WHERE t.starts_at > now()
  GROUP BY t.id
  ORDER BY t.starts_at ASC
  LIMIT 50
$$;
REVOKE EXECUTE ON FUNCTION public.list_upcoming_tastings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_upcoming_tastings() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.book_tasting(
  p_tasting_id UUID,
  p_guest_name TEXT,
  p_guest_email TEXT,
  p_party_size INTEGER
)
RETURNS UUID
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_capacity INTEGER;
  v_booked INTEGER;
  v_booking_id UUID;
  v_email TEXT := lower(trim(p_guest_email));
BEGIN
  IF char_length(trim(p_guest_name)) NOT BETWEEN 2 AND 100 THEN
    RAISE EXCEPTION 'INVALID_NAME' USING ERRCODE = '22023';
  END IF;
  IF char_length(v_email) > 255 OR v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN
    RAISE EXCEPTION 'INVALID_EMAIL' USING ERRCODE = '22023';
  END IF;
  IF p_party_size NOT BETWEEN 1 AND 12 THEN
    RAISE EXCEPTION 'INVALID_PARTY_SIZE' USING ERRCODE = '22023';
  END IF;

  SELECT capacity INTO v_capacity
  FROM public.tastings
  WHERE id = p_tasting_id AND starts_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'TASTING_UNAVAILABLE' USING ERRCODE = 'P0002';
  END IF;

  SELECT COALESCE(SUM(party_size), 0) INTO v_booked
  FROM public.tasting_bookings
  WHERE tasting_id = p_tasting_id;

  IF v_booked + p_party_size > v_capacity THEN
    RAISE EXCEPTION 'NOT_ENOUGH_SEATS' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.tasting_bookings (tasting_id, guest_name, guest_email, party_size)
  VALUES (p_tasting_id, trim(p_guest_name), v_email, p_party_size)
  RETURNING id INTO v_booking_id;

  RETURN v_booking_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.book_tasting(UUID, TEXT, TEXT, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.book_tasting(UUID, TEXT, TEXT, INTEGER) TO anon, authenticated, service_role;
