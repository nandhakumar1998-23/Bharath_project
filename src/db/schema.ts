import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

// 1. Users (Company Admin, Dealers, Retailers authenticated by PostgreSQL credentials)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  passwordHash: text('password_hash').notNull().default(''),
  name: text('name').notNull().default('Business Partner'),
  role: text('role').notNull().default('dealer'), // 'admin' | 'dealer' | 'retailer' | 'school' | 'college'
  approvalStatus: text('approval_status').notNull().default('approved'), // 'pending' | 'approved' | 'rejected'
  isActive: boolean('is_active').notNull().default(true),
  mobile: text('mobile').notNull().default(''),
  businessName: text('business_name').notNull().default(''),
  businessType: text('business_type').notNull().default('Footwear & Cycles'),
  gstin: text('gstin').notNull().default(''),
  hasGst: boolean('has_gst').notNull().default(true),
  businessAddress: text('business_address').notNull().default(''),
  deliveryAddress: text('delivery_address').notNull().default(''),
  city: text('city').notNull().default('Coimbatore'),
  state: text('state').notNull().default('Tamil Nadu'),
  pincode: text('pincode').notNull().default('641001'),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Opaque, revocable API sessions. Only a SHA-256 digest of each bearer token is stored.
export const authSessions = pgTable('auth_sessions', {
  tokenHash: text('token_hash').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 2. Dealer & Retailer Registration Applications
export const registrationRequests = pgTable('registration_requests', {
  id: serial('id').primaryKey(),
  applicationCode: text('application_code').notNull().unique(),
  userUid: text('user_uid'),
  accountType: text('account_type').notNull(), // 'dealer' | 'retailer' | 'school' | 'college'
  businessName: text('business_name').notNull(),
  ownerName: text('owner_name').notNull(),
  mobile: text('mobile').notNull(),
  alternateMobile: text('alternate_mobile').notNull().default(''),
  email: text('email').notNull(),
  businessType: text('business_type').notNull(), // 'Footwear' | 'Cycles' | 'Footwear & Cycles'
  gstin: text('gstin').notNull().default(''),
  businessAddress: text('business_address').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  pincode: text('pincode').notNull(),
  gstDocUploaded: boolean('gst_doc_uploaded').notNull().default(true),
  businessProofUploaded: boolean('business_proof_uploaded').notNull().default(true),
  ownerIdUploaded: boolean('owner_id_uploaded').notNull().default(true),
  shopPhotoUploaded: boolean('shop_photo_uploaded').notNull().default(true),
  status: text('status').notNull().default('pending'), // 'pending' | 'approved' | 'rejected'
  adminRemarks: text('admin_remarks').notNull().default(''),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Platform Configuration (Min Order Value, Free Delivery Threshold, Company GST Info)
export const platformSettings = pgTable('platform_settings', {
  id: serial('id').primaryKey(),
  minOrderValue: integer('min_order_value').notNull().default(5000),
  freeDeliveryThreshold: integer('free_delivery_threshold').notNull().default(15000),
  deliveryChargeBelow: integer('delivery_charge_below').notNull().default(350),
  companyLegalName: text('company_legal_name').notNull().default('B-Mart Wholesale Pvt. Ltd.'),
  companyGstin: text('company_gstin').notNull().default('33AABCB1234F1Z5'),
  companyAddress: text('company_address')
    .notNull()
    .default('No. 12, Industrial Estate, Peelamedu, Coimbatore - 641004, Tamil Nadu'),
  companyPhone: text('company_phone').notNull().default('+91 422 2578900'),
  companyEmail: text('company_email').notNull().default('billing@bmartwholesale.in'),
  upiId: text('upi_id').notNull().default('bmartwholesale@axis'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 4. Wholesale Product Catalogue (Footwear, Cycles, Accessories, Spare Parts)
export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  name: text('name').notNull(),
  subtitle: text('subtitle').notNull().default(''),
  category: text('category').notNull(), // 'Footwear' | 'Cycles' | 'Accessories' | 'Spare Parts' | 'Bags' | 'Bag'
  subCategory: text('sub_category').notNull().default(''),
  brand: text('brand').notNull().default('B-Mart'),
  hsnCode: text('hsn_code').notNull().default('640299'),
  gstRate: integer('gst_rate').notNull().default(12), // 5, 12, or 18%
  wholesalePrice: integer('wholesale_price').notNull(), // Common wholesale price for dealers & retailers
  mrp: integer('mrp').notNull(),
  minOrderQty: integer('min_order_qty').notNull().default(1),
  unit: text('unit').notNull().default('Pairs'), // 'Pairs' | 'Pcs'
  visualType: text('visual_type').notNull().default('shoe_sport'), // SVG illustration key
  primaryColor: text('primary_color').notNull().default('#1d4ed8'),
  tag: text('tag').notNull().default(''), // 'Best Seller' | 'New Arrival' | ''
  specsJson: text('specs_json').notNull().default('{}'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Product Variants (Size-wise for Footwear, Colour-wise for Cycles)
export const productVariants = pgTable('product_variants', {
  id: serial('id').primaryKey(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  variantSku: text('variant_sku').notNull().unique(),
  variantType: text('variant_type').notNull(), // 'Size' | 'Colour'
  sizeLabel: text('size_label').notNull().default(''), // e.g. '6', '7', '8', '9', '10', '26T', '27.5T'
  colorName: text('color_name').notNull().default('Blue'),
  colorHex: text('color_hex').notNull().default('#1d4ed8'),
  wholesalePriceOverride: integer('wholesale_price_override'), // Optional variant price override
  openingStock: integer('opening_stock').notNull().default(50),
  stockIn: integer('stock_in').notNull().default(0),
  stockOut: integer('stock_out').notNull().default(0),
  reservedStock: integer('reserved_stock').notNull().default(0),
  currentStock: integer('current_stock').notNull().default(50),
  minStockAlert: integer('min_stock_alert').notNull().default(15),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 6. Wholesale Orders & Fulfilment Tracking
export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  buyerRole: text('buyer_role').notNull(), // 'dealer' | 'retailer' | 'school' | 'college'
  buyerBusinessName: text('buyer_business_name').notNull(),
  buyerGstin: text('buyer_gstin').notNull().default(''),
  billingType: text('billing_type').notNull().default('GST'), // 'GST' | 'NON_GST'
  deliveryAddress: text('delivery_address').notNull(),
  contactPhone: text('contact_phone').notNull(),
  totalItems: integer('total_items').notNull(),
  totalQuantity: integer('total_quantity').notNull(),
  subTotal: integer('sub_total').notNull(),
  cgstAmount: numeric('cgst_amount', { precision: 10, scale: 2 }).notNull().default('0'),
  sgstAmount: numeric('sgst_amount', { precision: 10, scale: 2 }).notNull().default('0'),
  deliveryCharge: integer('delivery_charge').notNull().default(0),
  grandTotal: integer('grand_total').notNull(),
  cardAmount: integer('card_amount').notNull().default(0),
  paymentMethod: text('payment_method').notNull(), // 'UPI' | 'COD' | 'BANK_TRANSFER'
  paymentStatus: text('payment_status').notNull().default('pending'), // 'paid' | 'pending' | 'failed' | 'refunded'
  paymentReference: text('payment_reference').notNull().default(''),
  orderStatus: text('order_status').notNull().default('Confirmed'),
  // 'Confirmed' | 'Picking' | 'Packed' | 'Dispatched' | 'Out for Delivery' | 'Delivered' | 'Cancellation Requested' | 'Cancelled'
  trackingNumber: text('tracking_number').notNull().default(''),
  dispatchVehicle: text('dispatch_vehicle').notNull().default(''),
  deliveryPerson: text('delivery_person').notNull().default(''),
  deliveryPersonPhone: text('delivery_person_phone').notNull().default(''),
  dispatchDate: text('dispatch_date').notNull().default(''),
  expectedDeliveryDate: text('expected_delivery_date').notNull().default(''),
  deliveredAt: timestamp('delivered_at'),
  recipientVerified: boolean('recipient_verified').notNull().default(false),
  discrepancyNote: text('discrepancy_note').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Order Line Items
export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  variantId: integer('variant_id')
    .references(() => productVariants.id)
    .notNull(),
  productName: text('product_name').notNull(),
  sku: text('sku').notNull(),
  hsnCode: text('hsn_code').notNull(),
  variantLabel: text('variant_label').notNull(), // e.g. 'Size 8 · Royal Blue' or 'Cobalt Blue'
  quantity: integer('quantity').notNull(),
  unitPrice: integer('unit_price').notNull(),
  gstRate: integer('gst_rate').notNull().default(12),
  lineTotal: integer('line_total').notNull(),
});

// 8. Warehouse Stock Movement Ledger
export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  movementType: text('movement_type').notNull(), // 'GRN_IN' | 'ORDER_DISPATCH' | 'ADJUSTMENT' | 'RETURN_REPLACEMENT'
  referenceNo: text('reference_no').notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  variantId: integer('variant_id')
    .references(() => productVariants.id)
    .notNull(),
  productName: text('product_name').notNull(),
  variantLabel: text('variant_label').notNull(),
  quantityDelta: integer('quantity_delta').notNull(),
  remarks: text('remarks').notNull().default(''),
  performedBy: text('performed_by').notNull().default('Admin'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 9. Dealer / Retailer Own Received Stock (Updated ONLY after delivery / receipt confirmation)
export const partnerInventory = pgTable('partner_inventory', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  productId: integer('product_id')
    .references(() => products.id)
    .notNull(),
  variantId: integer('variant_id')
    .references(() => productVariants.id)
    .notNull(),
  productName: text('product_name').notNull(),
  category: text('category').notNull(),
  sku: text('sku').notNull(),
  variantLabel: text('variant_label').notNull(),
  receivedQty: integer('received_qty').notNull().default(0),
  lastOrderNumber: text('last_order_number').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 10. Damaged Goods & Return Requests
export const returnRequests = pgTable('return_requests', {
  id: serial('id').primaryKey(),
  returnNumber: text('return_number').notNull().unique(),
  orderId: integer('order_id')
    .references(() => orders.id)
    .notNull(),
  orderNumber: text('order_number').notNull(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerRole: text('customer_role').notNull(),
  productName: text('product_name').notNull(),
  variantLabel: text('variant_label').notNull(),
  quantity: integer('quantity').notNull(),
  claimAmount: integer('claim_amount').notNull(),
  issueType: text('issue_type').notNull(), // 'Damaged Product' | 'Manufacturing Defect' | 'Short Supply' | 'Wrong Variant'
  reason: text('reason').notNull(),
  evidenceSummary: text('evidence_summary').notNull().default('Unboxing photo & batch label attached'),
  status: text('status').notNull().default('Pending Review'),
  // 'Pending Review' | 'Approved - Replacement' | 'Approved - Refund' | 'More Info Requested' | 'Rejected'
  adminResolutionNote: text('admin_resolution_note').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// B-Mart closed-loop prepaid store cards. No bank PAN/CVV data is stored.
export const storeCards = pgTable('store_cards', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull().unique(),
  cardNumber: text('card_number').notNull().unique(),
  balance: integer('balance').notNull().default(0),
  applicationStatus: text('application_status').notNull().default('processing'),
  shipmentStatus: text('shipment_status').notNull().default('Card Processing'),
  deliveryAddress: text('delivery_address').notNull(),
  trackingNumber: text('tracking_number').notNull().default(''),
  appliedAt: timestamp('applied_at').defaultNow().notNull(),
  expectedDeliveryAt: timestamp('expected_delivery_at').notNull(),
  deliveredAt: timestamp('delivered_at'),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Auditable top-up, order debit, refund and admin adjustment ledger.
export const walletTransactions = pgTable('wallet_transactions', {
  id: serial('id').primaryKey(),
  cardId: integer('card_id').references(() => storeCards.id, { onDelete: 'cascade' }).notNull(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  type: text('type').notNull(), // 'topup' | 'order_debit' | 'return_credit' | 'admin_adjustment'
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'posted' | 'rejected'
  referenceCode: text('reference_code').notNull().default(''),
  paymentReference: text('payment_reference').notNull().default(''),
  remarks: text('remarks').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  processedAt: timestamp('processed_at'),
  processedBy: text('processed_by').notNull().default(''),
});

// 11. WhatsApp Notification Templates & Outbound Log
export const whatsappTemplates = pgTable('whatsapp_templates', {
  id: serial('id').primaryKey(),
  templateCode: text('template_code').notNull().unique(),
  templateName: text('template_name').notNull(),
  triggerEvent: text('trigger_event').notNull(),
  messageType: text('message_type').notNull().default('Text + Link'),
  bodyPreview: text('body_preview').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const notificationLogs = pgTable('notification_logs', {
  id: serial('id').primaryKey(),
  recipientName: text('recipient_name').notNull(),
  recipientPhone: text('recipient_phone').notNull(),
  triggerEvent: text('trigger_event').notNull(),
  referenceCode: text('reference_code').notNull(),
  messageBody: text('message_body').notNull(),
  channel: text('channel').notNull().default('WhatsApp Business'),
  deliveryStatus: text('delivery_status').notNull().default('Sent'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// Relations
export const productsRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
}));
