import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { randomBytes } from 'node:crypto';
import { db } from './index.ts';
import {
  notificationLogs,
  orderItems,
  orders,
  partnerInventory,
  platformSettings,
  products,
  productVariants,
  registrationRequests,
  returnRequests,
  storeCards,
  stockMovements,
  users,
  whatsappTemplates,
  walletTransactions,
} from './schema.ts';
import { getOrCreateUser } from './users.ts';
import { isSuperuserEmail } from '../lib/superuser.ts';

export async function getPublicCatalog() {
  try {
    const [allProducts, allVariants, settingsList] = await Promise.all([
      db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.id)),
      db.select().from(productVariants).orderBy(asc(productVariants.id)),
      db.select().from(platformSettings).limit(1),
    ]);

    const settings = settingsList[0] || {
      id: 1,
      minOrderValue: 5000,
      freeDeliveryThreshold: 15000,
      deliveryChargeBelow: 350,
      companyLegalName: 'B-Mart Wholesale Pvt. Ltd.',
      companyGstin: '33AABCB1234F1Z5',
      companyAddress: 'No. 12, Industrial Estate, Peelamedu, Coimbatore - 641004, Tamil Nadu',
      companyPhone: '+91 422 2578900',
      companyEmail: 'billing@bmartwholesale.in',
      upiId: 'bmartwholesale@axis',
    };

    const storefrontProducts = [
      allProducts.find((p) => /footwear|shoe/i.test(p.category)),
      allProducts.find((p) => /cycle/i.test(p.category)),
      allProducts.find((p) => /bag/i.test(p.category)),
    ].filter((product): product is (typeof allProducts)[number] => Boolean(product));

    const enrichedProducts = storefrontProducts.map((p) => ({
      ...p,
      variants: allVariants.filter((v) => v.productId === p.id),
    }));

    return { products: enrichedProducts, settings };
  } catch (error) {
    console.error('Failed to fetch public catalog:', error);
    throw new Error('Unable to load wholesale catalogue right now.', { cause: error });
  }
}

export async function getWorkspaceBootstrap(uid: string, email: string, displayName?: string) {
  try {
    const currentUser = await getOrCreateUser(uid, email, displayName);
    const isSuperuser = currentUser.role === 'admin' && isSuperuserEmail(currentUser.email);

    const [
      catalogData,
      allOrders,
      allOrderItems,
      allUsers,
      registrations,
      returnsList,
      movements,
      myPartnerStock,
      templates,
      logs,
      cards,
      walletLedger,
    ] = await Promise.all([
      getPublicCatalog(),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems).orderBy(asc(orderItems.id)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(registrationRequests).orderBy(desc(registrationRequests.createdAt)),
      db.select().from(returnRequests).orderBy(desc(returnRequests.createdAt)),
      db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt)),
      db
        .select()
        .from(partnerInventory)
        .where(eq(partnerInventory.userId, currentUser.id))
        .orderBy(desc(partnerInventory.updatedAt)),
      db.select().from(whatsappTemplates).orderBy(asc(whatsappTemplates.id)),
      db.select().from(notificationLogs).orderBy(desc(notificationLogs.createdAt)),
      db.select().from(storeCards).orderBy(desc(storeCards.appliedAt)),
      db.select().from(walletTransactions).orderBy(desc(walletTransactions.createdAt)),
    ]);

    const visibleOrders = isSuperuser ? allOrders : allOrders.filter((order) => order.userId === currentUser.id);
    const visibleRegistrations = isSuperuser
      ? registrations
      : registrations.filter((application) => application.userUid === uid || application.email.toLowerCase() === email.toLowerCase());
    const visibleReturns = isSuperuser ? returnsList : returnsList.filter((request) => request.userId === currentUser.id);
    const visiblePartners = isSuperuser ? allUsers : [currentUser];
    const visibleMovements = isSuperuser ? movements : [];
    const visibleTemplates = isSuperuser ? templates : [];
    const visibleLogs = isSuperuser ? logs : [];
    const visibleCards = isSuperuser ? cards : cards.filter((card) => card.userId === currentUser.id);
    const visibleWalletLedger = isSuperuser
      ? walletLedger
      : walletLedger.filter((entry) => entry.userId === currentUser.id);
    const allPartnerStock = isSuperuser
      ? await db.select().from(partnerInventory).orderBy(desc(partnerInventory.updatedAt))
      : myPartnerStock;

    let workspaceProducts = catalogData.products;
    if (isSuperuser) {
      const [allProducts, allVariants] = await Promise.all([
        db.select().from(products).orderBy(asc(products.id)),
        db.select().from(productVariants).orderBy(asc(productVariants.id)),
      ]);
      workspaceProducts = allProducts.map((product) => ({
        ...product,
        variants: allVariants.filter((variant) => variant.productId === product.id),
      }));
    }

    const hydratedOrders = visibleOrders.map((o) => ({
      ...o,
      items: allOrderItems.filter((item) => item.orderId === o.id),
    }));

    return {
      currentUser,
      settings: catalogData.settings,
      products: workspaceProducts,
      orders: hydratedOrders,
      partners: visiblePartners,
      registrations: visibleRegistrations,
      returns: visibleReturns,
      stockMovements: visibleMovements,
      myPartnerStock,
      allPartnerStock,
      whatsappTemplates: visibleTemplates,
      notificationLogs: visibleLogs,
      storeCard: cards.find((card) => card.userId === currentUser.id) || null,
      storeCards: visibleCards,
      walletTransactions: visibleWalletLedger,
    };
  } catch (error) {
    console.error('Failed to bootstrap workspace data:', error);
    throw new Error('Failed to synchronize B-Mart workspace data.', { cause: error });
  }
}

export async function submitRegistration(
  userUid: string | null,
  input: {
    accountType: string;
    businessName: string;
    ownerName: string;
    mobile: string;
    alternateMobile: string;
    email: string;
    businessType: string;
    gstin: string;
    businessAddress: string;
    deliveryAddress: string;
    city: string;
    state: string;
    pincode: string;
    gstDocUploaded: boolean;
    businessProofUploaded: boolean;
    ownerIdUploaded: boolean;
    shopPhotoUploaded: boolean;
  }
) {
  try {
    if (!/^[^\s@]+@[^\s@]+\.com$/i.test(String(input.email || '').trim())) {
      throw new Error('Enter a valid business email address ending in .com.');
    }
    const appCode = `REG-2026-${Math.floor(100 + Math.random() * 900)}`;
    const inserted = await db
      .insert(registrationRequests)
      .values({
        applicationCode: appCode,
        userUid: userUid || null,
        accountType: input.accountType,
        businessName: input.businessName,
        ownerName: input.ownerName,
        mobile: input.mobile,
        alternateMobile: input.alternateMobile || '',
        email: input.email,
        businessType: input.businessType,
        gstin: input.gstin || '',
        businessAddress: input.businessAddress,
        deliveryAddress: input.deliveryAddress || input.businessAddress,
        city: input.city,
        state: input.state,
        pincode: input.pincode,
        gstDocUploaded: input.gstDocUploaded,
        businessProofUploaded: input.businessProofUploaded,
        ownerIdUploaded: input.ownerIdUploaded,
        shopPhotoUploaded: input.shopPhotoUploaded,
        status: 'pending',
      })
      .returning();

    await db.insert(notificationLogs).values({
      recipientName: input.businessName,
      recipientPhone: input.mobile,
      triggerEvent: 'Registration Submitted',
      referenceCode: appCode,
      messageBody: `Hello ${input.ownerName}, your ${input.accountType} application (${appCode}) for ${input.businessName} is received and queued for B-Mart verification.`,
      deliveryStatus: 'Sent',
    });

    return inserted[0];
  } catch (error) {
    console.error('Failed to submit registration:', error);
    throw new Error('Could not submit registration application.', { cause: error });
  }
}

export async function reviewRegistration(
  id: number,
  status: 'approved' | 'rejected',
  adminRemarks: string
) {
  try {
    const updated = await db
      .update(registrationRequests)
      .set({
        status,
        adminRemarks,
        reviewedAt: new Date(),
      })
      .where(eq(registrationRequests.id, id))
      .returning();

    const app = updated[0];
    if (!app) {
      throw new Error('Registration application not found.');
    }

    if (app.userUid) {
      await db
        .update(users)
        .set({
          role: app.accountType,
          approvalStatus: status,
          businessName: app.businessName,
          name: app.ownerName,
          mobile: app.mobile,
          businessType: app.businessType,
          gstin: app.gstin,
          hasGst: Boolean(app.gstin),
          businessAddress: app.businessAddress,
          deliveryAddress: app.deliveryAddress,
          city: app.city,
          state: app.state,
          pincode: app.pincode,
        })
        .where(eq(users.uid, app.userUid));
    } else {
      await db
        .update(users)
        .set({
          role: app.accountType,
          approvalStatus: status,
          businessName: app.businessName,
          name: app.ownerName,
          mobile: app.mobile,
          businessType: app.businessType,
          gstin: app.gstin,
          hasGst: Boolean(app.gstin),
          businessAddress: app.businessAddress,
          deliveryAddress: app.deliveryAddress,
          city: app.city,
          state: app.state,
          pincode: app.pincode,
        })
        .where(eq(users.email, app.email));
    }

    await db.insert(notificationLogs).values({
      recipientName: app.businessName,
      recipientPhone: app.mobile,
      triggerEvent: status === 'approved' ? 'Registration Approval' : 'Registration Rejected',
      referenceCode: app.applicationCode,
      messageBody:
        status === 'approved'
          ? `Namaste ${app.ownerName}, your B-Mart ${app.accountType.toUpperCase()} account (${app.businessName}) is APPROVED. You can now place wholesale orders.`
          : `Hello ${app.ownerName}, your B-Mart registration ${app.applicationCode} could not be approved. Reason: ${adminRemarks || 'Verification incomplete'}.`,
      deliveryStatus: 'Sent',
    });

    return app;
  } catch (error) {
    console.error('Failed to review registration:', error);
    throw new Error('Could not update registration status.', { cause: error });
  }
}

export async function createProductWithInitialVariants(input: {
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  subCategory: string;
  hsnCode: string;
  gstRate: number;
  wholesalePrice: number;
  mrp: number;
  minOrderQty: number;
  unit: string;
  visualType: string;
  primaryColor: string;
  tag: string;
  variants: Array<{
    sizeLabel: string;
    colorName: string;
    colorHex: string;
    openingStock: number;
    minStockAlert: number;
  }>;
}) {
  try {
    const insertedProducts = await db
      .insert(products)
      .values({
        sku: input.sku,
        name: input.name,
        subtitle: input.subtitle,
        category: input.category,
        subCategory: input.subCategory,
        brand: input.category === 'Cycles' ? 'B-Mart Cycles' : 'B-Mart Footwear',
        hsnCode: input.hsnCode,
        gstRate: input.gstRate,
        wholesalePrice: input.wholesalePrice,
        mrp: input.mrp,
        minOrderQty: input.minOrderQty,
        unit: input.unit,
        visualType: input.visualType,
        primaryColor: input.primaryColor,
        tag: input.tag || 'New Arrival',
      })
      .returning();

    const product = insertedProducts[0];
    const variantType = input.category === 'Footwear' ? 'Size' : 'Colour';

    for (let i = 0; i < input.variants.length; i++) {
      const v = input.variants[i];
      const suffix = (v.sizeLabel || v.colorName).replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
      await db.insert(productVariants).values({
        productId: product.id,
        variantSku: `${product.sku}-${suffix}-${i + 1}`,
        variantType,
        sizeLabel: v.sizeLabel,
        colorName: v.colorName,
        colorHex: v.colorHex || input.primaryColor,
        openingStock: v.openingStock,
        stockIn: 0,
        stockOut: 0,
        reservedStock: 0,
        currentStock: v.openingStock,
        minStockAlert: v.minStockAlert || 15,
      });
    }

    return product;
  } catch (error) {
    console.error('Failed to create product:', error);
    throw new Error('Unable to create wholesale product. Ensure SKU is unique.', { cause: error });
  }
}

export async function updateProductWholesalePrice(
  productId: number,
  wholesalePrice: number,
  mrp: number,
  minOrderQty: number,
  gstRate: number
) {
  try {
    const updated = await db
      .update(products)
      .set({
        wholesalePrice,
        mrp,
        minOrderQty,
        gstRate,
      })
      .where(eq(products.id, productId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update product price:', error);
    throw new Error('Unable to update wholesale pricing.', { cause: error });
  }
}

export async function addVariantToProduct(input: {
  productId: number;
  sizeLabel: string;
  colorName: string;
  colorHex: string;
  openingStock: number;
  minStockAlert: number;
}) {
  try {
    const prodList = await db.select().from(products).where(eq(products.id, input.productId));
    const prod = prodList[0];
    if (!prod) {
      throw new Error('Product not found.');
    }

    const suffix = `${input.sizeLabel}-${input.colorName}`
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 8);
    const variantSku = `${prod.sku}-${suffix}-${Math.floor(10 + Math.random() * 90)}`;

    const inserted = await db
      .insert(productVariants)
      .values({
        productId: prod.id,
        variantSku,
        variantType: prod.category === 'Footwear' ? 'Size' : 'Colour',
        sizeLabel: input.sizeLabel,
        colorName: input.colorName,
        colorHex: input.colorHex,
        openingStock: input.openingStock,
        stockIn: 0,
        stockOut: 0,
        reservedStock: 0,
        currentStock: input.openingStock,
        minStockAlert: input.minStockAlert,
      })
      .returning();

    await db.insert(stockMovements).values({
      movementType: 'GRN_IN',
      referenceNo: `GRN-${Math.floor(1000 + Math.random() * 9000)}`,
      productId: prod.id,
      variantId: inserted[0].id,
      productName: prod.name,
      variantLabel: `${input.sizeLabel} · ${input.colorName}`,
      quantityDelta: input.openingStock,
      remarks: 'Initial opening stock for newly configured size/variant',
      performedBy: 'Company Admin',
    });

    return inserted[0];
  } catch (error) {
    console.error('Failed to add product variant:', error);
    throw new Error('Could not add size/colour variant.', { cause: error });
  }
}

export async function adjustWarehouseStock(input: {
  variantId: number;
  movementType: 'GRN_IN' | 'ADJUSTMENT';
  quantityDelta: number;
  remarks: string;
  performedBy: string;
}) {
  try {
    const variantList = await db
      .select()
      .from(productVariants)
      .where(eq(productVariants.id, input.variantId));
    const variant = variantList[0];
    if (!variant) {
      throw new Error('Variant not found.');
    }

    const prodList = await db.select().from(products).where(eq(products.id, variant.productId));
    const prod = prodList[0];

    const nextCurrent = Math.max(0, variant.currentStock + input.quantityDelta);
    const nextStockIn =
      input.quantityDelta > 0 ? variant.stockIn + input.quantityDelta : variant.stockIn;
    const nextStockOut =
      input.quantityDelta < 0 ? variant.stockOut + Math.abs(input.quantityDelta) : variant.stockOut;

    const updated = await db
      .update(productVariants)
      .set({
        currentStock: nextCurrent,
        stockIn: nextStockIn,
        stockOut: nextStockOut,
        updatedAt: new Date(),
      })
      .where(eq(productVariants.id, variant.id))
      .returning();

    const refPrefix = input.movementType === 'GRN_IN' ? 'GRN' : 'ADJ';
    await db.insert(stockMovements).values({
      movementType: input.movementType,
      referenceNo: `${refPrefix}-2026-${Math.floor(100 + Math.random() * 900)}`,
      productId: variant.productId,
      variantId: variant.id,
      productName: prod ? prod.name : 'Product',
      variantLabel: variant.sizeLabel
        ? `${variant.sizeLabel} · ${variant.colorName}`
        : variant.colorName,
      quantityDelta: input.quantityDelta,
      remarks: input.remarks || 'Warehouse stock update',
      performedBy: input.performedBy || 'Company Admin',
    });

    return updated[0];
  } catch (error) {
    console.error('Failed to adjust warehouse stock:', error);
    throw new Error('Unable to update warehouse stock.', { cause: error });
  }
}

export async function placeWholesaleOrder(
  uid: string,
  email: string,
  input: {
    buyerRole: 'dealer' | 'retailer' | 'school' | 'college';
    buyerBusinessName: string;
    buyerGstin: string;
    billingType: 'GST' | 'NON_GST';
    deliveryAddress: string;
    contactPhone: string;
    paymentMethod: 'UPI' | 'COD' | 'BANK_TRANSFER' | 'BMART_CARD';
    paymentReference: string;
    notes: string;
    items: Array<{
      productId: number;
      variantId: number;
      quantity: number;
    }>;
  }
) {
  try {
    const user = await getOrCreateUser(uid, email);
    if (user.approvalStatus !== 'approved' || !['dealer', 'retailer', 'school', 'college'].includes(user.role)) {
      throw new Error('Your partner account must be approved before placing orders.');
    }
    const settingsList = await db.select().from(platformSettings).limit(1);
    const settings = settingsList[0] || {
      minOrderValue: 5000,
      freeDeliveryThreshold: 15000,
      deliveryChargeBelow: 350,
    };

    if (!input.items || input.items.length === 0) {
      throw new Error('Cart is empty.');
    }

    const allProducts = await db.select().from(products);
    const allVariants = await db.select().from(productVariants);

    let subTotal = 0;
    let totalQuantity = 0;
    let totalGst = 0;

    const preparedLines: Array<{
      productId: number;
      variantId: number;
      productName: string;
      sku: string;
      hsnCode: string;
      variantLabel: string;
      quantity: number;
      unitPrice: number;
      gstRate: number;
      lineTotal: number;
      currentStock: number;
      stockOut: number;
    }> = [];

    for (const reqItem of input.items) {
      const prod = allProducts.find((p) => p.id === reqItem.productId);
      const variant = allVariants.find((v) => v.id === reqItem.variantId);
      if (!prod || !variant) {
        throw new Error('Selected product or size/variant no longer exists.');
      }
      if (reqItem.quantity <= 0) {
        continue;
      }
      if (reqItem.quantity > variant.currentStock) {
        throw new Error(
          `Insufficient warehouse stock for ${prod.name} (${variant.sizeLabel} ${variant.colorName}). Available: ${variant.currentStock}.`
        );
      }

      const unitPrice = variant.wholesalePriceOverride ?? prod.wholesalePrice;
      const lineTotal = unitPrice * reqItem.quantity;
      const effectiveGstRate = input.billingType === 'GST' ? prod.gstRate : 0;
      const lineGst = (lineTotal * effectiveGstRate) / 100;

      subTotal += lineTotal;
      totalQuantity += reqItem.quantity;
      totalGst += lineGst;

      preparedLines.push({
        productId: prod.id,
        variantId: variant.id,
        productName: prod.name,
        sku: prod.sku,
        hsnCode: prod.hsnCode,
        variantLabel: variant.sizeLabel
          ? `Size ${variant.sizeLabel} · ${variant.colorName}`
          : variant.colorName,
        quantity: reqItem.quantity,
        unitPrice,
        gstRate: effectiveGstRate,
        lineTotal,
        currentStock: variant.currentStock,
        stockOut: variant.stockOut,
      });
    }

    if (subTotal < settings.minOrderValue) {
      throw new Error(
        `Minimum wholesale order value is Rs.${settings.minOrderValue.toLocaleString('en-IN')}. Current subtotal: Rs.${subTotal.toLocaleString('en-IN')}.`
      );
    }

    const deliveryCharge =
      subTotal >= settings.freeDeliveryThreshold ? 0 : settings.deliveryChargeBelow;
    const halfGst = Number((totalGst / 2).toFixed(2));
    const grandTotal = Math.round(subTotal + halfGst * 2 + deliveryCharge);

    const suffix = Math.floor(1300 + Math.random() * 8600);
    const orderNumber = `ORD-2026-${suffix}`;
    const invoiceNumber = `INV-2026-${suffix}`;
    const paymentStatus = input.paymentMethod === 'COD' ? 'pending' : 'paid';

    const etaDate = new Date();
    etaDate.setDate(etaDate.getDate() + 3);
    const etaStr = etaDate.toISOString().split('T')[0];

    const createdOrder = await db.transaction(async (tx) => {
      let card = null;
      if (input.paymentMethod === 'BMART_CARD') {
        const [debitedCard] = await tx.update(storeCards)
          .set({ balance: sql`${storeCards.balance} - ${grandTotal}`, updatedAt: new Date() })
          .where(and(
            eq(storeCards.userId, user.id),
            eq(storeCards.applicationStatus, 'active'),
            gte(storeCards.balance, grandTotal),
          ))
          .returning();
        if (!debitedCard) throw new Error('B-Mart Card balance is too low or the card is not active.');
        card = debitedCard;
      }

      const [created] = await tx.insert(orders).values({
        orderNumber,
        invoiceNumber,
        userId: user.id,
        buyerRole: user.role as 'dealer' | 'retailer' | 'school' | 'college',
        buyerBusinessName: input.buyerBusinessName || user.businessName || 'Approved Partner',
        buyerGstin: input.billingType === 'GST' ? input.buyerGstin || user.gstin : '',
        billingType: input.billingType,
        deliveryAddress: input.deliveryAddress || user.deliveryAddress,
        contactPhone: input.contactPhone || user.mobile,
        totalItems: preparedLines.length,
        totalQuantity,
        subTotal,
        cgstAmount: halfGst.toFixed(2),
        sgstAmount: halfGst.toFixed(2),
        deliveryCharge,
        grandTotal,
        cardAmount: input.paymentMethod === 'BMART_CARD' ? grandTotal : 0,
        paymentMethod: input.paymentMethod,
        paymentStatus,
        paymentReference:
          input.paymentReference ||
          (input.paymentMethod === 'COD' ? '' : input.paymentMethod === 'BMART_CARD'
            ? `CARD-${card!.cardNumber}`
            : `TXN-${Math.floor(100000 + Math.random() * 900000)}`),
        orderStatus: 'Confirmed',
        expectedDeliveryDate: etaStr,
        notes: input.notes || '',
      }).returning();

    for (const line of preparedLines) {
      await tx.insert(orderItems).values({
        orderId: created.id,
        productId: line.productId,
        variantId: line.variantId,
        productName: line.productName,
        sku: line.sku,
        hsnCode: line.hsnCode,
        variantLabel: line.variantLabel,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        gstRate: line.gstRate,
        lineTotal: line.lineTotal,
      });

      // Reserve & deduct available warehouse stock upon automatic order confirmation
      await tx
        .update(productVariants)
        .set({
          currentStock: Math.max(0, line.currentStock - line.quantity),
          stockOut: line.stockOut + line.quantity,
          updatedAt: new Date(),
        })
        .where(eq(productVariants.id, line.variantId));

      await tx.insert(stockMovements).values({
        movementType: 'ORDER_DISPATCH',
        referenceNo: orderNumber,
        productId: line.productId,
        variantId: line.variantId,
        productName: line.productName,
        variantLabel: line.variantLabel,
        quantityDelta: -line.quantity,
        remarks: `Stock allocated for confirmed ${input.buyerRole} order (${created.buyerBusinessName})`,
        performedBy: 'Order Engine',
      });
    }

    if (card) {
      await tx.insert(walletTransactions).values({
        cardId: card.id,
        userId: user.id,
        type: 'order_debit',
        amount: grandTotal,
        status: 'posted',
        referenceCode: orderNumber,
        remarks: `Card payment for invoice ${invoiceNumber}`,
        processedAt: new Date(),
        processedBy: 'B-Mart Order Engine',
      });
    }

    await tx.insert(notificationLogs).values({
      recipientName: created.buyerBusinessName,
      recipientPhone: created.contactPhone,
      triggerEvent: 'Order Confirmation',
      referenceCode: orderNumber,
      messageBody: `Your B-Mart wholesale order ${orderNumber} (${totalQuantity} units, Rs.${grandTotal.toLocaleString('en-IN')}) is CONFIRMED. Invoice: ${invoiceNumber}.`,
      deliveryStatus: 'Sent',
    });

    return created;
    });
    return createdOrder;
  } catch (error: any) {
    console.error('Order placement failed:', error);
    throw new Error(error?.message || 'Unable to confirm wholesale order.', { cause: error });
  }
}

export async function applyForStoreCard(uid: string, email: string, deliveryAddress: string) {
  const user = await getOrCreateUser(uid, email);
  if (user.approvalStatus !== 'approved' || !['dealer', 'retailer', 'school', 'college'].includes(user.role)) {
    throw new Error('Your partner account must be approved before applying for a B-Mart Card.');
  }
  const [existing] = await db.select().from(storeCards).where(eq(storeCards.userId, user.id)).limit(1);
  if (existing) return existing;
  const address = deliveryAddress.trim() || user.deliveryAddress.trim();
  if (!address) throw new Error('Add a delivery address before applying for a card.');
  const expectedDeliveryAt = new Date();
  expectedDeliveryAt.setDate(expectedDeliveryAt.getDate() + 5);
  const [card] = await db.insert(storeCards).values({
    userId: user.id,
    cardNumber: `BM${randomBytes(5).toString('hex').toUpperCase()}`,
    applicationStatus: 'active',
    shipmentStatus: 'Card Processing',
    deliveryAddress: address,
    expectedDeliveryAt,
  }).returning();
  await db.insert(notificationLogs).values({
    recipientName: user.businessName || user.name,
    recipientPhone: user.mobile,
    triggerEvent: 'B-Mart Card Applied',
    referenceCode: card.cardNumber,
    messageBody: `B-Mart Card application received. Estimated delivery within 5 days to: ${address}`,
    deliveryStatus: 'Queued',
  });
  return card;
}

export async function requestCardTopUp(uid: string, email: string, amount: number, paymentReference: string) {
  const user = await getOrCreateUser(uid, email);
  const value = Number(amount);
  if (!Number.isInteger(value) || value < 5000) throw new Error('Card top-up must be at least ₹5,000.');
  if (!paymentReference.trim()) throw new Error('Enter the UPI/bank payment reference for verification.');
  const [card] = await db.select().from(storeCards).where(eq(storeCards.userId, user.id)).limit(1);
  if (!card || card.applicationStatus !== 'active') throw new Error('Apply for an active B-Mart Card before adding balance.');
  const [transaction] = await db.insert(walletTransactions).values({
    cardId: card.id,
    userId: user.id,
    type: 'topup',
    amount: value,
    status: 'pending',
    referenceCode: `TOP-${Date.now()}`,
    paymentReference: paymentReference.trim(),
    remarks: 'Waiting for store admin payment verification.',
  }).returning();
  return transaction;
}

export async function reviewCardTopUp(transactionId: number, status: 'posted' | 'rejected', remarks: string, processedBy: string) {
  return db.transaction(async (tx) => {
    const [entry] = await tx.select().from(walletTransactions).where(eq(walletTransactions.id, transactionId)).limit(1);
    if (!entry || entry.type !== 'topup') throw new Error('Card top-up request not found.');
    if (entry.status !== 'pending') throw new Error('This top-up has already been reviewed.');
    if (status === 'posted') {
      const [card] = await tx.update(storeCards)
        .set({ balance: sql`${storeCards.balance} + ${entry.amount}`, updatedAt: new Date() })
        .where(eq(storeCards.id, entry.cardId)).returning();
      if (!card) throw new Error('Linked B-Mart Card not found.');
    }
    const [updated] = await tx.update(walletTransactions).set({
      status,
      remarks: remarks || (status === 'posted' ? 'Payment verified and balance added.' : 'Payment not verified.'),
      processedAt: new Date(),
      processedBy,
    }).where(eq(walletTransactions.id, entry.id)).returning();
    return updated;
  });
}

export async function updateStoreCardShipment(cardId: number, shipmentStatus: string, trackingNumber: string) {
  const valid = ['Card Processing', 'Card Printed', 'Dispatched', 'Out for Delivery', 'Card Delivered'];
  if (!valid.includes(shipmentStatus)) throw new Error('Choose a valid card shipment status.');
  const [card] = await db.update(storeCards).set({
    shipmentStatus,
    trackingNumber: trackingNumber.trim(),
    deliveredAt: shipmentStatus === 'Card Delivered' ? new Date() : undefined,
    updatedAt: new Date(),
  }).where(eq(storeCards.id, cardId)).returning();
  if (!card) throw new Error('B-Mart Card application not found.');
  return card;
}

export async function adjustStoreCardBalance(cardId: number, amount: number, remarks: string, processedBy: string) {
  if (!Number.isInteger(amount) || amount === 0) throw new Error('Enter a non-zero whole-rupee adjustment.');
  if (!remarks.trim()) throw new Error('A reason is required for every balance adjustment.');
  return db.transaction(async (tx) => {
    const [card] = await tx.select().from(storeCards).where(eq(storeCards.id, cardId)).limit(1);
    if (!card) throw new Error('B-Mart Card not found.');
    if (card.balance + amount < 0) throw new Error('Adjustment cannot make the card balance negative.');
    await tx.update(storeCards).set({ balance: sql`${storeCards.balance} + ${amount}`, updatedAt: new Date() }).where(eq(storeCards.id, cardId));
    const [entry] = await tx.insert(walletTransactions).values({
      cardId: card.id,
      userId: card.userId,
      type: 'admin_adjustment',
      amount: Math.abs(amount),
      status: 'posted',
      referenceCode: `ADJ-${Date.now()}`,
      remarks: `${amount > 0 ? 'Credit' : 'Debit'}: ${remarks.trim()}`,
      processedAt: new Date(),
      processedBy,
    }).returning();
    return entry;
  });
}

export async function updateOrderFulfilment(
  orderId: number,
  updates: {
    orderStatus: string;
    paymentStatus: string;
    trackingNumber: string;
    dispatchVehicle: string;
    deliveryPerson: string;
    deliveryPersonPhone: string;
    dispatchDate: string;
    expectedDeliveryDate: string;
  }
) {
  try {
    const updatedList = await db
      .update(orders)
      .set({
        orderStatus: updates.orderStatus,
        deliveredAt: updates.orderStatus === 'Delivered' ? new Date() : undefined,
        paymentStatus: updates.paymentStatus,
        trackingNumber: updates.trackingNumber,
        dispatchVehicle: updates.dispatchVehicle,
        deliveryPerson: updates.deliveryPerson,
        deliveryPersonPhone: updates.deliveryPersonPhone,
        dispatchDate: updates.dispatchDate,
        expectedDeliveryDate: updates.expectedDeliveryDate,
      })
      .where(eq(orders.id, orderId))
      .returning();

    const ord = updatedList[0];
    if (!ord) {
      throw new Error('Order not found.');
    }

    await db.insert(notificationLogs).values({
      recipientName: ord.buyerBusinessName,
      recipientPhone: ord.contactPhone,
      triggerEvent: `Order ${ord.orderStatus}`,
      referenceCode: ord.orderNumber,
      messageBody: `B-Mart Order ${ord.orderNumber} updated to ${ord.orderStatus}${
        ord.trackingNumber ? ` · Tracking: ${ord.trackingNumber}` : ''
      }${ord.dispatchVehicle ? ` · Vehicle: ${ord.dispatchVehicle}` : ''}.`,
      deliveryStatus: 'Sent',
    });

    return ord;
  } catch (error) {
    console.error('Failed to update order fulfilment:', error);
    throw new Error('Unable to update order fulfilment details.', { cause: error });
  }
}

// Crucial B-Mart Rule (Overview Section 9):
// Dealer/Retailer stock is updated ONLY after delivery or receipt confirmation!
export async function confirmDeliveryReceiptAndSyncStock(
  orderId: number,
  discrepancyNote: string
) {
  try {
    const ordList = await db.select().from(orders).where(eq(orders.id, orderId));
    const ord = ordList[0];
    if (!ord) {
      throw new Error('Order not found.');
    }

    if (ord.recipientVerified) {
      return ord;
    }

    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, ord.id));
    const allProds = await db.select().from(products);

    for (const item of items) {
      const prod = allProds.find((p) => p.id === item.productId);
      const existingPartnerRows = await db
        .select()
        .from(partnerInventory)
        .where(
          and(
            eq(partnerInventory.userId, ord.userId),
            eq(partnerInventory.variantId, item.variantId)
          )
        );

      if (existingPartnerRows.length > 0) {
        const row = existingPartnerRows[0];
        await db
          .update(partnerInventory)
          .set({
            receivedQty: row.receivedQty + item.quantity,
            lastOrderNumber: ord.orderNumber,
            updatedAt: new Date(),
          })
          .where(eq(partnerInventory.id, row.id));
      } else {
        await db.insert(partnerInventory).values({
          userId: ord.userId,
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          category: prod ? prod.category : 'Footwear',
          sku: item.sku,
          variantLabel: item.variantLabel,
          receivedQty: item.quantity,
          lastOrderNumber: ord.orderNumber,
        });
      }
    }

    const updated = await db
      .update(orders)
      .set({
        orderStatus: 'Delivered',
        deliveredAt: ord.deliveredAt || new Date(),
        recipientVerified: true,
        discrepancyNote: discrepancyNote || '',
      })
      .where(eq(orders.id, ord.id))
      .returning();

    await db.insert(notificationLogs).values({
      recipientName: ord.buyerBusinessName,
      recipientPhone: ord.contactPhone,
      triggerEvent: 'Delivery Verified & Stock Synced',
      referenceCode: ord.orderNumber,
      messageBody: `Receipt verified for ${ord.orderNumber}. ${ord.totalQuantity} units added to ${ord.buyerBusinessName} Partner Stock.${
        discrepancyNote ? ` Note logged: ${discrepancyNote}` : ''
      }`,
      deliveryStatus: 'Delivered',
    });

    return updated[0];
  } catch (error) {
    console.error('Failed to verify delivery receipt:', error);
    throw new Error('Unable to confirm delivery receipt and update partner stock.', {
      cause: error,
    });
  }
}

export async function requestOrderCancellation(orderId: number, reason: string) {
  try {
    const ordList = await db.select().from(orders).where(eq(orders.id, orderId));
    const ord = ordList[0];
    if (!ord) {
      throw new Error('Order not found.');
    }
    if (ord.orderStatus === 'Dispatched' || ord.orderStatus === 'Delivered') {
      throw new Error(
        'Dispatched or delivered orders cannot be cancelled directly; submit a Return/Exception request.'
      );
    }

    const updated = await db
      .update(orders)
      .set({
        orderStatus: 'Cancellation Requested',
        notes: `${ord.notes ? ord.notes + ' | ' : ''}Cancel Request: ${reason}`,
      })
      .where(eq(orders.id, orderId))
      .returning();

    return updated[0];
  } catch (error: any) {
    console.error('Failed to request cancellation:', error);
    throw new Error(error?.message || 'Unable to submit cancellation request.', { cause: error });
  }
}

export async function createDamagedReturnRequest(
  uid: string,
  email: string,
  input: {
    orderId: number;
    productName: string;
    variantLabel: string;
    quantity: number;
    claimAmount: number;
    issueType: string;
    reason: string;
    evidenceSummary: string;
  }
) {
  try {
    const user = await getOrCreateUser(uid, email);
    const ordList = await db.select().from(orders).where(and(eq(orders.id, input.orderId), eq(orders.userId, user.id)));
    const ord = ordList[0];
    if (!ord) {
      throw new Error('Linked order not found.');
    }

    const deliveredAt = ord.deliveredAt || (ord.recipientVerified ? ord.createdAt : null);
    if (!deliveredAt || (ord.orderStatus !== 'Delivered' && !ord.recipientVerified)) {
      throw new Error('Returns can be requested after the order is delivered and receipt is confirmed.');
    }
    const returnDeadline = deliveredAt.getTime() + 12 * 24 * 60 * 60 * 1000;
    if (Date.now() > returnDeadline) throw new Error('The 12-day return window for this order has expired.');
    if (!Number.isInteger(input.quantity) || input.quantity < 1) throw new Error('Return quantity must be at least one.');
    const [orderedLine] = await db.select().from(orderItems).where(and(
      eq(orderItems.orderId, ord.id),
      eq(orderItems.productName, input.productName),
      eq(orderItems.variantLabel, input.variantLabel),
    )).limit(1);
    if (!orderedLine) throw new Error('The selected product does not belong to this order.');
    const priorReturns = await db.select().from(returnRequests).where(and(
      eq(returnRequests.orderId, ord.id),
      eq(returnRequests.productName, input.productName),
      eq(returnRequests.variantLabel, input.variantLabel),
    ));
    const alreadyRequested = priorReturns
      .filter((r) => !['Rejected', 'Cancelled'].includes(r.status))
      .reduce((sum, r) => sum + r.quantity, 0);
    if (alreadyRequested + input.quantity > orderedLine.quantity) {
      throw new Error('Return quantity is greater than the remaining quantity on this order.');
    }

    const returnNumber = `RET-${new Date().getFullYear()}-${randomBytes(4).toString('hex').toUpperCase()}`;
    const inserted = await db
      .insert(returnRequests)
      .values({
        returnNumber,
        orderId: ord.id,
        orderNumber: ord.orderNumber,
        userId: user.id,
        customerName: ord.buyerBusinessName,
        customerRole: ord.buyerRole,
        productName: input.productName,
        variantLabel: input.variantLabel,
        quantity: input.quantity,
        claimAmount: orderedLine.unitPrice * input.quantity,
        issueType: input.issueType,
        reason: input.reason,
        evidenceSummary: input.evidenceSummary || 'Photo & batch stamp evidence uploaded',
        status: 'Pending Review',
      })
      .returning();

    await db.insert(notificationLogs).values({
      recipientName: ord.buyerBusinessName,
      recipientPhone: ord.contactPhone,
      triggerEvent: 'Return Claim Logged',
      referenceCode: returnNumber,
      messageBody: `Damaged/Defective claim ${returnNumber} received for ${ord.orderNumber} (${input.quantity}x ${input.productName}). Pending B-Mart QC review.`,
      deliveryStatus: 'Sent',
    });

    return inserted[0];
  } catch (error) {
    console.error('Failed to create return request:', error);
    throw new Error('Could not submit damaged goods return claim.', { cause: error });
  }
}

export async function resolveDamagedReturn(
  returnId: number,
  status: string,
  adminResolutionNote: string
) {
  try {
    const ret = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(returnRequests).where(eq(returnRequests.id, returnId)).limit(1);
      if (!existing) throw new Error('Return claim not found.');
      if (existing.status === 'Approved - Refund' && status === 'Approved - Refund') {
        throw new Error('This refund has already been credited.');
      }
      const [updated] = await tx.update(returnRequests).set({ status, adminResolutionNote })
        .where(eq(returnRequests.id, returnId)).returning();
      if (status === 'Approved - Refund') {
        const [card] = await tx.select().from(storeCards).where(eq(storeCards.userId, existing.userId)).limit(1);
        if (card) {
          await tx.update(storeCards).set({ balance: sql`${storeCards.balance} + ${existing.claimAmount}`, updatedAt: new Date() })
            .where(eq(storeCards.id, card.id));
          await tx.insert(walletTransactions).values({
            cardId: card.id,
            userId: existing.userId,
            type: 'return_credit',
            amount: existing.claimAmount,
            status: 'posted',
            referenceCode: existing.returnNumber,
            remarks: `Store credit for return on ${existing.orderNumber}`,
            processedAt: new Date(),
            processedBy: 'B-Mart Super Admin',
          });
        }
      }
      return updated;
    });

    await db.insert(notificationLogs).values({
      recipientName: ret.customerName,
      recipientPhone: '+91 98765 43210',
      triggerEvent: 'Return Claim Resolution',
      referenceCode: ret.returnNumber,
      messageBody: `Return claim ${ret.returnNumber} (${ret.orderNumber}) updated to ${status}. Remarks: ${adminResolutionNote || 'Processed by B-Mart QC'}.`,
      deliveryStatus: 'Sent',
    });

    return ret;
  } catch (error) {
    console.error('Failed to resolve return request:', error);
    throw new Error('Unable to update return claim resolution.', { cause: error });
  }
}

export async function savePlatformConfiguration(input: {
  minOrderValue: number;
  freeDeliveryThreshold: number;
  deliveryChargeBelow: number;
  companyLegalName: string;
  companyGstin: string;
  companyAddress: string;
  companyPhone: string;
  upiId: string;
}) {
  try {
    const existing = await db.select().from(platformSettings).limit(1);
    if (existing.length > 0) {
      const updated = await db
        .update(platformSettings)
        .set({
          ...input,
          updatedAt: new Date(),
        })
        .where(eq(platformSettings.id, existing[0].id))
        .returning();
      return updated[0];
    } else {
      const inserted = await db.insert(platformSettings).values(input).returning();
      return inserted[0];
    }
  } catch (error) {
    console.error('Failed to update platform settings:', error);
    throw new Error('Could not save B-Mart platform configuration.', { cause: error });
  }
}

export async function toggleTemplateActive(templateId: number, isActive: boolean) {
  try {
    const updated = await db
      .update(whatsappTemplates)
      .set({ isActive })
      .where(eq(whatsappTemplates.id, templateId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Failed to update WhatsApp template:', error);
    throw new Error('Unable to toggle WhatsApp template.', { cause: error });
  }
}

export async function sendTestWhatsappBroadcast(input: {
  recipientName: string;
  recipientPhone: string;
  triggerEvent: string;
  messageBody: string;
}) {
  try {
    const inserted = await db
      .insert(notificationLogs)
      .values({
        recipientName: input.recipientName,
        recipientPhone: input.recipientPhone,
        triggerEvent: input.triggerEvent,
        referenceCode: `MSG-${Math.floor(1000 + Math.random() * 9000)}`,
        messageBody: input.messageBody,
        deliveryStatus: 'Sent',
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Failed to send WhatsApp notification:', error);
    throw new Error('Unable to dispatch WhatsApp message.', { cause: error });
  }
}
