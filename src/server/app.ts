import * as dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import {
  addVariantToProduct,
  adjustStoreCardBalance,
  applyForStoreCard,
  adjustWarehouseStock,
  confirmDeliveryReceiptAndSyncStock,
  createDamagedReturnRequest,
  createProductWithInitialVariants,
  getPublicCatalog,
  getWorkspaceBootstrap,
  placeWholesaleOrder,
  requestOrderCancellation,
  requestCardTopUp,
  reviewCardTopUp,
  resolveDamagedReturn,
  reviewRegistration,
  savePlatformConfiguration,
  sendTestWhatsappBroadcast,
  submitRegistration,
  toggleTemplateActive,
  updateOrderFulfilment,
  updateProductWholesalePrice,
  updateStoreCardShipment,
} from '../db/repository.ts';
import { createManagedUser, softDeleteManagedUsers, updateManagedUser, updateUserProfile } from '../db/users.ts';
import { getDatabaseHostMasked, isDatabaseConfigured, isSslEnabled, pool } from '../db/index.ts';
import { AuthRequest, requireAdmin, requireAuth } from '../middleware/auth.ts';
import {
  authenticateUser,
  registerPartnerAccount,
  revokeAuthSession,
} from '../db/auth.ts';

dotenv.config();

let schemaReady: Promise<void> | undefined;

/**
 * Idempotent schema guard that the long-lived server used to run once at
 * startup. On Vercel there is no startup hook, so it runs once per function
 * instance instead; a failure clears the cache so the next request retries.
 */
export function ensureDatabaseSchema(): Promise<void> {
  schemaReady ??= (async () => {
    await pool.query('ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true');
  })();
  return schemaReady.catch((error) => {
    schemaReady = undefined;
    console.error('Database schema check failed:', error);
    throw error;
  });
}

export function createApp() {
const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN || '*' }));
app.use(express.json({ limit: '2mb' }));

  // Ensure the idempotent users.is_active column exists (once per process).
  app.use('/api', async (_req, _res, next) => {
    try { await ensureDatabaseSchema(); } catch { /* surfaced by routes / /api/health */ }
    next();
  });

const REQUIRED_TABLES = ['products', 'product_variants', 'platform_settings', 'users', 'auth_sessions'];

app.get('/api/health', async (_req, res) => {
  const databaseConfigured = isDatabaseConfigured();
  try {
    // Read-only identity check: connected database name (current_database())
    // plus which required application tables exist. Hostname is reported
    // masked from the active pool configuration — credentials are never
    // included. (inet_server_addr() on Neon pooled connections returns the
    // pooler address, not the project hostname, so the config host is the
    // comparable identifier.)
    const [dbResult, tablesResult] = await Promise.all([
      pool.query('SELECT current_database() AS name'),
      pool.query(
        `SELECT table_name FROM information_schema.tables
          WHERE table_schema = 'public' AND table_name = ANY($1)`,
        [REQUIRED_TABLES]
      ),
    ]);
    const present = new Set(tablesResult.rows.map((row: any) => row.table_name));
    res.json({
      ok: true,
      status: 'ok',
      database: 'connected',
      databaseConfigured,
      databaseName: dbResult.rows[0]?.name ?? null,
      databaseHostMasked: getDatabaseHostMasked(),
      sslEnabled: isSslEnabled(),
      requiredTables: Object.fromEntries(REQUIRED_TABLES.map((table) => [table, present.has(table)])),
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({ ok: false, status: 'error', database: 'disconnected', databaseConfigured, error: 'PostgreSQL is not configured or reachable.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const email = String(req.body?.email || '');
    const password = String(req.body?.password || '');
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.com$/i.test(email.trim())) {
      res.status(400).json({ error: 'Login email must end with .com.' });
      return;
    }
    const result = await authenticateUser(email, password);
    if (!result) {
      res.status(401).json({ error: 'Email or password is incorrect.' });
      return;
    }
    res.json({
      token: result.token,
      user: {
        uid: result.user.uid,
        email: result.user.email,
        name: result.user.name,
        role: result.user.role,
        approvalStatus: result.user.approvalStatus,
      },
    });
  } catch (error: any) {
    // Never leak raw database/driver errors (e.g. Drizzle "Failed query: ...")
    // to the client — log server-side and return a generic message.
    console.error('Login failed:', error);
    res.status(500).json({ error: 'Unable to sign in right now. Please try again in a moment.' });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const result = await registerPartnerAccount(req.body);
    res.status(201).json(result);
  } catch (error: any) {
    const message = String(error?.message || '');
    const isDatabaseError = message.startsWith('Failed query') || /getaddrinfo|ENOTFOUND|ECONNREFUSED|connection.*terminated/i.test(message);
    if (isDatabaseError) console.error('Registration failed (database):', error);
    res.status(isDatabaseError ? 500 : 400).json({
      error: isDatabaseError
        ? 'Unable to create partner account right now. Please try again later.'
        : (message || 'Unable to create partner account.'),
    });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({ user: req.user });
});

app.post('/api/auth/logout', requireAuth, async (req: AuthRequest, res) => {
  try {
    await revokeAuthSession(req.sessionToken!);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Unable to end session.' });
  }
});

// Public storefront preview (catalogue & wholesale thresholds)
app.get('/api/public/catalog', async (_req, res) => {
  try {
    const data = await getPublicCatalog();
    res.json(data);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load public catalog' });
  }
});

// Public registration application (for new Dealers / Retailers before approval)
app.post('/api/public/registrations', async (req, res) => {
  try {
    const created = await submitRegistration(null, req.body);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to submit registration' });
  }
});

// Authenticated workspace bootstrap backed by PostgreSQL credentials and sessions.
app.get('/api/bootstrap', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || `${uid}@bmart.partner.com`;
    const name = req.user!.name;
    const payload = await getWorkspaceBootstrap(uid, email, name);
    res.json(payload);
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to load workspace' });
  }
});

// Update logged-in partner profile / role / language
app.patch('/api/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const allowedUpdates = {
      name: req.body.name,
      mobile: req.body.mobile,
      businessName: req.body.businessName,
      businessType: req.body.businessType,
      gstin: req.body.gstin,
      hasGst: req.body.hasGst,
      businessAddress: req.body.businessAddress,
      deliveryAddress: req.body.deliveryAddress,
      city: req.body.city,
      state: req.body.state,
      pincode: req.body.pincode,
      preferredLanguage: req.body.preferredLanguage,
    };
    const updated = await updateUserProfile(
      req.user!.uid,
      Object.fromEntries(Object.entries(allowedUpdates).filter(([, value]) => value !== undefined))
    );
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update profile' });
  }
});

app.post('/api/admin/users', requireAdmin, async (req: AuthRequest, res) => {
  try { res.status(201).json(await createManagedUser(req.body || {})); }
  catch (error: any) { res.status(400).json({ error: error.message || 'Could not create user.' }); }
});
app.patch('/api/admin/users/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    if (id === req.user!.id) { res.status(400).json({ error: 'You cannot edit your own administrator account here.' }); return; }
    res.json(await updateManagedUser(id, req.body || {}));
  } catch (error: any) { res.status(400).json({ error: error.message || 'Could not update user.' }); }
});
app.post('/api/admin/users/bulk-delete', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map(Number).filter((id: number) => id !== req.user!.id) : [];
    res.json(await softDeleteManagedUsers(ids));
  } catch (error: any) { res.status(400).json({ error: error.message || 'Could not delete selected users.' }); }
});

// Authenticated partner registration submission
app.post('/api/registrations', requireAuth, async (req: AuthRequest, res) => {
  try {
    const created = await submitRegistration(req.user!.uid, req.body);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to submit application' });
  }
});

// Admin: Approve or reject dealer/retailer registration
app.patch('/api/registrations/:id/review', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { status, adminRemarks } = req.body;
    const updated = await reviewRegistration(id, status, adminRemarks || '');
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to review application' });
  }
});

// Admin: Add new Footwear or Cycle product with size/colour variants
app.post('/api/products', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const created = await createProductWithInitialVariants(req.body);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create product' });
  }
});

// Admin: Update common wholesale pricing & MOQ
app.patch('/api/products/:id/pricing', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const { wholesalePrice, mrp, minOrderQty, gstRate } = req.body;
    const updated = await updateProductWholesalePrice(
      id,
      Number(wholesalePrice),
      Number(mrp),
      Number(minOrderQty),
      Number(gstRate)
    );
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update pricing' });
  }
});

// Admin: Add new size (Footwear) or colour variant (Cycles)
app.post('/api/products/:id/variants', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const productId = Number(req.params.id);
    const created = await addVariantToProduct({
      productId,
      ...req.body,
    });
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to add variant' });
  }
});

// Admin: Warehouse Stock GRN Inward or Stock Adjustment
app.post('/api/stock/adjust', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const updated = await adjustWarehouseStock({
      variantId: Number(req.body.variantId),
      movementType: req.body.movementType,
      quantityDelta: Number(req.body.quantityDelta),
      remarks: req.body.remarks || '',
      performedBy: req.user?.name || req.user?.email || 'Company Admin',
    });
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to adjust stock' });
  }
});

// Dealer / Retailer: Place wholesale order (validates MOQ value, stock, GST & threshold shipping)
app.post('/api/orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || `${uid}@bmart.partner.com`;
    const created = await placeWholesaleOrder(uid, email, req.body);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to place order' });
  }
});

// Admin: Update order status, payment status & dispatch tracking
app.patch('/api/orders/:id/fulfilment', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const updated = await updateOrderFulfilment(orderId, req.body);
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update fulfilment' });
  }
});

// Partner / Admin: Verify delivery receipt -> updates Dealer/Retailer own received stock!
app.post('/api/orders/:id/verify-receipt', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const updated = await confirmDeliveryReceiptAndSyncStock(
      orderId,
      req.body.discrepancyNote || ''
    );
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to verify delivery receipt' });
  }
});

// Partner: Request order cancellation (before dispatch)
app.post('/api/orders/:id/cancel-request', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orderId = Number(req.params.id);
    const updated = await requestOrderCancellation(orderId, req.body.reason || 'Buyer request');
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to request cancellation' });
  }
});

// Partner: Submit damaged/defective product return claim
app.post('/api/cards/apply', requireAuth, async (req: AuthRequest, res) => {
  try {
    const card = await applyForStoreCard(req.user!.uid, req.user!.email, String(req.body?.deliveryAddress || ''));
    res.status(201).json(card);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Could not apply for a B-Mart Card.' });
  }
});

app.post('/api/cards/topups', requireAuth, async (req: AuthRequest, res) => {
  try {
    const entry = await requestCardTopUp(req.user!.uid, req.user!.email, Number(req.body?.amount), String(req.body?.paymentReference || ''));
    res.status(201).json(entry);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Could not submit card top-up.' });
  }
});

app.patch('/api/cards/topups/:id/review', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const status = req.body?.status;
    if (status !== 'posted' && status !== 'rejected') {
      res.status(400).json({ error: 'Choose approve or reject for this top-up.' });
      return;
    }
    const entry = await reviewCardTopUp(Number(req.params.id), status, String(req.body?.remarks || ''), req.user?.email || 'Store Admin');
    res.json(entry);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Could not review card top-up.' });
  }
});

app.patch('/api/cards/:id/shipment', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const card = await updateStoreCardShipment(Number(req.params.id), String(req.body?.shipmentStatus || ''), String(req.body?.trackingNumber || ''));
    res.json(card);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Could not update card delivery status.' });
  }
});

app.post('/api/cards/:id/adjustments', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const entry = await adjustStoreCardBalance(Number(req.params.id), Number(req.body?.amount), String(req.body?.remarks || ''), req.user?.email || 'Store Admin');
    res.status(201).json(entry);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Could not adjust card balance.' });
  }
});

// Partner: Submit return request (delivery confirmed; within 12 days)
app.post('/api/returns', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email || `${uid}@bmart.partner.com`;
    const created = await createDamagedReturnRequest(uid, email, req.body);
    res.status(201).json(created);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to submit return claim' });
  }
});

// Admin: Resolve return claim (Approve Replacement / Approve Refund / Reject)
app.patch('/api/returns/:id/resolve', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const updated = await resolveDamagedReturn(
      id,
      req.body.status,
      req.body.adminResolutionNote || ''
    );
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to resolve return' });
  }
});

// Admin: Update platform settings (min order value, free delivery threshold, GSTIN, UPI)
app.put('/api/settings', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const saved = await savePlatformConfiguration({
      minOrderValue: Number(req.body.minOrderValue),
      freeDeliveryThreshold: Number(req.body.freeDeliveryThreshold),
      deliveryChargeBelow: Number(req.body.deliveryChargeBelow),
      companyLegalName: req.body.companyLegalName,
      companyGstin: req.body.companyGstin,
      companyAddress: req.body.companyAddress,
      companyPhone: req.body.companyPhone,
      upiId: req.body.upiId,
    });
    res.json(saved);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to save settings' });
  }
});

// Admin: Toggle WhatsApp template or send test notification
app.patch('/api/whatsapp/templates/:id', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const updated = await toggleTemplateActive(id, Boolean(req.body.isActive));
    res.json(updated);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to update template' });
  }
});

app.post('/api/whatsapp/send-test', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const sent = await sendTestWhatsappBroadcast(req.body);
    res.status(201).json(sent);
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to send notification' });
  }
});

// Unknown API routes must return JSON 404, never fall through to the SPA.
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

app.use('/api', (error: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('Unhandled API error:', error);
  res.status(error?.status || 500).json({ error: 'The API could not complete this request.' });
});

  return app;
}

export default createApp();
