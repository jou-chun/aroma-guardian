ALTER TABLE members ADD COLUMN paid_at INTEGER;
ALTER TABLE members ADD COLUMN membership_started_at INTEGER;
ALTER TABLE members ADD COLUMN membership_expires_at INTEGER;

UPDATE members
SET paid_at = updated_at,
    membership_started_at = updated_at,
    membership_expires_at = CAST(strftime(
      '%s',
      datetime(
        updated_at,
        'unixepoch',
        CASE WHEN tier_code = 'FRANKINCENSE' THEN '+3 years' ELSE '+1 year' END
      )
    ) AS INTEGER)
WHERE payment_status = 'paid';

CREATE INDEX members_expiry_idx ON members(membership_expires_at);

PRAGMA optimize;
