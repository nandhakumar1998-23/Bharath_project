import * as dotenv from 'dotenv';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from './index.ts';
import { authSessions, users } from './schema.ts';
import { hashPassword, provisionSuperuser } from './auth.ts';
import { SUPERUSER_EMAIL } from '../lib/superuser.ts';

dotenv.config();

// Test/partner demo accounts seeded by src/db/seed.ts. Their password is
// reset to TEST_USER_PASSWORD (default Partner@123) — NOT a real partner's.
const TEST_USERS = [
  { email: 'school@bmart.partner.com', name: 'Green Valley School', role: 'school', businessName: 'Green Valley School', businessType: 'Bags' },
  { email: 'college@bmart.partner.com', name: 'City College Stores', role: 'college', businessName: 'City College Stores', businessType: 'Bags' },
] as const;

async function revokeSessions(userId: number) {
  await db.delete(authSessions).where(eq(authSessions.userId, userId));
}

/**
 * Resets ONLY the configured superuser (SUPERUSER_EMAIL, password from
 * SUPERUSER_PASSWORD) and the seeded school/college test accounts.
 * Real dealer/retailer/partner passwords are never touched.
 * Old sessions for the reset accounts are revoked, so they must sign in again.
 */
async function resetPasswords() {
  const testPassword = process.env.TEST_USER_PASSWORD || 'Partner@123';
  if (testPassword.length < 8) throw new Error('TEST_USER_PASSWORD must be at least 8 characters.');

  const admin = await provisionSuperuser();
  await revokeSessions(admin.id);
  console.log(`Reset superuser password: ${SUPERUSER_EMAIL} (role=${admin.role}, sessions revoked)`);

  for (const tu of TEST_USERS) {
    const [existing] = await db.select().from(users).where(eq(users.email, tu.email)).limit(1);
    let userId: number;
    if (existing) {
      await db.update(users).set({
        passwordHash: hashPassword(testPassword),
        role: tu.role,
        approvalStatus: 'approved',
        isActive: true,
      }).where(eq(users.id, existing.id));
      userId = existing.id;
    } else {
      const [created] = await db.insert(users).values({
        uid: randomUUID(),
        email: tu.email,
        passwordHash: hashPassword(testPassword),
        name: tu.name,
        role: tu.role,
        approvalStatus: 'approved',
        isActive: true,
        businessName: tu.businessName,
        businessType: tu.businessType,
        mobile: '+91 98765 43210',
        city: 'Coimbatore',
      }).returning();
      userId = created.id;
    }
    await revokeSessions(userId);
    console.log(`Reset test user password: ${tu.email} (role=${tu.role}, sessions revoked)`);
  }
}

resetPasswords().catch((error) => {
  console.error('Password reset failed:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
}).finally(async () => {
  await pool.end();
});
