-- Optional: the app creates these tables automatically on first request.
-- You can also paste this into the Neon SQL Editor.

CREATE TABLE IF NOT EXISTS rounds (
  id                SERIAL PRIMARY KEY,
  number            INT NOT NULL,
  phase             TEXT NOT NULL DEFAULT 'submitting',  -- submitting | voting | closed
  images            JSONB NOT NULL,
  winner_caption_id INT,
  bonusly_sent      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at         TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS captions (
  id         SERIAL PRIMARY KEY,
  round_id   INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  image_id   TEXT NOT NULL,
  email      TEXT NOT NULL,
  name       TEXT NOT NULL,
  text       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (round_id, image_id, email)          -- one caption per person per image, no edits
);

CREATE TABLE IF NOT EXISTS votes (
  round_id    INT NOT NULL REFERENCES rounds(id) ON DELETE CASCADE,
  image_id    TEXT NOT NULL,
  voter_email TEXT NOT NULL,
  caption_id  INT NOT NULL REFERENCES captions(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (round_id, image_id, voter_email) -- one vote per person per image
);
