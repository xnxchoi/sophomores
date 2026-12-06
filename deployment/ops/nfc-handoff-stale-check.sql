-- Appended after nfc-handoff-cleanup.sql in the installed file (installer 20261206-nfc-prep.sh): the run fails, and so
-- alerts, while an expired handoff older than 5 minutes is still there (NFC-HANDOFF.md, "Expiry and backups").
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.nfc_tap_handoffs WHERE expires_at < statement_timestamp() - interval '5 minutes') THEN
    RAISE EXCEPTION 'expired NFC handoffs older than 5 minutes remain';
  END IF;
END
$$;
