import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileText,
  Menu,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  CartItem,
  LanguageCode,
  Order,
  PartnerInventoryItem,
  PlatformSettings,
  PortalRole,
  Product,
  ReturnRequest,
  StoreCard,
  UserProfile,
  WalletTransaction,
} from '../types.ts';
import { LANGUAGES, formatINR, t } from '../lib/i18n.ts';
import { BMartLogoMark, ProductArtwork } from './ProductArtwork.tsx';

interface PartnerPortalProps {
  portalRole: 'dealer' | 'retailer' | 'school' | 'college';
  currentUser: UserProfile;
  settings: PlatformSettings;
  products: Product[];
  orders: Order[];
  myPartnerStock: PartnerInventoryItem[];
  returns: ReturnRequest[];
  storeCard: StoreCard | null;
  walletTransactions: WalletTransaction[];
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => Promise<void>;
  onPlaceOrder: (payload: any) => Promise<Order>;
  onVerifyReceipt: (orderId: number, discrepancyNote: string) => Promise<void>;
  onRequestCancel: (orderId: number, reason: string) => Promise<void>;
  onSubmitReturn: (payload: any) => Promise<void>;
  onApplyCard: (deliveryAddress: string) => Promise<StoreCard>;
  onRequestCardTopUp: (payload: { amount: number; paymentReference: string }) => Promise<void>;
  onOpenInvoice: (order: Order) => void;
}

export function PartnerPortal({
  portalRole,
  currentUser,
  settings,
  products,
  orders,
  myPartnerStock,
  returns,
  storeCard,
  walletTransactions,
  lang,
  onChangeLang,
  onSwitchPortal,
  onLogout,
  onPlaceOrder,
  onVerifyReceipt,
  onRequestCancel,
  onSubmitReturn,
  onApplyCard,
  onRequestCardTopUp,
  onOpenInvoice,
}: PartnerPortalProps) {
  const [section, setSection] = useState<'catalogue' | 'pdp' | 'cart' | 'orders' | 'stock' | 'returns' | 'card'>('catalogue');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Mobile side menu: Escape closes, body scroll locks while open.
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMobileMenuOpen(false); };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileMenuOpen]);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [previewColorHex, setPreviewColorHex] = useState<string>('#1d4ed8');
  const [matrixQty, setMatrixQty] = useState<Record<number, number>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Checkout state
  const [billingType, setBillingType] = useState<'GST' | 'NON_GST'>(
    currentUser.gstin ? 'GST' : 'NON_GST'
  );
  const [buyerBusinessName, setBuyerBusinessName] = useState(
    currentUser.businessName || (portalRole === 'dealer' ? 'RK Distributors' : 'Sri Balaji Stores')
  );
  const [buyerGstin, setBuyerGstin] = useState(currentUser.gstin || '33ABCDE1234F1Z5');
  const [deliveryAddress, setDeliveryAddress] = useState(
    currentUser.deliveryAddress || 'No. 12, Main Road, RS Puram, Coimbatore - 641002, Tamil Nadu'
  );
  const [contactPhone, setContactPhone] = useState(currentUser.mobile || '+91 98765 43210');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'COD' | 'BANK_TRANSFER' | 'BMART_CARD'>('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Order Receipt Discrepancy Modal
  const [verifyingOrderId, setVerifyingOrderId] = useState<number | null>(null);
  const [discrepancyInput, setDiscrepancyInput] = useState('');

  // Return Claim State
  const [returnOrderId, setReturnOrderId] = useState<number>(orders[0]?.id || 0);
  const [returnProductName, setReturnProductName] = useState('');
  const [returnVariantLabel, setReturnVariantLabel] = useState('');
  const [returnQty, setReturnQty] = useState(1);
  const [returnClaimAmount, setReturnClaimAmount] = useState(420);
  const [returnIssueType, setReturnIssueType] = useState('Damaged Product');
  const [returnReason, setReturnReason] = useState('');
  const [returnEvidence, setReturnEvidence] = useState('3 clear unboxing photos & batch label');
  const [submittingReturn, setSubmittingReturn] = useState(false);
  const [cardAddress, setCardAddress] = useState(currentUser.deliveryAddress || '');
  const [cardTopUpAmount, setCardTopUpAmount] = useState(5000);
  const [cardPaymentReference, setCardPaymentReference] = useState('');
  const [cardBusy, setCardBusy] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = categoryFilter === 'All' || p.category === categoryFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, categoryFilter, searchQuery]);

  // Orders relevant to this portal view (partner's own orders + matching role orders for full visibility)
  const visibleOrders = useMemo(() => {
    const mine = orders.filter(
      (o) => o.userId === currentUser.id || o.buyerRole === portalRole
    );
    return mine.length > 0 ? mine : orders;
  }, [orders, currentUser.id, portalRole]);
  const eligibleReturnOrders = useMemo(() => visibleOrders.filter((order) => {
    const deliveredAt = order.deliveredAt || (order.recipientVerified ? order.createdAt : null);
    return Boolean(deliveredAt && (order.orderStatus === 'Delivered' || order.recipientVerified)
      && Date.now() <= new Date(deliveredAt!).getTime() + 12 * 24 * 60 * 60 * 1000);
  }), [visibleOrders]);

  useEffect(() => {
    if (eligibleReturnOrders.length === 0 || eligibleReturnOrders.some((order) => order.id === returnOrderId)) return;
    const first = eligibleReturnOrders[0];
    setReturnOrderId(first.id);
    if (first.items[0]) {
      setReturnProductName(first.items[0].productName);
      setReturnVariantLabel(first.items[0].variantLabel);
      setReturnClaimAmount(first.items[0].unitPrice);
    }
  }, [eligibleReturnOrders, returnOrderId]);

  const openProductDetail = (product: Product) => {
    setSelectedProduct(product);
    setPreviewColorHex(product.variants[0]?.colorHex || product.primaryColor);
    const initial: Record<number, number> = {};
    product.variants.forEach((v, idx) => {
      initial[v.id] = idx === 0 ? Math.min(product.minOrderQty, v.currentStock) : 0;
    });
    setMatrixQty(initial);
    setSection('pdp');
  };

  const addMatrixToCart = (goToCart = false) => {
    if (!selectedProduct) return;
    let addedCount = 0;

    setCart((prev) => {
      const next = [...prev];
      for (const v of selectedProduct.variants) {
        const qty = matrixQty[v.id] || 0;
        if (qty <= 0) continue;
        addedCount += qty;
        const unitPrice = v.wholesalePriceOverride ?? selectedProduct.wholesalePrice;
        const variantLabel = v.sizeLabel ? `Size ${v.sizeLabel} · ${v.colorName}` : v.colorName;
        const existingIdx = next.findIndex((c) => c.variantId === v.id);
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: Math.min(v.currentStock, next[existingIdx].quantity + qty),
          };
        } else {
          next.push({
            productId: selectedProduct.id,
            variantId: v.id,
            sku: selectedProduct.sku,
            productName: selectedProduct.name,
            category: selectedProduct.category,
            visualType: selectedProduct.visualType,
            variantLabel,
            colorHex: v.colorHex,
            unitPrice,
            gstRate: selectedProduct.gstRate,
            hsnCode: selectedProduct.hsnCode,
            unit: selectedProduct.unit,
            maxStock: v.currentStock,
            quantity: Math.min(v.currentStock, qty),
          });
        }
      }
      return next;
    });

    if (addedCount > 0) {
      showToast(`Added ${addedCount} ${selectedProduct.unit.toLowerCase()} of ${selectedProduct.name} to wholesale cart.`);
      if (goToCart) {
        setConfirmedOrder(null);
        setSection('cart');
      }
    }
  };

  const quickAddProduct = (product: Product) => {
    const firstAvail = product.variants.find((v) => v.currentStock > 0);
    if (!firstAvail) return;
    const qty = Math.min(product.minOrderQty, firstAvail.currentStock);
    const unitPrice = firstAvail.wholesalePriceOverride ?? product.wholesalePrice;
    const variantLabel = firstAvail.sizeLabel
      ? `Size ${firstAvail.sizeLabel} · ${firstAvail.colorName}`
      : firstAvail.colorName;

    setCart((prev) => {
      const idx = prev.findIndex((c) => c.variantId === firstAvail.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = {
          ...updated[idx],
          quantity: Math.min(firstAvail.currentStock, updated[idx].quantity + qty),
        };
        return updated;
      }
      return [
        ...prev,
        {
          productId: product.id,
          variantId: firstAvail.id,
          sku: product.sku,
          productName: product.name,
          category: product.category,
          visualType: product.visualType,
          variantLabel,
          colorHex: firstAvail.colorHex,
          unitPrice,
          gstRate: product.gstRate,
          hsnCode: product.hsnCode,
          unit: product.unit,
          maxStock: firstAvail.currentStock,
          quantity: qty,
        },
      ];
    });
    showToast(`Added ${qty}x ${product.name} (${variantLabel}) to cart.`);
  };

  const cartTotals = useMemo(() => {
    let subTotal = 0;
    let totalUnits = 0;
    let totalGst = 0;
    for (const item of cart) {
      const line = item.unitPrice * item.quantity;
      subTotal += line;
      totalUnits += item.quantity;
      if (billingType === 'GST') {
        totalGst += (line * item.gstRate) / 100;
      }
    }
    const delivery =
      cart.length === 0
        ? 0
        : subTotal >= settings.freeDeliveryThreshold
        ? 0
        : settings.deliveryChargeBelow;
    const cgst = Number((totalGst / 2).toFixed(2));
    const sgst = Number((totalGst / 2).toFixed(2));
    const grandTotal = Math.round(subTotal + cgst + sgst + delivery);
    const meetsMinOrder = subTotal >= settings.minOrderValue;
    return { subTotal, totalUnits, cgst, sgst, delivery, grandTotal, meetsMinOrder };
  }, [cart, billingType, settings]);

  const handleConfirmCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);
    setPlacingOrder(true);
    try {
      const created = await onPlaceOrder({
        buyerRole: portalRole,
        buyerBusinessName,
        buyerGstin: billingType === 'GST' ? buyerGstin : '',
        billingType,
        deliveryAddress,
        contactPhone,
        paymentMethod,
        paymentReference,
        notes: orderNotes,
        items: cart.map((c) => ({
          productId: c.productId,
          variantId: c.variantId,
          quantity: c.quantity,
        })),
      });
      setCart([]);
      setConfirmedOrder(created);
    } catch (err: any) {
      setCheckoutError(err?.message || 'Could not confirm wholesale order.');
    } finally {
      setPlacingOrder(false);
    }
  };

  const downloadWholesalePriceListCsv = () => {
    const rows = [
      ['SKU', 'Product Name', 'Category', 'HSN', 'Wholesale Price (INR)', 'MRP (INR)', 'GST %', 'Min Order Qty', 'Total Warehouse Stock'],
      ...products.map((p) => [
        p.sku,
        `"${p.name.replace(/"/g, '""')}"`,
        p.category,
        p.hsnCode,
        String(p.wholesalePrice),
        String(p.mrp),
        String(p.gstRate),
        `${p.minOrderQty} ${p.unit}`,
        String(p.variants.reduce((s, v) => s + v.currentStock, 0)),
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `B-Mart_Wholesale_Price_List_${portalRole}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const totalWarehouseStock = useMemo(
    () =>
      products.reduce(
        (sum, p) => sum + p.variants.reduce((vSum, v) => vSum + v.currentStock, 0),
        0
      ),
    [products]
  );

  const isDealer = portalRole === 'dealer';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:gap-6 sm:px-6 sm:py-4">
          {/* Mobile hamburger (opens side menu) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>

          {/* Zone 1: Brand Wordmark (hidden on mobile — the side-menu
              drawer already shows the logo) */}
          <button
            onClick={() => setSection('catalogue')}
            className="hidden md:block text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BMartLogoMark />
          </button>

          {/* Zone 2: 4 Single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              onClick={() => setSection('catalogue')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'catalogue' || section === 'pdp'
                  ? 'text-emerald-900 font-semibold underline underline-offset-8'
                  : ''
              }`}
            >
              {t(lang, 'catalogue')}
            </button>
            <button
              onClick={() => setSection('orders')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'orders' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''
              }`}
            >
              {t(lang, 'myOrders')} ({visibleOrders.length})
            </button>
            <button
              onClick={() => setSection('stock')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'stock' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''
              }`}
            >
              {t(lang, 'myStock')}
            </button>
            <button
              onClick={() => setSection('returns')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === 'returns' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''
              }`}
            >
              {t(lang, 'returns')}
            </button>
            <button
              onClick={() => setSection('card')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${section === 'card' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''}`}
            >
              B-Mart Card
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action Button */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => {
                setConfirmedOrder(null);
                setSection('cart');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isDealer ? 'bg-emerald-800 hover:bg-emerald-900' : 'bg-orange-600 hover:bg-orange-700'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Wholesale Cart ({cartTotals.totalUnits})</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile side menu (hamburger drawer) */}
      <div
        className={`fixed inset-0 z-40 bg-slate-900/50 md:hidden transition-opacity duration-200 ${mobileMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        onClick={() => setMobileMenuOpen(false)}
        aria-hidden="true"
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-200 ease-out md:hidden ${mobileMenuOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full'}`}
        role="dialog"
        aria-label="Mobile menu"
        aria-hidden={!mobileMenuOpen}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <button
            type="button"
            onClick={() => { setSection('catalogue'); setMobileMenuOpen(false); }}
            aria-label="B-Mart catalogue"
            className="cursor-pointer"
          >
            <BMartLogoMark />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 px-5 py-3">
          <p className="text-sm font-semibold text-slate-900">{currentUser.businessName || currentUser.name}</p>
          <p className="mt-0.5 break-all text-xs text-slate-500">{currentUser.email}</p>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {([
            { id: 'catalogue', label: t(lang, 'catalogue') },
            { id: 'orders', label: `${t(lang, 'myOrders')} (${visibleOrders.length})` },
            { id: 'stock', label: t(lang, 'myStock') },
            { id: 'returns', label: t(lang, 'returns') },
            { id: 'card', label: 'B-Mart Card' },
          ] as const).map((item) => {
            const active = section === item.id || (item.id === 'catalogue' && section === 'pdp');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setSection(item.id); setMobileMenuOpen(false); }}
                className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm cursor-pointer ${active ? (isDealer ? 'bg-emerald-50 font-semibold text-emerald-900' : 'bg-orange-50 font-semibold text-orange-800') : 'font-medium text-slate-700 hover:bg-slate-50'}`}
              >
                {item.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => { setConfirmedOrder(null); setSection('cart'); setMobileMenuOpen(false); }}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm cursor-pointer ${section === 'cart' ? (isDealer ? 'bg-emerald-50 font-semibold text-emerald-900' : 'bg-orange-50 font-semibold text-orange-800') : 'font-medium text-slate-700 hover:bg-slate-50'}`}
          >
            <ShoppingCart className="h-4 w-4 shrink-0" />
            Wholesale Cart ({cartTotals.totalUnits})
          </button>

          <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Switch Portal</p>
          <div className="flex flex-wrap gap-2 px-1">
            {([
              ['dealer', 'Dealer'],
              ['retailer', 'Retailer'],
              ['admin', 'Company Admin'],
            ] as const).map(([role, label]) => (
              <button
                key={role}
                type="button"
                onClick={() => { onSwitchPortal(role); setMobileMenuOpen(false); }}
                className={`rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${portalRole === role ? 'bg-slate-900 font-semibold text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
              >
                {label}
              </button>
            ))}
          </div>
        </nav>

        <div className="border-t border-slate-200 p-4">
          <button
            type="button"
            onClick={() => { setMobileMenuOpen(false); void onLogout(); }}
            className="w-full rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Workspace Context Toolbar (Below Header: Role Switcher, 6 Languages, Price List CSV, Sign Out) */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 py-3 sm:px-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-900">
              {isDealer ? t(lang, 'dealerPortal') : t(lang, 'retailerPortal')}
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-600">
              {currentUser.businessName || currentUser.name} ({currentUser.email})
            </span>
            <span className="text-slate-300" aria-hidden="true">·</span>
            <span className="text-slate-500 tabular-nums">
              {t(lang, 'minOrder')}: {formatINR(settings.minOrderValue)} · {t(lang, 'freeDelivery')}:{' '}
              {formatINR(settings.freeDeliveryThreshold)}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Portal View Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                onClick={() => onSwitchPortal('dealer')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  portalRole === 'dealer' ? 'bg-white text-emerald-900 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Dealer
              </button>
              <button
                onClick={() => onSwitchPortal('retailer')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  portalRole === 'retailer' ? 'bg-white text-orange-700 shadow-xs font-semibold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Retailer
              </button>
              <button
                onClick={() => onSwitchPortal('admin')}
                className="px-2.5 py-1 text-xs font-medium rounded-md text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Company Admin
              </button>
            </div>

            {/* 6-Language Selector */}
            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
              aria-label="Interface language"
              className="px-2.5 py-1.5 text-xs font-medium bg-slate-100 border border-slate-200 rounded-lg text-slate-700 cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native} ({l.label})
                </option>
              ))}
            </select>

            <button
              onClick={downloadWholesalePriceListCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Price List CSV
            </button>

            <button
              onClick={onLogout}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav Strip */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {[
          { id: 'catalogue', label: t(lang, 'catalogue') },
          { id: 'orders', label: `${t(lang, 'myOrders')} (${visibleOrders.length})` },
          { id: 'stock', label: t(lang, 'myStock') },
          { id: 'returns', label: t(lang, 'returns') },
          { id: 'card', label: 'B-Mart Card' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setSection(item.id as any)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
              section === item.id ? 'bg-slate-900 text-white' : 'text-slate-600 bg-slate-100'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {toastMsg && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-40 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:px-6 sm:py-8">
        {/* VIEW 1: DEALER / RETAILER DASHBOARD & WHOLESALE CATALOGUE (Screens 5 & 6) */}
        {section === 'catalogue' && (
          <div className="space-y-8">
            {/* Role-Specific Dashboard Banner & 4-Stat Strip */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    {isDealer
                      ? 'Authorized Wholesale Distributor Dashboard · Bulk Carton & Variant Allocation'
                      : 'Registered Retailer Store Dashboard · Assorted Size & Cycle Replenishment'}
                  </p>
                  <h1 className="font-display font-bold text-2xl text-slate-900 mt-1">
                    {isDealer
                      ? 'Top Footwear & Cycle Models at Factory Wholesale Price'
                      : 'Direct Company Supply for Your Retail Showroom'}
                  </h1>
                </div>

                {/* Search Input */}
                <div className="relative w-full lg:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search SKU, shoe model, cycle..."
                    className="w-full pl-10 pr-4 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-5 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Active Catalogue Models</p>
                  <p className="font-mono tabular-nums font-bold text-xl text-slate-900 mt-0.5">
                    {products.length} SKUs
                  </p>
                  <p className="text-[11px] text-slate-500">Common company-set B2B pricing</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Warehouse Ready Stock</p>
                  <p className="font-mono tabular-nums font-bold text-xl text-emerald-800 mt-0.5">
                    {totalWarehouseStock.toLocaleString('en-IN')} Units
                  </p>
                  <p className="text-[11px] text-slate-500">Coimbatore central warehouse</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">My Wholesale Orders</p>
                  <button
                    onClick={() => setSection('orders')}
                    className="font-mono tabular-nums font-bold text-xl text-slate-900 hover:text-emerald-800 mt-0.5 block cursor-pointer"
                  >
                    {visibleOrders.length} Orders →
                  </button>
                  <p className="text-[11px] text-slate-500">Live dispatch &amp; GST invoices</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">My Verified Received Stock</p>
                  <button
                    onClick={() => setSection('stock')}
                    className="font-mono tabular-nums font-bold text-xl text-slate-900 hover:text-emerald-800 mt-0.5 block cursor-pointer"
                  >
                    {myPartnerStock.reduce((s, i) => s + i.receivedQty, 0)} Units →
                  </button>
                  <p className="text-[11px] text-slate-500">Updated after delivery verification</p>
                </div>
              </div>
            </div>

            {/* Interactive Category Filter Segmented Control */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {['All', 'Footwear', 'Cycles', 'Accessories', 'Spare Parts', 'Bags'].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-white text-slate-900 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <p className="text-xs text-slate-500 tabular-nums">
                Showing {filteredProducts.length} wholesale models · Click any product for Size / Colour Matrix
              </p>
            </div>

            {/* 3-Column Product Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => {
                const availUnits = product.variants.reduce((s, v) => s + v.currentStock, 0);
                const variantSummary =
                  product.category === 'Footwear'
                    ? `Sizes: ${product.variants.map((v) => v.sizeLabel).join(', ')}`
                    : `Variants: ${product.variants.map((v) => v.colorName).join(', ')}`;

                return (
                  <div
                    key={product.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between hover:-translate-y-0.5 hover:shadow-md transition-all duration-150"
                  >
                    <div>
                      <button
                        onClick={() => openProductDetail(product)}
                        className="w-full h-44 bg-slate-50 rounded-lg p-4 flex items-center justify-center mb-4 cursor-pointer"
                      >
                        <ProductArtwork
                          visualType={product.visualType}
                          colorHex={product.primaryColor}
                        />
                      </button>

                      <p className="text-xs text-slate-500">
                        {product.category} · {product.sku}
                        {product.tag ? ` · ${product.tag}` : ''}
                      </p>

                      <button
                        onClick={() => openProductDetail(product)}
                        className="text-left font-display font-semibold text-base text-slate-900 hover:text-emerald-800 mt-1 block cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <p className="text-xs text-slate-500 mt-1 truncate">{variantSummary}</p>
                    </div>

                    <div className="pt-4 mt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-baseline justify-between">
                        <div>
                          <span className="font-mono tabular-nums font-bold text-lg text-slate-900">
                            {formatINR(product.wholesalePrice)}
                          </span>
                          <span className="text-xs text-slate-500"> / {product.unit.slice(0, -1) || 'Pc'}</span>
                          <span className="font-mono tabular-nums text-xs text-slate-400 line-through ml-2">
                            {formatINR(product.mrp)}
                          </span>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-slate-600">
                          GST {product.gstRate}%
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                        <span>Min. Order: {product.minOrderQty} {product.unit}</span>
                        <span>{availUnits} in stock</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() => openProductDetail(product)}
                          className="px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Select {product.category === 'Footwear' ? 'Sizes' : 'Colours'}
                        </button>
                        <button
                          onClick={() => quickAddProduct(product)}
                          disabled={availUnits === 0}
                          className={`px-3 py-2 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                            isDealer ? 'bg-emerald-800 hover:bg-emerald-900' : 'bg-orange-600 hover:bg-orange-700'
                          }`}
                        >
                          Quick Add
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: CONTIGUOUS PRODUCT DETAIL & SIZE/COLOUR QUANTITY MATRIX (Screens 7 & 8) */}
        {section === 'pdp' && selectedProduct && (
          <div className="space-y-8">
            <button
              onClick={() => setSection('catalogue')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Wholesale Catalogue
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Sticky Gallery */}
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 lg:sticky lg:top-24 space-y-5">
                <div className="h-64 bg-slate-50 rounded-xl p-6 flex items-center justify-center">
                  <ProductArtwork
                    visualType={selectedProduct.visualType}
                    colorHex={previewColorHex}
                  />
                </div>

                {/* Variant Swatches */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-600">
                    Click variant to preview colourway &amp; stock:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {selectedProduct.variants.map((v) => (
                      <button
                        key={v.id}
                        onClick={() => setPreviewColorHex(v.colorHex)}
                        className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs rounded-lg border transition-colors cursor-pointer ${
                          previewColorHex === v.colorHex
                            ? 'border-slate-900 bg-slate-900 text-white font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                          style={{ backgroundColor: v.colorHex }}
                        />
                        <span>
                          {v.sizeLabel ? `${v.sizeLabel} · ${v.colorName}` : v.colorName}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Specifications Grid */}
                <div className="pt-4 border-t border-slate-200 space-y-2.5">
                  <h3 className="font-display font-semibold text-sm text-slate-900">
                    Technical Specifications
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    {Object.entries(
                      (() => {
                        try {
                          return JSON.parse(selectedProduct.specsJson || '{}');
                        } catch {
                          return {};
                        }
                      })()
                    ).map(([k, val]) => (
                      <div key={k} className="bg-slate-50 rounded-lg p-2.5">
                        <p className="text-slate-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</p>
                        <p className="font-semibold text-slate-900 mt-0.5">{String(val)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Contiguous Variant Matrix Purchase Module (Screen 8!) */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
                <div className="pb-5 border-b border-slate-200 space-y-2">
                  <p className="text-xs text-slate-500">
                    {selectedProduct.category} · SKU {selectedProduct.sku} · HSN {selectedProduct.hsnCode} · Brand{' '}
                    {selectedProduct.brand}
                  </p>
                  <h1 className="font-display font-bold text-2xl text-slate-900">
                    {selectedProduct.name}
                  </h1>
                  <p className="text-sm text-slate-600">{selectedProduct.subtitle}</p>

                  <div className="flex flex-wrap items-baseline gap-4 pt-2">
                    <div>
                      <span className="text-xs text-slate-500 block">Common Wholesale Price</span>
                      <span className="font-mono tabular-nums font-extrabold text-2xl text-emerald-900">
                        {formatINR(selectedProduct.wholesalePrice)}
                      </span>
                      <span className="text-xs text-slate-500"> per {selectedProduct.unit.slice(0, -1) || 'unit'}</span>
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums">
                      Suggested Retail MRP: <span className="line-through">{formatINR(selectedProduct.mrp)}</span> · GST{' '}
                      {selectedProduct.gstRate}% · Recommended Min {selectedProduct.minOrderQty} {selectedProduct.unit}
                    </div>
                  </div>
                </div>

                {/* Size / Colour Matrix Table */}
                <div className="space-y-3">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Select {selectedProduct.category === 'Footwear' ? 'Size-Wise' : 'Variant-Wise'} Quantities
                  </h2>

                  <div className="overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                          <th className="py-3 px-4">
                            {selectedProduct.category === 'Footwear' ? 'Shoe Size & Colour' : 'Variant / Colour'}
                          </th>
                          <th className="py-3 px-3 text-right">Stock Available</th>
                          <th className="py-3 px-3 text-right">Wholesale Rate</th>
                          <th className="py-3 px-4 text-center">Order Quantity</th>
                          <th className="py-3 px-4 text-right">Total (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedProduct.variants.map((v) => {
                          const rate = v.wholesalePriceOverride ?? selectedProduct.wholesalePrice;
                          const qty = matrixQty[v.id] || 0;
                          const rowTotal = rate * qty;
                          return (
                            <tr
                              key={v.id}
                              onClick={() => setPreviewColorHex(v.colorHex)}
                              className="hover:bg-slate-50/80 transition-colors"
                            >
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                                    style={{ backgroundColor: v.colorHex }}
                                  />
                                  <div>
                                    <p className="font-semibold text-slate-900">
                                      {v.sizeLabel ? `Size ${v.sizeLabel}` : v.colorName}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {v.sizeLabel ? v.colorName : v.variantSku}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums">
                                <span
                                  className={
                                    v.currentStock <= v.minStockAlert
                                      ? 'text-amber-700 font-semibold'
                                      : 'text-slate-700'
                                  }
                                >
                                  {v.currentStock}
                                </span>
                              </td>
                              <td className="py-3.5 px-3 text-right font-mono tabular-nums text-slate-700">
                                {formatINR(rate)}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setMatrixQty((prev) => ({
                                        ...prev,
                                        [v.id]: Math.max(0, (prev[v.id] || 0) - 1),
                                      }));
                                    }}
                                    className="w-7 h-7 rounded-md border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <input
                                    type="number"
                                    min={0}
                                    max={v.currentStock}
                                    value={qty}
                                    onChange={(e) => {
                                      const val = Math.max(
                                        0,
                                        Math.min(v.currentStock, Number(e.target.value) || 0)
                                      );
                                      setMatrixQty((prev) => ({ ...prev, [v.id]: val }));
                                    }}
                                    className="w-14 text-center py-1 border border-slate-300 rounded-md font-mono tabular-nums font-semibold"
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setMatrixQty((prev) => ({
                                        ...prev,
                                        [v.id]: Math.min(v.currentStock, (prev[v.id] || 0) + 1),
                                      }));
                                    }}
                                    className="w-7 h-7 rounded-md bg-emerald-800 text-white flex items-center justify-center hover:bg-emerald-900 cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-emerald-900">
                                {formatINR(rowTotal)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Matrix Summary & Primary CTAs */}
                {(() => {
                  const totalPieces = selectedProduct.variants.reduce(
                    (s, v) => s + (matrixQty[v.id] || 0),
                    0
                  );
                  const matrixAmount = selectedProduct.variants.reduce(
                    (s, v) =>
                      s +
                      (matrixQty[v.id] || 0) *
                        (v.wholesalePriceOverride ?? selectedProduct.wholesalePrice),
                    0
                  );
                  return (
                    <div className="space-y-4">
                      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                        <div className="text-sm text-slate-800">
                          Selected Quantity:{' '}
                          <span className="font-mono tabular-nums font-bold text-slate-900">
                            {totalPieces} {selectedProduct.unit}
                          </span>
                        </div>
                        <div className="text-sm text-slate-800">
                          Model Subtotal:{' '}
                          <span className="font-mono tabular-nums font-extrabold text-xl text-emerald-900">
                            {formatINR(matrixAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          disabled={totalPieces === 0}
                          onClick={() => addMatrixToCart(false)}
                          className="py-3 px-4 text-sm font-semibold text-emerald-900 border border-emerald-800 bg-white hover:bg-emerald-50 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
                        >
                          Add Selected Variants to Cart
                        </button>
                        <button
                          type="button"
                          disabled={totalPieces === 0}
                          onClick={() => addMatrixToCart(true)}
                          className="py-3 px-4 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
                        >
                          Buy Now &amp; Review Order →
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: SHOPPING CART, GST BILLING & PAYMENT CHECKOUT (Screens 9 & 13) */}
        {section === 'cart' && (
          <div className="space-y-6">
            {confirmedOrder ? (
              <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-5">
                <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">Stock Reserved in Coimbatore Warehouse</p>
                  <h2 className="font-display font-bold text-2xl text-slate-900">
                    Wholesale Order Confirmed!
                  </h2>
                </div>
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-1.5 font-mono tabular-nums">
                  <p>
                    Order ID: <span className="font-bold text-slate-900">{confirmedOrder.orderNumber}</span> · Invoice:{' '}
                    <span className="font-bold text-slate-900">{confirmedOrder.invoiceNumber}</span>
                  </p>
                  <p>
                    Grand Total: <span className="font-bold text-emerald-900">{formatINR(confirmedOrder.grandTotal)}</span> · Payment:{' '}
                    {confirmedOrder.paymentMethod} ({confirmedOrder.paymentStatus.toUpperCase()})
                  </p>
                  <p className="font-sans text-slate-600">
                    WhatsApp order confirmation &amp; invoice alert queued for {confirmedOrder.contactPhone}.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    onClick={() => onOpenInvoice(confirmedOrder)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                  >
                    <FileText className="w-4 h-4" />
                    Preview / Print GST Invoice
                  </button>
                  <button
                    onClick={() => setSection('orders')}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                  >
                    Track My Orders
                  </button>
                  <button
                    onClick={() => setSection('catalogue')}
                    className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    Continue Ordering
                  </button>
                </div>
              </div>
            ) : cart.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
                <ShoppingCart className="w-10 h-10 text-slate-400 mx-auto" />
                <h2 className="font-display font-bold text-xl text-slate-900">
                  Your Wholesale Cart is Empty
                </h2>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Select Footwear size assortments or Cycle colour variants from the catalogue to build your B2B purchase order.
                </p>
                <button
                  onClick={() => setSection('catalogue')}
                  className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                >
                  Browse Wholesale Catalogue
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left: Cart Items */}
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <h1 className="font-display font-bold text-xl text-slate-900">
                        My Wholesale Cart ({cart.length} variants · {cartTotals.totalUnits} units)
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Minimum order value: {formatINR(settings.minOrderValue)} · Free shipping at{' '}
                        {formatINR(settings.freeDeliveryThreshold)}
                      </p>
                    </div>
                    <button
                      onClick={() => setCart([])}
                      className="text-xs font-medium text-red-600 hover:text-red-800 cursor-pointer"
                    >
                      Clear Cart
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {cart.map((item) => (
                      <div key={item.variantId} className="py-4 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 min-w-0">
                          <div className="w-20 h-16 bg-slate-50 rounded-lg p-1.5 shrink-0">
                            <ProductArtwork
                              visualType={item.visualType}
                              colorHex={item.colorHex}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-slate-900 truncate">
                              {item.productName}
                            </p>
                            <p className="text-xs text-slate-500">
                              {item.sku} · {item.variantLabel} · HSN {item.hsnCode}
                            </p>
                            <p className="text-xs font-mono tabular-nums text-slate-600 mt-0.5">
                              {formatINR(item.unitPrice)} / unit · Stock: {item.maxStock}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                setCart((prev) =>
                                  prev
                                    .map((c) =>
                                      c.variantId === item.variantId
                                        ? { ...c, quantity: c.quantity - 1 }
                                        : c
                                    )
                                    .filter((c) => c.quantity > 0)
                                )
                              }
                              className="w-7 h-7 rounded-md border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-10 text-center font-mono tabular-nums text-xs font-semibold">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() =>
                                setCart((prev) =>
                                  prev.map((c) =>
                                    c.variantId === item.variantId
                                      ? { ...c, quantity: Math.min(c.maxStock, c.quantity + 1) }
                                      : c
                                  )
                                )
                              }
                              className="w-7 h-7 rounded-md bg-emerald-800 text-white flex items-center justify-center hover:bg-emerald-900 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="w-24 text-right font-mono tabular-nums font-bold text-sm text-slate-900">
                            {formatINR(item.unitPrice * item.quantity)}
                          </div>

                          <button
                            onClick={() =>
                              setCart((prev) => prev.filter((c) => c.variantId !== item.variantId))
                            }
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                            aria-label="Remove item"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right: Order Summary, GST Billing & Payment Selection */}
                <form
                  onSubmit={handleConfirmCheckout}
                  className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
                >
                  <h2 className="font-display font-bold text-lg text-slate-900">
                    Order Summary &amp; GST Billing
                  </h2>

                  {!cartTotals.meetsMinOrder && (
                    <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                      Minimum order value is <span className="font-mono font-bold">{formatINR(settings.minOrderValue)}</span>. Add{' '}
                      <span className="font-mono font-bold">
                        {formatINR(settings.minOrderValue - cartTotals.subTotal)}
                      </span>{' '}
                      more to confirm your wholesale order.
                    </div>
                  )}

                  {checkoutError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                      {checkoutError}
                    </div>
                  )}

                  {/* Delivery & Buyer Details */}
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Buyer Business / Shop Name *
                      </label>
                      <input
                        required
                        value={buyerBusinessName}
                        onChange={(e) => setBuyerBusinessName(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Contact Mobile *</label>
                        <input
                          required
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Billing Type *</label>
                        <select
                          value={billingType}
                          onChange={(e) => setBillingType(e.target.value as 'GST' | 'NON_GST')}
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                        >
                          <option value="GST">With GST (Tax Invoice)</option>
                          <option value="NON_GST">Applicable Non-GST Bill</option>
                        </select>
                      </div>
                    </div>

                    {billingType === 'GST' ? (
                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">Buyer GSTIN *</label>
                        <input
                          required
                          value={buyerGstin}
                          onChange={(e) => setBuyerGstin(e.target.value.toUpperCase())}
                          placeholder="33ABCDE1234F1Z5"
                          className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                        />
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
                        GST compliance note: Non-GST Bill of Supply is strictly restricted to legally exempt transactions. It must never be used to avoid statutory GST.
                      </p>
                    )}

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Delivery Unloading Address *</label>
                      <textarea
                        required
                        rows={2}
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                      />
                    </div>
                  </div>

                  {/* Payment Method Selector */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Select Payment Method
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                      {[
                        { id: 'UPI', label: 'UPI / QR Pay' },
                        { id: 'COD', label: 'Pay on Delivery' },
                        { id: 'BANK_TRANSFER', label: 'NEFT / RTGS' },
                        ...(storeCard?.applicationStatus === 'active' ? [{ id: 'BMART_CARD', label: 'B-Mart Card' }] : []),
                      ].map((pm) => (
                        <button
                          key={pm.id}
                          type="button"
                          onClick={() => setPaymentMethod(pm.id as any)}
                          className={`py-2.5 px-2 rounded-lg border font-semibold transition-colors cursor-pointer ${
                            paymentMethod === pm.id
                              ? 'border-emerald-800 bg-emerald-50 text-emerald-950'
                              : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {pm.label}
                        </button>
                      ))}
                    </div>

                    {paymentMethod === 'UPI' && (
                      <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-600">Official B-Mart UPI ID:</span>
                          <span className="font-mono font-semibold text-slate-900">{settings.upiId}</span>
                        </div>
                        <input
                          value={paymentReference}
                          onChange={(e) => setPaymentReference(e.target.value)}
                          placeholder="Optional 12-digit UPI UTR Reference"
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg bg-white font-mono text-xs"
                        />
                      </div>
                    )}

                    {paymentMethod === 'BMART_CARD' && storeCard && (
                      <div className="flex items-center justify-between gap-3 rounded-xl border border-violet-200 bg-violet-50 p-3.5 text-xs">
                        <div>
                          <p className="font-semibold text-violet-950">B-Mart Card · {storeCard.cardNumber}</p>
                          <p className="mt-1 text-violet-800">Available: {formatINR(storeCard.balance)} · Order: {formatINR(cartTotals.grandTotal)}</p>
                        </div>
                        <button type="button" onClick={() => setSection('card')} className="shrink-0 font-semibold text-violet-700 underline">Add balance</button>
                      </div>
                    )}

                    <div>
                      <input
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Dispatch / carton instructions (optional)"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>

                  {/* Price Breakdown */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Taxable Subtotal ({cartTotals.totalUnits} units)</span>
                      <span className="font-mono tabular-nums font-semibold">{formatINR(cartTotals.subTotal)}</span>
                    </div>
                    {billingType === 'GST' && (
                      <>
                        <div className="flex justify-between">
                          <span className="text-slate-600">CGST</span>
                          <span className="font-mono tabular-nums">₹{cartTotals.cgst.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-600">SGST</span>
                          <span className="font-mono tabular-nums">₹{cartTotals.sgst.toFixed(2)}</span>
                        </div>
                      </>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-600">Company Delivery Freight</span>
                      <span className="font-mono tabular-nums font-medium text-emerald-800">
                        {cartTotals.delivery === 0 ? 'FREE' : formatINR(cartTotals.delivery)}
                      </span>
                    </div>
                    <div className="flex justify-between pt-2.5 border-t border-slate-200 text-base font-bold text-slate-900">
                      <span>Grand Total</span>
                      <span className="font-mono tabular-nums text-emerald-900">
                        {formatINR(cartTotals.grandTotal)}
                      </span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!cartTotals.meetsMinOrder || placingOrder || (paymentMethod === 'BMART_CARD' && (!storeCard || storeCard.balance < cartTotals.grandTotal))}
                    className="w-full py-3 px-4 text-sm font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
                  >
                    {placingOrder ? 'Validating Stock & Confirming...' : `${t(lang, 'placeOrder')} (${formatINR(cartTotals.grandTotal)})`}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: MY ORDERS, FULFILMENT TRACKING & RECEIPT VERIFICATION (Screen 12 & Section 9) */}
        {section === 'orders' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">Order History, Live Dispatch &amp; GST Tax Invoices</p>
                <h1 className="font-display font-bold text-2xl text-slate-900 mt-0.5">
                  My Wholesale Orders
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Note: Verify delivered cartons below to automatically update your Partner Stock.
              </p>
            </div>

            <div className="space-y-4">
              {visibleOrders.map((ord) => {
                const stages = ['Confirmed', 'Picking', 'Packed', 'Dispatched', 'Delivered'];
                const currentIdx = Math.max(0, stages.indexOf(ord.orderStatus));
                return (
                  <div
                    key={ord.id}
                    className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                          <span className="font-bold text-sm text-slate-900">{ord.orderNumber}</span>
                          <span>·</span>
                          <span>Invoice {ord.invoiceNumber}</span>
                          <span>·</span>
                          <span>
                            {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">
                          {ord.buyerBusinessName} · {ord.totalQuantity} units ({ord.totalItems} variants) · Payment:{' '}
                          <span className="font-semibold text-slate-900">
                            {ord.paymentMethod} ({ord.paymentStatus.toUpperCase()})
                          </span>
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-mono tabular-nums font-bold text-lg text-slate-900">
                          {formatINR(ord.grandTotal)}
                        </span>
                        <button
                          onClick={() => onOpenInvoice(ord)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          GST Invoice
                        </button>
                      </div>
                    </div>

                    {/* Fulfilment Workflow Stepper */}
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                      {stages.map((st, i) => {
                        const done =
                          ord.orderStatus !== 'Cancelled' &&
                          ord.orderStatus !== 'Cancellation Requested' &&
                          (i <= currentIdx || ord.orderStatus === 'Out for Delivery' && i <= 3);
                        return (
                          <div
                            key={st}
                            className={`px-3 py-2 rounded-lg border text-center font-medium ${
                              done
                                ? 'border-emerald-700 bg-emerald-50/70 text-emerald-950 font-semibold'
                                : 'border-slate-200 text-slate-400'
                            }`}
                          >
                            {i + 1}. {st}
                          </div>
                        );
                      })}
                    </div>

                    {/* Dispatch & Tracking Metadata */}
                    <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600 bg-slate-50 rounded-xl p-3.5">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                          <Truck className="w-4 h-4 text-emerald-800" />
                          Status: {ord.orderStatus}
                        </span>
                        {ord.trackingNumber && (
                          <span className="font-mono tabular-nums">Tracking: {ord.trackingNumber}</span>
                        )}
                        {ord.dispatchVehicle && (
                          <span className="font-mono tabular-nums">Vehicle: {ord.dispatchVehicle}</span>
                        )}
                        {ord.deliveryPerson && (
                          <span>
                            Driver: {ord.deliveryPerson} ({ord.deliveryPersonPhone})
                          </span>
                        )}
                        {ord.expectedDeliveryDate && (
                          <span className="font-mono tabular-nums">ETA: {ord.expectedDeliveryDate}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!ord.recipientVerified && ord.orderStatus !== 'Cancelled' && (
                          <button
                            onClick={() => {
                              setVerifyingOrderId(ord.id);
                              setDiscrepancyInput('');
                            }}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                          >
                            Verify Delivery &amp; Add to My Stock
                          </button>
                        )}
                        {ord.recipientVerified && (
                          <span className="text-xs font-semibold text-emerald-800">
                            ✓ Receipt Verified · Stock Synced
                          </span>
                        )}
                        {(ord.orderStatus === 'Confirmed' || ord.orderStatus === 'Picking') && (
                          <button
                            onClick={async () => {
                              await onRequestCancel(ord.id, 'Partner requested order modification');
                              showToast(`Cancellation request submitted for ${ord.orderNumber}.`);
                            }}
                            className="px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            Request Cancel
                          </button>
                        )}
                      </div>
                    </div>

                    {verifyingOrderId === ord.id && (
                      <div className="p-4 border border-emerald-200 bg-emerald-50/50 rounded-xl space-y-3">
                        <p className="text-xs font-semibold text-slate-900">
                          Confirm Carton Quantity Receipt for {ord.orderNumber} ({ord.totalQuantity} units)
                        </p>
                        <input
                          value={discrepancyInput}
                          onChange={(e) => setDiscrepancyInput(e.target.value)}
                          placeholder="Leave blank if all cartons intact, or report shortage/difference for company review..."
                          className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setVerifyingOrderId(null)}
                            className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={async () => {
                              await onVerifyReceipt(ord.id, discrepancyInput);
                              setVerifyingOrderId(null);
                              showToast(`Delivery verified! ${ord.totalQuantity} units added to My Stock.`);
                            }}
                            className="px-4 py-1.5 text-xs font-semibold text-white bg-emerald-800 rounded-lg cursor-pointer"
                          >
                            Confirm Receipt &amp; Update My Stock
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 5: MY STOCK — PARTNER'S OWN RECEIVED WHOLESALE INVENTORY (Overview Section 9) */}
        {section === 'stock' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">
                  Partner Received Wholesale Inventory · Separate from Company Warehouse Stock
                </p>
                <h1 className="font-display font-bold text-2xl text-slate-900 mt-0.5">
                  My Received Stock ({portalRole === 'dealer' ? 'Dealer Godown' : 'Retail Store'})
                </h1>
              </div>
              <p className="text-xs text-slate-500">
                Resale prices to consumers are set independently by you and are not tracked by B-Mart.
              </p>
            </div>

            {myPartnerStock.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
                <Package className="w-10 h-10 text-slate-400 mx-auto" />
                <h2 className="font-display font-bold text-lg text-slate-900">
                  No Verified Received Stock Yet for Your Account
                </h2>
                <p className="text-xs text-slate-600 max-w-md mx-auto">
                  In B-Mart, partner stock updates strictly when you confirm delivery receipt in <strong>My Orders</strong> (never prematurely on dispatch). Place an order or click &ldquo;Verify Delivery &amp; Add to My Stock&rdquo; on an active order!
                </p>
                <button
                  onClick={() => setSection('orders')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Go to My Orders to Verify Receipt
                </button>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-3.5 px-5">Product Model</th>
                      <th className="py-3.5 px-4">Category · SKU</th>
                      <th className="py-3.5 px-4">Size / Variant</th>
                      <th className="py-3.5 px-4 text-right">Verified Received Qty</th>
                      <th className="py-3.5 px-4">Last Order Ref</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myPartnerStock.map((row) => {
                      const prod = products.find((p) => p.id === row.productId);
                      return (
                        <tr key={row.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-5 font-semibold text-slate-900">{row.productName}</td>
                          <td className="py-3.5 px-4 text-slate-600 font-mono tabular-nums">
                            {row.category} · {row.sku}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">{row.variantLabel}</td>
                          <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-emerald-900">
                            {row.receivedQty}
                          </td>
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500">
                            {row.lastOrderNumber}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            {prod && (
                              <button
                                onClick={() => openProductDetail(prod)}
                                className="px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                              >
                                Reorder Variant
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* VIEW 6: DAMAGED GOODS & RETURNS (Screen 15 & Section 10) */}
        {section === 'returns' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!returnOrderId || !returnProductName || !returnReason) return;
                setSubmittingReturn(true);
                try {
                  await onSubmitReturn({
                    orderId: Number(returnOrderId),
                    productName: returnProductName,
                    variantLabel: returnVariantLabel || 'Standard Variant',
                    quantity: Number(returnQty),
                    claimAmount: Number(returnClaimAmount),
                    issueType: returnIssueType,
                    reason: returnReason,
                    evidenceSummary: returnEvidence,
                  });
                  setReturnReason('');
                  showToast('Damaged/defective return request submitted for B-Mart QC review.');
                } finally {
                  setSubmittingReturn(false);
                }
              }}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
            >
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Request a Product Return
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Request returns within 12 days after confirmed delivery. Admin reviews the request and any eligible refund is credited to your B-Mart Card.
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Linked Wholesale Order *</label>
                  <select
                    value={returnOrderId}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      setReturnOrderId(id);
                      const ord = visibleOrders.find((o) => o.id === id);
                      if (ord && ord.items[0]) {
                        setReturnProductName(ord.items[0].productName);
                        setReturnVariantLabel(ord.items[0].variantLabel);
                        setReturnClaimAmount(ord.items[0].unitPrice);
                      }
                    }}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                  >
                    {eligibleReturnOrders.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.orderNumber} · {o.buyerBusinessName} ({formatINR(o.grandTotal)})
                      </option>
                    ))}
                  </select>
                  {eligibleReturnOrders.length === 0 && <p className="mt-1 text-[11px] text-amber-700">No delivered order is currently inside the 12-day return window.</p>}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Affected Product Model *</label>
                  <input
                    required
                    value={returnProductName}
                    onChange={(e) => setReturnProductName(e.target.value)}
                    placeholder="e.g. AeroStride Pro Men's Running"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Size / Variant *</label>
                    <input
                      required
                      value={returnVariantLabel}
                      onChange={(e) => setReturnVariantLabel(e.target.value)}
                      placeholder="Size 8 · Royal Blue"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Affected Qty *</label>
                    <input
                      required
                      type="number"
                      min={1}
                      value={returnQty}
                      onChange={(e) => setReturnQty(Number(e.target.value))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Issue Category *</label>
                    <select
                      value={returnIssueType}
                      onChange={(e) => setReturnIssueType(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-sm"
                    >
                      <option value="Damaged Product">Transit Damage</option>
                      <option value="Manufacturing Defect">Manufacturing Defect</option>
                      <option value="Short Supply">Carton Shortage</option>
                      <option value="Wrong Variant">Wrong Size / Colour</option>
                      <option value="Product Return">Product Return · 12 days</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Claim Value (₹) *</label>
                    <input
                      type="number"
                      readOnly
                      value={returnClaimAmount * returnQty}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Defect Description *</label>
                  <textarea
                    required
                    rows={2}
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value)}
                    placeholder="Describe sole separation, frame scratch, or carton discrepancy..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Photo / Batch Evidence Reference *</label>
                  <input
                    value={returnEvidence}
                    onChange={(e) => setReturnEvidence(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submittingReturn || eligibleReturnOrders.length === 0}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
              >
                {submittingReturn ? 'Submitting Request...' : 'Submit Return Request'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg text-slate-900">
                  Return &amp; Damage Claim History
                </h2>
                <RotateCcw className="w-4 h-4 text-slate-400" />
              </div>

              <div className="divide-y divide-slate-100">
                {returns.map((ret) => (
                  <div key={ret.id} className="py-4 space-y-1.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {ret.returnNumber} · Order {ret.orderNumber}
                      </span>
                      <span className="font-semibold text-emerald-900">{ret.status}</span>
                    </div>
                    <p className="text-slate-800 font-medium">
                      {ret.productName} ({ret.variantLabel}) · Qty {ret.quantity} · Claim{' '}
                      <span className="font-mono tabular-nums">{formatINR(ret.claimAmount)}</span>
                    </p>
                    <p className="text-slate-600">
                      {ret.issueType}: {ret.reason}
                    </p>
                    {ret.adminResolutionNote && (
                      <p className="text-emerald-800 font-medium">
                        Company Resolution: {ret.adminResolutionNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {section === 'card' && (
          <div className="space-y-6">
            <div>
              <p className="text-xs font-semibold text-violet-700">B-Mart prepaid store card</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">Card, balance &amp; delivery tracking</h1>
              <p className="mt-1 text-sm text-slate-500">Card delivery estimate: 5 days. Top up from ₹5,000; verified balance is deducted on card-paid orders.</p>
            </div>
            {!storeCard ? (
              <form className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6" onSubmit={async (event) => {
                event.preventDefault(); setCardBusy(true);
                try { await onApplyCard(cardAddress); showToast('Card request received · estimated delivery in 5 days.'); }
                catch (error) { showToast(error instanceof Error ? error.message : 'Card application failed.'); }
                finally { setCardBusy(false); }
              }}>
                <h2 className="text-lg font-bold text-slate-900">Apply for a card</h2>
                <label className="block text-xs font-semibold text-slate-700">Delivery address
                  <textarea required rows={3} value={cardAddress} onChange={(event) => setCardAddress(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" placeholder="Enter the address where you want the card delivered" />
                </label>
                <button disabled={cardBusy} className="rounded-lg bg-violet-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{cardBusy ? 'Submitting…' : 'Apply for B-Mart Card'}</button>
              </form>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-5">
                  <div className="rounded-2xl bg-gradient-to-br from-slate-900 via-violet-950 to-violet-700 p-6 text-white shadow-lg">
                    <p className="text-xs uppercase tracking-[0.2em] text-violet-200">B-Mart Store Card</p>
                    <p className="mt-8 font-mono text-lg tracking-[0.18em]">{storeCard.cardNumber}</p>
                    <p className="mt-6 text-xs text-violet-200">Available balance</p>
                    <p className="mt-1 text-3xl font-bold">{formatINR(storeCard.balance)}</p>
                  </div>
                  <form className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5" onSubmit={async (event) => {
                    event.preventDefault(); setCardBusy(true);
                    try { await onRequestCardTopUp({ amount: Number(cardTopUpAmount), paymentReference: cardPaymentReference }); setCardPaymentReference(''); showToast('Top-up submitted. Balance is added after payment verification.'); }
                    catch (error) { showToast(error instanceof Error ? error.message : 'Top-up request failed.'); }
                    finally { setCardBusy(false); }
                  }}>
                    <div><h2 className="font-bold text-slate-900">Add balance</h2><p className="mt-1 text-xs text-slate-500">Minimum ₹5,000. Pay to {settings.upiId}; admin verifies the UTR before crediting your card.</p></div>
                    <label className="block text-xs font-semibold text-slate-700">Amount (₹)<input required type="number" min={5000} step={1} value={cardTopUpAmount} onChange={(event) => setCardTopUpAmount(Number(event.target.value))} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm" /></label>
                    <label className="block text-xs font-semibold text-slate-700">UPI / bank reference<input required value={cardPaymentReference} onChange={(event) => setCardPaymentReference(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-mono" placeholder="Enter UTR / transaction ID" /></label>
                    <button disabled={cardBusy || cardTopUpAmount < 5000} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{cardBusy ? 'Sending…' : `Request ${formatINR(cardTopUpAmount)} top-up`}</button>
                  </form>
                </div>
                <div className="space-y-5 xl:col-span-7">
                  <section className="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 className="font-bold text-slate-900">Card delivery tracking</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-4"><p className="text-[11px] text-slate-500">Shipment status</p><p className="mt-1 font-semibold text-violet-700">{storeCard.shipmentStatus}</p></div>
                      <div className="rounded-xl bg-slate-50 p-4"><p className="text-[11px] text-slate-500">Expected by</p><p className="mt-1 font-semibold text-slate-900">{new Date(storeCard.expectedDeliveryAt).toLocaleDateString('en-IN')}</p></div>
                      <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><p className="text-[11px] text-slate-500">Delivery address</p><p className="mt-1 text-sm text-slate-800">{storeCard.deliveryAddress}</p></div>
                      {storeCard.trackingNumber && <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><p className="text-[11px] text-slate-500">Courier tracking number</p><p className="mt-1 font-mono font-semibold text-slate-900">{storeCard.trackingNumber}</p></div>}
                    </div>
                    <div className="mt-4 flex gap-2">{['Card Processing', 'Card Printed', 'Dispatched', 'Out for Delivery', 'Card Delivered'].map((step) => <span key={step} className={`h-1.5 flex-1 rounded-full ${['Card Processing', 'Card Printed', 'Dispatched', 'Out for Delivery', 'Card Delivered'].indexOf(storeCard.shipmentStatus) >= ['Card Processing', 'Card Printed', 'Dispatched', 'Out for Delivery', 'Card Delivered'].indexOf(step) ? 'bg-violet-600' : 'bg-slate-200'}`} />)}</div>
                  </section>
                  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Balance activity</h2></div>
                    <div className="divide-y divide-slate-100">
                      {walletTransactions.length ? walletTransactions.slice(0, 12).map((entry) => <div key={entry.id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><div><p className="font-semibold capitalize text-slate-800">{entry.type.replace('_', ' ')}</p><p className="mt-0.5 text-[11px] text-slate-500">{entry.referenceCode} · {entry.status} · {entry.remarks}</p></div><span className={`font-mono font-bold ${entry.type === 'order_debit' ? 'text-rose-600' : entry.status === 'pending' ? 'text-amber-600' : 'text-emerald-700'}`}>{entry.type === 'order_debit' ? '−' : '+'}{formatINR(entry.amount)}</span></div>) : <p className="px-5 py-6 text-sm text-slate-500">No card transactions yet.</p>}
                    </div>
                  </section>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
