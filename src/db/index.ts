import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const useSupabaseDb = Boolean(
      process.env.SUPABASE_DB_HOST?.trim() && process.env.SUPABASE_DB_PASSWORD?.trim()
    );

    global._postgresPool = new Pool(
      useSupabaseDb
        ? {
            host: process.env.SUPABASE_DB_HOST,
            port: Number(process.env.SUPABASE_DB_PORT || 5432),
            user: process.env.SUPABASE_DB_USER || 'postgres',
            password: process.env.SUPABASE_DB_PASSWORD,
            database: process.env.SUPABASE_DB_NAME || 'postgres',
            ssl: { rejectUnauthorized: false },
            max: 10,
            connectionTimeoutMillis: 15000,
          }
        : {
            host: process.env.SQL_HOST,
            user: process.env.SQL_USER,
            password: process.env.SQL_PASSWORD,
            database: process.env.SQL_DB_NAME,
            max: 10,
            connectionTimeoutMillis: 15000,
          }
    );

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
export { pool };
