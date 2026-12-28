-- migrate:up
CREATE TABLE products (
  id uuid PRIMARY KEY,
  sku text NOT NULL UNIQUE,
  name text NOT NULL,
  price bigint NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'sold')),
  created_at timestamptz(3) NOT NULL,
  created_by uuid NOT NULL,
  updated_at timestamptz(3) NOT NULL,
  updated_by uuid NOT NULL,
  deleted_at timestamptz(3),
  deleted_by uuid
);

CREATE INDEX products_deleted_at_created_at_id_index ON products (deleted_at, created_at, id);

-- migrate:down
DROP TABLE products;
