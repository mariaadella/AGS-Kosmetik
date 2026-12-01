import { count, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { users } from './schema.ts';

const INITIAL_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'mariaadella0646@gmail.com').toLowerCase();

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const normalizedEmail = email.toLowerCase();
    const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

    if (existing.length > 0) {
      let role = existing[0].role;
      if (normalizedEmail === INITIAL_ADMIN_EMAIL && role !== 'admin') {
        const updated = await db
          .update(users)
          .set({ role: 'admin', email: normalizedEmail, name: name || existing[0].name })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    // Check if there are any admins yet; grant admin to the initial configured email or first admin user
    const [{ total }] = await db.select({ total: count() }).from(users);
    const assignedRole =
      normalizedEmail === INITIAL_ADMIN_EMAIL || Number(total) === 0 ? 'admin' : 'user';

    const result = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        name: name || null,
        role: assignedRole,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          name: name || null,
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Gagal memverifikasi akun pengguna di database.', { cause: error });
  }
}
