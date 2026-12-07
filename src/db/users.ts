import { and, eq, inArray, ne } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from './index.ts';
import { users } from './schema.ts';
import { hashPassword } from './auth.ts';

export async function createManagedUser(input: any) {
  const email = String(input.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.com$/i.test(email)) throw new Error('Enter a valid email address ending in .com.');
  if (!['dealer', 'retailer', 'school', 'college'].includes(input.role)) throw new Error('Choose dealer, retailer, school, or college.');
  if (String(input.password || '').length < 8) throw new Error('Temporary password must be at least 8 characters.');
  const [created] = await db.insert(users).values({
    uid: randomUUID(), email, passwordHash: hashPassword(input.password),
    name: String(input.name || '').trim() || 'Business Partner',
    role: input.role, approvalStatus: 'approved', isActive: true,
    businessName: String(input.businessName || '').trim(), mobile: String(input.mobile || '').trim(),
    city: String(input.city || '').trim(),
  }).returning();
  return created;
}

export async function updateManagedUser(id: number, input: any) {
  const updates: any = {};
  for (const key of ['name', 'mobile', 'businessName', 'city'] as const) {
    if (input[key] !== undefined) updates[key] = String(input[key]).trim();
  }
  if (input.role !== undefined) {
    if (!['dealer', 'retailer', 'school', 'college'].includes(input.role)) throw new Error('Choose dealer, retailer, school, or college.');
    updates.role = input.role;
  }
  if (input.approvalStatus !== undefined) {
    if (!['pending', 'approved', 'rejected'].includes(input.approvalStatus)) throw new Error('Choose a valid account status.');
    updates.approvalStatus = input.approvalStatus;
  }
  if (input.isActive !== undefined) updates.isActive = Boolean(input.isActive);
  const [updated] = await db.update(users).set(updates).where(and(eq(users.id, id), ne(users.role, 'admin'))).returning();
  if (!updated) throw new Error('User not found.');
  return updated;
}

export async function softDeleteManagedUsers(ids: number[]) {
  const safeIds = [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))];
  if (!safeIds.length) throw new Error('Select at least one user.');
  const updated = await db.update(users).set({ isActive: false }).where(and(inArray(users.id, safeIds), ne(users.role, 'admin'))).returning({ id: users.id });
  return { deletedCount: updated.length };
}

export async function getOrCreateUser(uid: string, _email?: string, _displayName?: string) {
  const [user] = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (!user) throw new Error('Authenticated account was not found in PostgreSQL.');
  return user;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<{
    name: string;
    mobile: string;
    businessName: string;
    businessType: string;
    gstin: string;
    hasGst: boolean;
    businessAddress: string;
    deliveryAddress: string;
    city: string;
    state: string;
    pincode: string;
    preferredLanguage: string;
  }>
) {
  try {
    const updated = await db
      .update(users)
      .set(updates)
      .where(eq(users.uid, uid))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update user profile:', error);
    throw new Error('Unable to update account profile.', { cause: error });
  }
}
