-- Petit Poto sur Neon : schéma initial.
-- Chaque instruction se termine par un point-virgule en fin de ligne :
-- scripts/migrate.mjs découpe le fichier ainsi. Le même fichier se colle
-- tel quel dans l'éditeur SQL de la console Neon.

-- 1. Invitations « Sur le même Wi-Fi » (équivalent des clés pg:room / pg:answer
--    d'Upstash). La description WebRTC ne vit que deux minutes.
CREATE TABLE IF NOT EXISTS duo_rooms (
  code        text PRIMARY KEY CHECK (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  scope       text NOT NULL,
  club        smallint NOT NULL CHECK (club BETWEEN 0 AND 10),
  mode        text NOT NULL CHECK (mode IN ('versus', 'coop')),
  sdp         text NOT NULL,
  owner       text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS duo_rooms_scope ON duo_rooms (scope, created_at DESC);
CREATE INDEX IF NOT EXISTS duo_rooms_expiry ON duo_rooms (expires_at);

CREATE TABLE IF NOT EXISTS duo_answers (
  owner       text PRIMARY KEY,
  sdp         text NOT NULL,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS duo_answers_expiry ON duo_answers (expires_at);

-- 2. Limites de débit par minute (équivalent de INCR + EXPIRE).
CREATE TABLE IF NOT EXISTS rate_limits (
  bucket      text PRIMARY KEY,
  hits        integer NOT NULL,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_expiry ON rate_limits (expires_at);

-- 3. Joueurs en ligne. visitor est l'empreinte HMAC d'un identifiant
--    aléatoire d'onglet, jamais l'identifiant lui-même.
CREATE TABLE IF NOT EXISTS presence (
  visitor     text PRIMARY KEY,
  place       text NOT NULL CHECK (place IN ('menu', 'queue', 'match')),
  seen_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS presence_seen ON presence (seen_at);

-- 4. Partie rapide : file d'attente avec quelqu'un d'en ligne.
--    transport 'direct' = WebRTC comme aujourd'hui (sdp = offre de l'hôte),
--    transport 'relay'  = relais en direct (voir ../relay), room = salle du relais.
--    scope NULL = n'importe qui sur le site, sinon empreinte du réseau.
CREATE TABLE IF NOT EXISTS quick_tickets (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner         text NOT NULL,
  partner       text,
  scope         text,
  transport     text NOT NULL CHECK (transport IN ('direct', 'relay')),
  mode          text NOT NULL CHECK (mode IN ('versus', 'coop')),
  rule          smallint NOT NULL CHECK (rule BETWEEN 0 AND 9),
  club          smallint NOT NULL CHECK (club BETWEEN 0 AND 10),
  partner_club  smallint CHECK (partner_club BETWEEN 0 AND 10),
  sdp           text,
  answer        text,
  room          text,
  status        text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'matched', 'closed')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  matched_at    timestamptz,
  expires_at    timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS quick_waiting ON quick_tickets (transport, mode, rule, created_at) WHERE status = 'waiting';
CREATE INDEX IF NOT EXISTS quick_expiry ON quick_tickets (expires_at);

-- 5. Profils sans compte : un pseudo et une clé gardée par le navigateur.
--    On ne stocke que l'empreinte de la clé.
CREATE TABLE IF NOT EXISTS players (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pseudo      text NOT NULL CHECK (char_length(pseudo) BETWEEN 2 AND 16),
  key_hash    text NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  seen_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS players_pseudo ON players (lower(pseudo));

-- 6. Résultats des matchs à deux. Un match ne compte qu'une fois confirmé
--    par les deux appareils avec le même résultat.
CREATE TABLE IF NOT EXISTS matches (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session       text NOT NULL,
  round         integer NOT NULL CHECK (round BETWEEN 0 AND 1000),
  rule          smallint NOT NULL CHECK (rule BETWEEN 0 AND 9),
  ground        smallint NOT NULL CHECK (ground BETWEEN 0 AND 9),
  home_club     smallint NOT NULL CHECK (home_club BETWEEN 0 AND 10),
  away_club     smallint NOT NULL CHECK (away_club BETWEEN 0 AND 10),
  home_score    smallint NOT NULL CHECK (home_score BETWEEN 0 AND 99),
  away_score    smallint NOT NULL CHECK (away_score BETWEEN 0 AND 99),
  home_pens     smallint CHECK (home_pens BETWEEN 0 AND 99),
  away_pens     smallint CHECK (away_pens BETWEEN 0 AND 99),
  seconds       smallint NOT NULL CHECK (seconds BETWEEN 0 AND 900),
  home_player   uuid REFERENCES players (id) ON DELETE SET NULL,
  away_player   uuid REFERENCES players (id) ON DELETE SET NULL,
  first_side    smallint NOT NULL CHECK (first_side IN (0, 1)),
  status        text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'disputed')),
  reported_at   timestamptz NOT NULL DEFAULT now(),
  confirmed_at  timestamptz,
  UNIQUE (session, round)
);
CREATE INDEX IF NOT EXISTS matches_confirmed ON matches (confirmed_at) WHERE status = 'confirmed';
CREATE INDEX IF NOT EXISTS matches_home_player ON matches (home_player, confirmed_at DESC);
CREATE INDEX IF NOT EXISTS matches_away_player ON matches (away_player, confirmed_at DESC);

-- Une ligne par équipe et par match confirmé, pour les classements.
-- outcome : 1 victoire, 0 nul, -1 défaite (les tirs au but départagent un nul).
CREATE OR REPLACE VIEW match_sides AS
  SELECT m.id, m.confirmed_at, m.rule, 0 AS side, m.home_club AS club, m.home_player AS player,
         m.away_player AS opponent, m.home_score AS goals_for, m.away_score AS goals_against,
         sign((m.home_score - m.away_score) * 100 + coalesce(m.home_pens, 0) - coalesce(m.away_pens, 0))::int AS outcome
    FROM matches m WHERE m.status = 'confirmed'
  UNION ALL
  SELECT m.id, m.confirmed_at, m.rule, 1, m.away_club, m.away_player, m.home_player,
         m.away_score, m.home_score,
         sign((m.away_score - m.home_score) * 100 + coalesce(m.away_pens, 0) - coalesce(m.home_pens, 0))::int
    FROM matches m WHERE m.status = 'confirmed';

CREATE TABLE IF NOT EXISTS schema_migrations (
  name        text PRIMARY KEY,
  applied_at  timestamptz NOT NULL DEFAULT now()
);
