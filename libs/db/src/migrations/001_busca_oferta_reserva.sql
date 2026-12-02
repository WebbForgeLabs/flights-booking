CREATE TABLE buscas (
  id text PRIMARY KEY,
  origem char(3) NOT NULL,
  destino char(3) NOT NULL,
  ida date NOT NULL,
  volta date NOT NULL,
  fonte text NOT NULL CHECK (fonte IN ('catalogo', 'duffel')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (origem <> destino)
);

CREATE TABLE ofertas (
  id text PRIMARY KEY,
  busca_id text NOT NULL REFERENCES buscas (id) ON DELETE CASCADE,
  preco_centavos integer NOT NULL CHECK (preco_centavos > 0),
  moeda text NOT NULL CHECK (moeda = 'BRL')
);

CREATE TABLE trechos (
  id text PRIMARY KEY,
  oferta_id text NOT NULL REFERENCES ofertas (id) ON DELETE CASCADE,
  sentido text NOT NULL CHECK (sentido IN ('ida', 'volta')),
  origem char(3) NOT NULL,
  destino char(3) NOT NULL,
  data date NOT NULL,
  partida text NOT NULL,
  chegada text NOT NULL,
  duracao_min integer NOT NULL CHECK (duracao_min > 0),
  companhia text NOT NULL,
  paradas integer NOT NULL CHECK (paradas >= 0)
);

CREATE TABLE selecoes (
  id text PRIMARY KEY,
  oferta_id text NOT NULL REFERENCES ofertas (id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE reservas (
  reservation_id text PRIMARY KEY CHECK (reservation_id ~ '^FZ-[A-HJ-NP-Z2-9]{8}$'),
  selecao_id text NOT NULL REFERENCES selecoes (id),
  total_centavos integer NOT NULL CHECK (total_centavos > 0),
  viajante_nome text NOT NULL,
  viajante_email text NOT NULL,
  cartao_final char(4) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ofertas_busca_id_idx ON ofertas (busca_id);
CREATE INDEX trechos_oferta_id_idx ON trechos (oferta_id);
CREATE INDEX selecoes_oferta_id_idx ON selecoes (oferta_id);
