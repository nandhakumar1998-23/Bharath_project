import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { and, eq, gt } from 'drizzle-orm';
import { db } from './index.ts';
import { authSessions, notificationLogs, registrationRequests, users } from './schema.ts';
import { isSuperuserEmail, SUPERUSER_EMAIL } from '../lib/superuser.ts';

const SESSION_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;

export function hashPassword(password: string) {
  const salt = randomBytes(16);
  const derived = scryptSync(password, salt, 64);
  return `${salt.toString('hex')}:${derived.toString('hex')}`;
}

export function verifyPassword(password: string, encoded: string) {
  const [saltHex, expectedHex] = encoded.split(':');
  if (!saltHex || !expectedHex) return false;
  try {
    const expected = Buffer.from(expectedHex, 'hex');
    const actual = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

const tokenDigest = (token: string) => createHash('sha256').update(token).digest('hex');

export async function createAuthSession(userId: number) {
  const token = randomBytes(32).toString('base64url');
  await db.insert(authSessions).values({
    tokenHash: tokenDigest(token),
    userId,
    expiresAt: new Date(Date.now() + SESSION_LIFETIME_MS),
  });
  return token;
}

export async function authenticateSession(token: string) {
  const [session] = await db
    .select({ user: users })
    .from(authSessions)
    .innerJoin(users, eq(authSessions.userId, users.id))
    .where(and(eq(authSessions.tokenHash, tokenDigest(token)), gt(authSessions.expiresAt, new Date())))
    .limit(1);
  return session?.user || null;
}

export async function revokeAuthSession(token: string) {
  await db.delete(authSessions).where(eq(authSessions.tokenHash, tokenDigest(token)));
}

export async function authenticateUser(emailInput: string, password: string) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (!user || !user.isActive || !user.passwordHash || !verifyPassword(password, user.passwordHash)) return null;
  const token = await createAuthSession(user.id);
  return { token, user };
}

export async function registerPartnerAccount(input: {
  accountType: 'dealer' | 'retailer' | 'school' | 'college';
  businessName: string;
  ownerName: string;
  mobile: string;
  alternateMobile?: string;
  email: string;
  password: string;
  businessType: string;
  gstin?: string;
  businessAddress: string;
  deliveryAddress?: string;
  city: string;
  state: string;
  pincode: string;
  gstDocUploaded?: boolean;
  businessProofUploaded?: boolean;
  ownerIdUploaded?: boolean;
  shopPhotoUploaded?: boolean;
}) {
  const email = input.email.trim().toLowerCase();
  if (isSuperuserEmail(email)) {
    throw new Error('This email belongs to the B-Mart superuser. Sign in to the admin account or use a different email for partner registration.');
  }
  if (!['dealer', 'retailer', 'school', 'college'].includes(input.accountType)) throw new Error('Choose a valid partner account type.');
  if (!/^[^\s@]+@[^\s@]+\.com$/i.test(email)) throw new Error('Enter a valid business email address ending in .com.');
  if (input.password.length < 8 || input.password.length > 128) throw new Error('Password must be between 8 and 128 characters.');
  if (!input.businessName.trim() || !input.ownerName.trim() || !input.mobile.trim()) {
    throw new Error('Business name, owner name, and mobile are required.');
  }

  const uid = randomUUID();
  const applicationCode = `REG-${new Date().getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  const passwordHash = hashPassword(input.password);

  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) throw new Error('An account with this email already exists. Sign in instead.');

    const [user] = await tx.insert(users).values({
      uid,
      email,
      passwordHash,
      name: input.ownerName.trim(),
      role: input.accountType,
      approvalStatus: 'pending',
      mobile: input.mobile.trim(),
      businessName: input.businessName.trim(),
      businessType: input.businessType,
      gstin: input.gstin?.trim() || '',
      hasGst: Boolean(input.gstin?.trim()),
      businessAddress: input.businessAddress.trim(),
      deliveryAddress: input.deliveryAddress?.trim() || input.businessAddress.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
    }).returning();

    await tx.insert(registrationRequests).values({
      applicationCode,
      userUid: uid,
      accountType: input.accountType,
      businessName: input.businessName.trim(),
      ownerName: input.ownerName.trim(),
      mobile: input.mobile.trim(),
      alternateMobile: input.alternateMobile?.trim() || '',
      email,
      businessType: input.businessType,
      gstin: input.gstin?.trim() || '',
      businessAddress: input.businessAddress.trim(),
      deliveryAddress: input.deliveryAddress?.trim() || input.businessAddress.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      pincode: input.pincode.trim(),
      gstDocUploaded: Boolean(input.gstDocUploaded),
      businessProofUploaded: Boolean(input.businessProofUploaded),
      ownerIdUploaded: Boolean(input.ownerIdUploaded),
      shopPhotoUploaded: Boolean(input.shopPhotoUploaded),
      status: 'pending',
    });

    await tx.insert(notificationLogs).values({
      recipientName: input.businessName.trim(),
      recipientPhone: input.mobile.trim(),
      triggerEvent: 'Registration Submitted',
      referenceCode: applicationCode,
      messageBody: `Hello ${input.ownerName.trim()}, your ${input.accountType} application (${applicationCode}) is queued for B-Mart verification.`,
      deliveryStatus: 'Queued',
    });

    return { applicationCode, uid: user.uid };
  });
}

export async function provisionSuperuser(password = process.env.SUPERUSER_PASSWORD || '') {
  if (password.length < 10) {
    throw new Error('Set SUPERUSER_PASSWORD to at least 10 characters before provisioning the admin account.');
  }
  const [existing] = await db.select().from(users).where(eq(users.email, SUPERUSER_EMAIL)).limit(1);
  const passwordHash = hashPassword(password);
  if (existing) {
    const [updated] = await db.update(users).set({
      passwordHash,
      role: 'admin',
      approvalStatus: 'approved',
    }).where(eq(users.id, existing.id)).returning();
    return updated;
  }
  const [created] = await db.insert(users).values({
    uid: randomUUID(),
    email: SUPERUSER_EMAIL,
    passwordHash,
    name: 'B-Mart Superuser',
    role: 'admin',
    approvalStatus: 'approved',
    businessName: 'B-Mart Head Office (Coimbatore)',
  }).returning();
  return created;
}
