import { Pool } from 'pg';

export const pool = new Pool({
  connectionString:
    process.env.POSTGRES_DATABASE_URL ??
    'postgresql://postgres:mysecretpassword@localhost:5432/postgres',
});

// Runs once at module load — both checkInDB and finalize share this promise
export const tableReady: Promise<void> = pool
  .query(`
    CREATE TABLE IF NOT EXISTS products (
      id              SERIAL PRIMARY KEY,
      product_name    TEXT          NOT NULL,
      vendor          TEXT          NOT NULL,
      unit_price      DECIMAL(10,2),
      quantity        INTEGER,
      vendor_location TEXT,
      purchase_date   DATE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS products_vendor_product_uidx
      ON products (product_name, vendor);
  `)
  .then(() => console.log('✅ Products table ready'))
  .catch((err) => console.error('❌ Products table init failed:', err));
