-- Petit Poto sur Neon : quartiers, code de transfert et plafond par adversaire.
-- Même découpage que 0001 : une instruction par point-virgule en fin de ligne.

-- 1. Le jeu compte maintenant 16 clubs et 17 terrains : on élargit les bornes.
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_ground_check;
ALTER TABLE matches ADD CONSTRAINT matches_ground_check CHECK (ground BETWEEN 0 AND 63);
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_home_club_check;
ALTER TABLE matches ADD CONSTRAINT matches_home_club_check CHECK (home_club BETWEEN 0 AND 63);
ALTER TABLE matches DROP CONSTRAINT IF EXISTS matches_away_club_check;
ALTER TABLE matches ADD CONSTRAINT matches_away_club_check CHECK (away_club BETWEEN 0 AND 63);

-- 2. Quartier choisi par le joueur (0 Yopougon … 8 Bingerville, voir
--    src/career/store.ts). Jamais détecté : c'est le joueur qui le choisit.
ALTER TABLE players ADD COLUMN IF NOT EXISTS quartier smallint CHECK (quartier BETWEEN 0 AND 8);

-- Quartier de chaque joueur au moment du match : changer de quartier ne
-- déplace pas les points déjà gagnés.
ALTER TABLE matches ADD COLUMN IF NOT EXISTS home_quartier smallint CHECK (home_quartier BETWEEN 0 AND 8);
ALTER TABLE matches ADD COLUMN IF NOT EXISTS away_quartier smallint CHECK (away_quartier BETWEEN 0 AND 8);

-- 3. Code de transfert : récupérer son profil sur un autre appareil.
--    Le code vit dix minutes et ne sert qu'une fois.
CREATE TABLE IF NOT EXISTS player_transfers (
  code        text PRIMARY KEY CHECK (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  player      uuid NOT NULL REFERENCES players (id) ON DELETE CASCADE,
  expires_at  timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS player_transfers_expiry ON player_transfers (expires_at);

-- 4. Même vue qu'en 0001, avec le quartier de chaque côté en dernière colonne.
CREATE OR REPLACE VIEW match_sides AS
  SELECT m.id, m.confirmed_at, m.rule, 0 AS side, m.home_club AS club, m.home_player AS player,
         m.away_player AS opponent, m.home_score AS goals_for, m.away_score AS goals_against,
         sign((m.home_score - m.away_score) * 100 + coalesce(m.home_pens, 0) - coalesce(m.away_pens, 0))::int AS outcome,
         m.home_quartier AS quartier
    FROM matches m WHERE m.status = 'confirmed'
  UNION ALL
  SELECT m.id, m.confirmed_at, m.rule, 1, m.away_club, m.away_player, m.home_player,
         m.away_score, m.home_score,
         sign((m.away_score - m.home_score) * 100 + coalesce(m.away_pens, 0) - coalesce(m.home_pens, 0))::int,
         m.away_quartier
    FROM matches m WHERE m.status = 'confirmed';

-- 5. Ce qui compte pour les classements publics : deux profils différents,
--    et au plus trois matchs par jour (UTC) contre le même adversaire.
CREATE OR REPLACE VIEW counted_sides AS
  SELECT * FROM (
    SELECT s.*, row_number() OVER (
             PARTITION BY s.player, s.opponent, (s.confirmed_at AT TIME ZONE 'UTC')::date
             ORDER BY s.confirmed_at, s.id) AS nth
      FROM match_sides s
     WHERE s.player IS NOT NULL AND s.opponent IS NOT NULL AND s.opponent <> s.player
  ) t WHERE t.nth <= 3;
