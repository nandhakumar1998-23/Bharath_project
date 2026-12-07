import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Boxes,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Download,
  FileText,
  LayoutDashboard,
  Menu,
  MessageSquare,
  PackagePlus,
  Plus,
  RotateCcw,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  LanguageCode,
  NotificationLog,
  Order,
  PlatformSettings,
  PortalRole,
  Product,
  RegistrationRequest,
  ReturnRequest,
  StoreCard,
  StockMovement,
  UserProfile,
  WhatsappTemplate,
  WalletTransaction,
} from '../types.ts';
import { LANGUAGES, formatINR } from '../lib/i18n.ts';
import { BMartLogoMark, ProductArtwork } from './ProductArtwork.tsx';

interface AdminPortalProps {
  currentUser: UserProfile;
  settings: PlatformSettings;
  products: Product[];
  orders: Order[];
  partners: UserProfile[];
  registrations: RegistrationRequest[];
  returns: ReturnRequest[];
  stockMovements: StockMovement[];
  whatsappTemplates: WhatsappTemplate[];
  notificationLogs: NotificationLog[];
  storeCards: StoreCard[];
  walletTransactions: WalletTransaction[];
  lang: LanguageCode;
  onChangeLang: (lang: LanguageCode) => void;
  onSwitchPortal: (role: PortalRole) => void;
  onLogout: () => Promise<void>;
  onReviewRegistration: (id: number, status: 'approved' | 'rejected', remarks: string) => Promise<void>;
  onCreateProduct: (payload: any) => Promise<void>;
  onUpdatePricing: (productId: number, payload: any) => Promise<void>;
  onAddVariant: (productId: number, payload: any) => Promise<void>;
  onAdjustStock: (payload: any) => Promise<void>;
  onUpdateFulfilment: (orderId: number, payload: any) => Promise<void>;
  onVerifyReceipt: (orderId: number, note: string) => Promise<void>;
  onResolveReturn: (returnId: number, status: string, note: string) => Promise<void>;
  onReviewCardTopUp: (transactionId: number, status: 'posted' | 'rejected', remarks: string) => Promise<void>;
  onUpdateCardShipment: (cardId: number, shipmentStatus: string, trackingNumber: string) => Promise<void>;
  onAdjustCardBalance: (cardId: number, amount: number, remarks: string) => Promise<void>;
  onCreateUser: (payload: any) => Promise<void>;
  onUpdateUser: (id: number, payload: any) => Promise<void>;
  onDeleteUsers: (ids: number[]) => Promise<number>;
  onSaveSettings: (payload: any) => Promise<void>;
  onToggleTemplate: (templateId: number, isActive: boolean) => Promise<void>;
  onSendTestWhatsapp: (payload: any) => Promise<void>;
  onOpenInvoice: (order: Order) => void;
}

type AdminNavId =
  | 'dashboard'
  | 'registrations'
  | 'catalogue'
  | 'stock'
  | 'orders'
  | 'returns'
  | 'users'
  | 'cards'
  | 'whatsapp'
  | 'reports';

export function AdminPortal({
  currentUser,
  settings,
  products,
  orders,
  partners,
  registrations,
  returns,
  stockMovements,
  whatsappTemplates,
  notificationLogs,
  storeCards,
  walletTransactions,
  lang,
  onChangeLang,
  onSwitchPortal,
  onLogout,
  onReviewRegistration,
  onCreateProduct,
  onUpdatePricing,
  onAddVariant,
  onAdjustStock,
  onUpdateFulfilment,
  onVerifyReceipt,
  onResolveReturn,
  onReviewCardTopUp,
  onUpdateCardShipment,
  onAdjustCardBalance,
  onCreateUser,
  onUpdateUser,
  onDeleteUsers,
  onSaveSettings,
  onToggleTemplate,
  onSendTestWhatsapp,
  onOpenInvoice,
}: AdminPortalProps) {
  const [activeNav, setActiveNav] = useState<AdminNavId>('dashboard');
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
  const [toast, setToast] = useState<string | null>(null);
  const [cardEdits, setCardEdits] = useState<Record<number, { shipmentStatus: string; trackingNumber: string }>>({});
  const [cardAdjustments, setCardAdjustments] = useState<Record<number, { amount: string; remarks: string }>>({});
  const [userPage, setUserPage] = useState(1);
  const [userPageSize, setUserPageSize] = useState(25);
  const [userSearch, setUserSearch] = useState('');
  const [mobileSearch, setMobileSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [approvalFilter, setApprovalFilter] = useState('all');
  const [userCardFilter, setUserCardFilter] = useState('all');
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [userDraft, setUserDraft] = useState<any>(null);
  const [userSaving, setUserSaving] = useState(false);

  // Registrations Filter & Selected
  const [regFilter, setRegFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [selectedReg, setSelectedReg] = useState<RegistrationRequest | null>(
    registrations[0] || null
  );
  const [regRemarks, setRegRemarks] = useState('');

  // Catalogue Management States
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [newProd, setNewProd] = useState({
    sku: `BWM-FW00${products.length + 2}`,
    name: '',
    subtitle: '',
    category: 'Footwear',
    subCategory: "Men's Sports",
    hsnCode: '640299',
    gstRate: 12,
    wholesalePrice: 450,
    mrp: 849,
    minOrderQty: 6,
    unit: 'Pairs',
    visualType: 'shoe_sport',
    primaryColor: '#1d4ed8',
    tag: 'New Arrival',
    initialSizes: '7,8,9,10',
    openingStockPerVariant: 50,
  });

  const [editingPriceId, setEditingPriceId] = useState<number | null>(null);
  const [priceForm, setPriceForm] = useState({
    wholesalePrice: 0,
    mrp: 0,
    minOrderQty: 1,
    gstRate: 12,
  });

  const [addingVariantProdId, setAddingVariantProdId] = useState<number | null>(null);
  const [variantForm, setVariantForm] = useState({
    sizeLabel: '11',
    colorName: 'Cobalt Blue',
    colorHex: '#1d4ed8',
    openingStock: 40,
    minStockAlert: 15,
  });

  // Stock Management States
  const [stockTab, setStockTab] = useState<'footwear' | 'cycles' | 'alerts' | 'ledger'>('footwear');
  const [grnVariantId, setGrnVariantId] = useState<number>(
    products[0]?.variants[0]?.id || 1
  );
  const [grnType, setGrnType] = useState<'GRN_IN' | 'ADJUSTMENT'>('GRN_IN');
  const [grnQty, setGrnQty] = useState<number>(25);
  const [grnRemarks, setGrnRemarks] = useState('Factory carton inward at Peelamedu warehouse');

  // Orders Management States
  const [orderFilter, setOrderFilter] = useState<string>('All');
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [fulfilmentForm, setFulfilmentForm] = useState({
    orderStatus: 'Confirmed',
    paymentStatus: 'pending',
    trackingNumber: '',
    dispatchVehicle: '',
    deliveryPerson: '',
    deliveryPersonPhone: '',
    dispatchDate: '',
    expectedDeliveryDate: '',
  });

  // Returns Resolution State
  const [resolutionNotes, setResolutionNotes] = useState<Record<number, string>>({});

  // WhatsApp Preview & Test Broadcast State
  const [selectedTemplate, setSelectedTemplate] = useState<WhatsappTemplate | null>(
    whatsappTemplates[0] || null
  );
  const [testWaPhone, setTestWaPhone] = useState('+91 98765 43210');
  const [testWaPartner, setTestWaPartner] = useState('Sri Balaji Stores');

  // Platform Settings Form
  const [settingsForm, setSettingsForm] = useState({
    minOrderValue: settings.minOrderValue,
    freeDeliveryThreshold: settings.freeDeliveryThreshold,
    deliveryChargeBelow: settings.deliveryChargeBelow,
    companyLegalName: settings.companyLegalName,
    companyGstin: settings.companyGstin,
    companyAddress: settings.companyAddress,
    companyPhone: settings.companyPhone,
    upiId: settings.upiId,
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Live Aggregated Metrics from PostgreSQL
  const metrics = useMemo(() => {
    const dealerCount =
      partners.filter((u) => u.role === 'dealer').length +
      registrations.filter((r) => r.accountType === 'dealer' && r.status === 'approved').length;
    const retailerCount =
      partners.filter((u) => u.role === 'retailer').length +
      registrations.filter((r) => r.accountType === 'retailer' && r.status === 'approved').length;

    let totalStockUnits = 0;
    let totalStockValue = 0;
    const lowStockVariants: Array<{
      productName: string;
      sku: string;
      category: string;
      variantId: number;
      variantLabel: string;
      currentStock: number;
      minStockAlert: number;
    }> = [];

    for (const p of products) {
      for (const v of p.variants) {
        totalStockUnits += v.currentStock;
        totalStockValue += v.currentStock * (v.wholesalePriceOverride ?? p.wholesalePrice);
        if (v.currentStock <= v.minStockAlert) {
          lowStockVariants.push({
            productName: p.name,
            sku: p.sku,
            category: p.category,
            variantId: v.id,
            variantLabel: v.sizeLabel ? `Size ${v.sizeLabel} · ${v.colorName}` : v.colorName,
            currentStock: v.currentStock,
            minStockAlert: v.minStockAlert,
          });
        }
      }
    }

    const activeOrders = orders.filter((o) => o.orderStatus !== 'Cancelled');
    const totalRevenue = activeOrders.reduce((s, o) => s + o.grandTotal, 0);
    const pendingRegs = registrations.filter((r) => r.status === 'pending');
    const pendingReturns = returns.filter((r) => r.status === 'Pending Review');

    return {
      dealerCount,
      retailerCount,
      totalStockUnits,
      totalStockValue,
      lowStockVariants,
      totalRevenue,
      pendingRegs,
      pendingReturns,
    };
  }, [partners, registrations, products, orders, returns]);

  const allVariantsFlat = useMemo(() => {
    return products.flatMap((p) =>
      p.variants.map((v) => ({
        ...v,
        productName: p.name,
        category: p.category,
        productSku: p.sku,
        wholesalePrice: v.wholesalePriceOverride ?? p.wholesalePrice,
      }))
    );
  }, [products]);

  const exportReportsCsv = () => {
    const rows = [
      ['Order Number', 'Invoice', 'Partner Business', 'Role', 'Billing Type', 'Quantity', 'Grand Total (INR)', 'Payment Status', 'Fulfilment Status', 'Date'],
      ...orders.map((o) => [
        o.orderNumber,
        o.invoiceNumber,
        `"${o.buyerBusinessName.replace(/"/g, '""')}"`,
        o.buyerRole,
        o.billingType,
        String(o.totalQuantity),
        String(o.grandTotal),
        o.paymentStatus,
        o.orderStatus,
        new Date(o.createdAt).toISOString().split('T')[0],
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'B-Mart_Admin_Orders_Report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = partners.filter((user) => {
    const card = storeCards.find((item) => item.userId === user.id);
    const query = userSearch.trim().toLowerCase();
    const queryMatch = !query || [user.name, user.email, user.businessName, `BM-CUST-${String(user.id).padStart(6, '0')}`].some((value) => value.toLowerCase().includes(query));
    const mobileDigits = mobileSearch.replace(/\D/g, '');
    const mobileMatch = !mobileDigits || user.mobile.replace(/\D/g, '').includes(mobileDigits);
    const roleMatch = userRoleFilter === 'all' || user.role === userRoleFilter;
    const statusMatch = userStatusFilter === 'all' || (userStatusFilter === 'active' ? user.isActive : !user.isActive);
    const approvalMatch = approvalFilter === 'all' || user.approvalStatus === approvalFilter;
    const cardMatch = userCardFilter === 'all' || (userCardFilter === 'has-card' ? Boolean(card) : !card);
    return queryMatch && mobileMatch && roleMatch && statusMatch && approvalMatch && cardMatch;
  });
  const totalUserPages = Math.max(1, Math.ceil(filteredUsers.length / userPageSize));
  const pagedUsers = filteredUsers.slice((userPage - 1) * userPageSize, userPage * userPageSize);
  const allVisibleUsersSelected = pagedUsers.length > 0 && pagedUsers.every((user) => selectedUserIds.includes(user.id));

  const navItems: Array<{ id: AdminNavId; label: string; icon: React.ComponentType<any>; count?: number }> = [
    { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'registrations', label: 'Partner Approvals', icon: Users, count: metrics.pendingRegs.length },
    { id: 'catalogue', label: 'Products & Pricing', icon: PackagePlus },
    { id: 'stock', label: 'Warehouse Stock', icon: Boxes, count: metrics.lowStockVariants.length },
    { id: 'orders', label: 'Orders & Dispatch', icon: ClipboardList, count: orders.length },
    { id: 'returns', label: 'Returns & Damages', icon: RotateCcw, count: metrics.pendingReturns.length },
    { id: 'users', label: 'All Users', icon: Users, count: partners.length },
    { id: 'cards', label: 'Store Cards & Wallet', icon: CreditCard, count: walletTransactions.filter((entry) => entry.type === 'topup' && entry.status === 'pending').length },
    { id: 'whatsapp', label: 'WhatsApp Alerts', icon: MessageSquare },
    { id: 'reports', label: 'Reports & Settings', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen flex bg-[#f5f7fb] text-slate-900">
      {/* SaaS Workspace Sidebar (260px) */}
      <aside className="hidden lg:flex lg:flex-col w-[260px] shrink-0 bg-white border-r border-slate-200 shadow-[2px_0_12px_rgba(15,23,42,0.025)]">
        <div className="px-6 py-5 border-b border-slate-200">
          <BMartLogoMark />
          <p className="text-[11px] text-violet-700 font-semibold mt-1">Superuser Control Centre</p>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-violet-700 text-white font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5 whitespace-nowrap">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] ${
                      active ? 'text-violet-200' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2 text-xs">
          <p className="text-slate-500 truncate">{currentUser.email}</p>
          <button
            onClick={onLogout}
            className="w-full py-2 px-3 text-left font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract for SaaS Workspace: Breadcrumb Left, Portal Switcher & Primary Action Right */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-200 px-4 py-3.5 sm:px-6 flex flex-wrap items-center justify-between gap-4">
          {/* Mobile hamburger (opens side menu) */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-semibold text-slate-900">B-Mart Superuser</span>
            <span>/</span>
            <span className="font-medium text-violet-700">
              {navItems.find((n) => n.id === activeNav)?.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wide text-violet-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Superuser verified
            </div>
            {/* Switch Portal View */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
              <button
                onClick={() => onSwitchPortal('admin')}
                className="px-2.5 py-1 rounded-md bg-white text-violet-700 font-semibold shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                Admin
              </button>
              <button
                onClick={() => onSwitchPortal('dealer')}
                className="px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dealer View
              </button>
              <button
                onClick={() => onSwitchPortal('retailer')}
                className="px-2.5 py-1 rounded-md text-slate-600 hover:text-slate-900 font-medium whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retailer View
              </button>
            </div>

            <select
              value={lang}
              onChange={(e) => onChangeLang(e.target.value as LanguageCode)}
              aria-label="Language"
              className="px-2.5 py-1.5 text-xs bg-slate-100 border border-slate-200 rounded-lg text-slate-700 cursor-pointer"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.native}
                </option>
              ))}
            </select>

            <button
              onClick={exportReportsCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Orders CSV
            </button>
            <button
              onClick={onLogout}
              className="lg:hidden rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Sign Out
            </button>
          </div>
        </header>

        {/* Mobile Section Nav */}
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveNav(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                activeNav === item.id ? 'bg-violet-700 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Mobile side menu (hamburger drawer) */}
        <div
          className={`fixed inset-0 z-40 bg-slate-900/50 lg:hidden transition-opacity duration-200 ${mobileMenuOpen ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
        <aside
          className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[85vw] flex-col bg-white shadow-2xl transition-transform duration-200 ease-out lg:hidden ${mobileMenuOpen ? 'translate-x-0' : 'pointer-events-none -translate-x-full'}`}
          role="dialog"
          aria-label="Mobile menu"
          aria-hidden={!mobileMenuOpen}
        >
          <div className="border-b border-slate-200 px-5 py-4">
            <div className="flex items-center justify-between">
              <BMartLogoMark />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-[11px] font-semibold text-violet-700">Superuser Control Centre</p>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto p-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setActiveNav(item.id); setMobileMenuOpen(false); }}
                  className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-xs transition-colors cursor-pointer ${active ? 'bg-violet-700 font-semibold text-white' : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && item.count > 0 && (
                    <span className={`font-mono tabular-nums text-[11px] ${active ? 'text-violet-200' : 'text-slate-400'}`}>
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="space-y-2 border-t border-slate-200 p-4 text-xs">
            <p className="break-all text-slate-500">{currentUser.email}</p>
            <button
              type="button"
              onClick={() => { setMobileMenuOpen(false); void onLogout(); }}
              className="w-full rounded-lg px-3 py-2 text-left font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </aside>

        {toast && (
          <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:bottom-5 sm:right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-violet-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-8">
          {/* 1. COMPANY ADMIN DASHBOARD OVERVIEW (Screen 10) */}
          {activeNav === 'dashboard' && (
            <div className="space-y-8">
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-700 via-violet-600 to-indigo-500 px-7 py-6 text-white shadow-sm">
                <div className="relative z-10 max-w-2xl">
                  <p className="text-sm font-medium text-violet-100">Welcome back, {currentUser.name}</p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight">B-Mart Super Admin Dashboard</h2>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-violet-100">Your wholesale operations, partner approvals, inventory and orders at a glance.</p>
                  <button onClick={() => setActiveNav('registrations')} className="mt-5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-violet-700 shadow-sm hover:bg-violet-50">
                    Review {metrics.pendingRegs.length} pending partner applications
                  </button>
                </div>
                <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[32px] border-white/10" />
                <div className="pointer-events-none absolute right-28 -bottom-32 h-56 w-56 rounded-full bg-white/10" />
              </section>
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="font-display font-bold text-2xl text-slate-900">
                    Superuser Overview
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Full system access · Live store operations, partner approvals, stock, orders and billing.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setActiveNav('catalogue');
                      setShowAddProduct(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Product
                  </button>
                  <button
                    onClick={() => setActiveNav('stock')}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
                  >
                    Update Warehouse Stock
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <button
                  onClick={() => setActiveNav('registrations')}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-300 hover:shadow-sm"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700"><Users className="h-5 w-5" /></span>
                    <span><span className="block text-xs font-semibold text-slate-900">Partner applications</span><span className="mt-1 block text-[11px] text-slate-500">Review and approve new accounts</span></span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${metrics.pendingRegs.length ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>{metrics.pendingRegs.length} <span className="sr-only">pending</span></span>
                </button>
                <button
                  onClick={() => setActiveNav('returns')}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-300 hover:shadow-sm"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-rose-50 text-rose-700"><RotateCcw className="h-5 w-5" /></span>
                    <span><span className="block text-xs font-semibold text-slate-900">Returns to resolve</span><span className="mt-1 block text-[11px] text-slate-500">Inspect claims and update partners</span></span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${metrics.pendingReturns.length ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-500'}`}>{metrics.pendingReturns.length}</span>
                </button>
                <button
                  onClick={() => { setActiveNav('stock'); setStockTab('alerts'); }}
                  className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-violet-300 hover:shadow-sm"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-700"><Bell className="h-5 w-5" /></span>
                    <span><span className="block text-xs font-semibold text-slate-900">Stock alerts</span><span className="mt-1 block text-[11px] text-slate-500">Replenish variants below minimum</span></span>
                  </span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${metrics.lowStockVariants.length ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'}`}>{metrics.lowStockVariants.length}</span>
                </button>
              </div>

              {/* 6-KPI Metric Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Approved Dealers</p>
                  <p className="font-mono tabular-nums font-bold text-2xl text-slate-900 mt-1">
                    {metrics.dealerCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Wholesale accounts</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Approved Retailers</p>
                  <p className="font-mono tabular-nums font-bold text-2xl text-slate-900 mt-1">
                    {metrics.retailerCount}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Shop accounts</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Catalogue SKUs</p>
                  <p className="font-mono tabular-nums font-bold text-2xl text-slate-900 mt-1">
                    {products.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{allVariantsFlat.length} size/colour variants</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Warehouse Stock Value</p>
                  <p className="font-mono tabular-nums font-bold text-xl text-violet-700 mt-1">
                    {formatINR(metrics.totalStockValue)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{metrics.totalStockUnits} total units</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Wholesale Orders</p>
                  <p className="font-mono tabular-nums font-bold text-2xl text-slate-900 mt-1">
                    {orders.length}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Dealer &amp; Retailer B2B</p>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-4">
                  <p className="text-xs text-slate-500">Gross Order Value</p>
                  <p className="font-mono tabular-nums font-bold text-xl text-violet-700 mt-1">
                    {formatINR(metrics.totalRevenue)}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Confirmed B2B billing</p>
                </div>
              </div>

              {/* 3 Operational Tables: Recent Orders, Low Stock Alerts, Pending Registrations */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base text-slate-900">
                      Recent Wholesale Orders
                    </h2>
                    <button
                      onClick={() => setActiveNav('orders')}
                      className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      Manage All Orders →
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-slate-500">
                          <th className="py-2.5 pr-3">Order ID</th>
                          <th className="py-2.5 px-3">Partner</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                          <th className="py-2.5 px-3">Fulfilment</th>
                          <th className="py-2.5 pl-3 text-right">Invoice</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {orders.slice(0, 5).map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50">
                            <td className="py-3 pr-3 font-mono tabular-nums font-semibold text-slate-900">
                              {ord.orderNumber}
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-medium text-slate-900">{ord.buyerBusinessName}</p>
                              <p className="text-[11px] text-slate-500 capitalize">{ord.buyerRole}</p>
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold">
                              {formatINR(ord.grandTotal)}
                            </td>
                            <td className="py-3 px-3 font-medium text-slate-700">{ord.orderStatus}</td>
                            <td className="py-3 pl-3 text-right">
                              <button
                                onClick={() => onOpenInvoice(ord)}
                                className="text-violet-700 font-semibold hover:underline cursor-pointer"
                              >
                                View PDF
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base text-slate-900">
                      Low-Stock Variant Alerts ({metrics.lowStockVariants.length})
                    </h2>
                    <button
                      onClick={() => {
                        setActiveNav('stock');
                        setStockTab('alerts');
                      }}
                      className="text-xs font-semibold text-violet-700 hover:underline cursor-pointer"
                    >
                      Replenish (GRN) →
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    {metrics.lowStockVariants.slice(0, 5).map((item) => (
                      <div key={item.variantId} className="py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{item.productName}</p>
                          <p className="text-slate-500">
                            {item.sku} · {item.variantLabel}
                          </p>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <p className="font-bold text-red-600">{item.currentStock} left</p>
                          <p className="text-[11px] text-slate-400">Min {item.minStockAlert}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. PARTNER REGISTRATION APPROVALS (Screen 11) */}
          {activeNav === 'registrations' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-slate-900">
                    Dealer &amp; Retailer Registration Requests
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verify GSTIN, shop proof, and proprietor identity before enabling wholesale ordering access.
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-xs">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
                    <button
                      key={st}
                      onClick={() => setRegFilter(st)}
                      className={`px-3 py-1.5 rounded-md capitalize font-medium cursor-pointer ${
                        regFilter === st ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-3 px-4">Application</th>
                        <th className="py-3 px-3">Business &amp; Owner</th>
                        <th className="py-3 px-3">City · Type</th>
                        <th className="py-3 px-3">Status</th>
                        <th className="py-3 px-4 text-right">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {registrations
                        .filter((r) => regFilter === 'all' || r.status === regFilter)
                        .map((reg) => (
                          <tr
                            key={reg.id}
                            onClick={() => {
                              setSelectedReg(reg);
                              setRegRemarks(reg.adminRemarks || '');
                            }}
                            className={`hover:bg-slate-50 cursor-pointer ${
                              selectedReg?.id === reg.id ? 'bg-violet-50/40' : ''
                            }`}
                          >
                            <td className="py-3.5 px-4 font-mono tabular-nums">
                              <p className="font-semibold text-slate-900">{reg.applicationCode}</p>
                              <p className="text-[11px] text-slate-500 uppercase">{reg.accountType}</p>
                            </td>
                            <td className="py-3.5 px-3">
                              <p className="font-semibold text-slate-900">{reg.businessName}</p>
                              <p className="text-slate-500">{reg.ownerName} · {reg.mobile}</p>
                            </td>
                            <td className="py-3.5 px-3 text-slate-600">
                              <p>{reg.city}</p>
                              <p className="text-[11px] text-slate-500">{reg.businessType}</p>
                            </td>
                            <td className="py-3.5 px-3 font-semibold capitalize">
                              <span
                                className={
                                  reg.status === 'approved'
                                    ? 'text-violet-700'
                                    : reg.status === 'rejected'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                                }
                              >
                                {reg.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right font-semibold text-violet-700">
                              Review →
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Registration Inspector Card */}
                {selectedReg && (
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 text-xs">
                    <div className="pb-4 border-b border-slate-200">
                      <p className="text-slate-500 font-mono">{selectedReg.applicationCode}</p>
                      <h2 className="font-display font-bold text-lg text-slate-900 mt-0.5">
                        {selectedReg.businessName} ({selectedReg.accountType.toUpperCase()})
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-slate-500">Proprietor Name</p>
                        <p className="font-semibold text-slate-900 mt-0.5">{selectedReg.ownerName}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Mobile / WhatsApp</p>
                        <p className="font-semibold text-slate-900 font-mono mt-0.5">{selectedReg.mobile}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">GSTIN</p>
                        <p className="font-semibold text-slate-900 font-mono mt-0.5">
                          {selectedReg.gstin || 'Unregistered Shop'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500">Category Focus</p>
                        <p className="font-semibold text-slate-900 mt-0.5">{selectedReg.businessType}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-slate-500">Business &amp; Delivery Address</p>
                      <p className="font-medium text-slate-800 mt-0.5">
                        {selectedReg.businessAddress}, {selectedReg.city}, {selectedReg.state} - {selectedReg.pincode}
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-3 space-y-1">
                      <p className="font-semibold text-slate-700">Submitted KYC &amp; Shop Proofs</p>
                      <p className="text-slate-600">
                        GST Cert: {selectedReg.gstDocUploaded ? '✓ Attached' : 'Pending'} · Shop Proof:{' '}
                        {selectedReg.businessProofUploaded ? '✓ Attached' : 'Pending'} · Owner ID:{' '}
                        {selectedReg.ownerIdUploaded ? '✓ Attached' : 'Pending'}
                      </p>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        Verification / Rejection Remarks
                      </label>
                      <input
                        value={regRemarks}
                        onChange={(e) => setRegRemarks(e.target.value)}
                        placeholder="e.g. GSTIN & shop signboard verified"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1">
                      <button
                        onClick={async () => {
                          await onReviewRegistration(
                            selectedReg.id,
                            'approved',
                            regRemarks || 'Approved by Company Admin'
                          );
                          setActiveNav('cards');
                          notify(`Approved ${selectedReg.businessName} & dispatched WhatsApp alert.`);
                        }}
                        className="py-2.5 px-4 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                      >
                        ✓ Approve Account
                      </button>
                      <button
                        onClick={async () => {
                          await onReviewRegistration(
                            selectedReg.id,
                            'rejected',
                            regRemarks || 'Incomplete business verification documents'
                          );
                          notify(`Rejected ${selectedReg.businessName}.`);
                        }}
                        className="py-2.5 px-4 font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                      >
                        ✕ Reject Application
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 3. PRODUCTS, FOOTWEAR SIZES, CYCLE VARIANTS & COMMON WHOLESALE PRICING */}
          {activeNav === 'catalogue' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-slate-900">
                    Wholesale Product Catalogue &amp; Pricing
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    One unified company-set wholesale price applies across Dealers and Retailers. Manage Footwear sizes and Cycle colour variants.
                  </p>
                </div>
                <button
                  onClick={() => setShowAddProduct(!showAddProduct)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {showAddProduct ? 'Close Form' : 'Add New Wholesale Model'}
                </button>
              </div>

              {showAddProduct && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const labels = newProd.initialSizes
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    const variants = labels.map((lbl) => ({
                      sizeLabel: newProd.category === 'Footwear' ? lbl : '26T',
                      colorName: newProd.category === 'Footwear' ? 'Royal Blue' : lbl,
                      colorHex: newProd.primaryColor,
                      openingStock: Number(newProd.openingStockPerVariant) || 40,
                      minStockAlert: 15,
                    }));
                    await onCreateProduct({
                      ...newProd,
                      variants,
                    });
                    setShowAddProduct(false);
                    notify(`Created ${newProd.name} with ${variants.length} variants.`);
                  }}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
                >
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Create Footwear or Cycle Model
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">SKU Code *</label>
                      <input
                        required
                        value={newProd.sku}
                        onChange={(e) => setNewProd({ ...newProd, sku: e.target.value.toUpperCase() })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Product Name *</label>
                      <input
                        required
                        value={newProd.name}
                        onChange={(e) => setNewProd({ ...newProd, name: e.target.value })}
                        placeholder="e.g. SprintMax Men's Runner"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Category *</label>
                      <select
                        value={newProd.category}
                        onChange={(e) => {
                          const cat = e.target.value;
                          setNewProd({
                            ...newProd,
                            category: cat,
                            unit: cat === 'Footwear' ? 'Pairs' : 'Pcs',
                            hsnCode: cat === 'Cycles' ? '871200' : '640299',
                            visualType: cat === 'Cycles' ? 'cycle_mtb' : 'shoe_sport',
                            initialSizes: cat === 'Footwear' ? '6,7,8,9,10' : 'Cobalt Blue,Racing Red,Matte Black',
                          });
                        }}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Footwear">Footwear</option>
                        <option value="Cycles">Cycles</option>
                        <option value="Accessories">Accessories</option>
                        <option value="Spare Parts">Spare Parts</option>
                        <option value="Bags">Bags</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Wholesale Price (₹) *</label>
                      <input
                        required
                        type="number"
                        value={newProd.wholesalePrice}
                        onChange={(e) => setNewProd({ ...newProd, wholesalePrice: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Suggested MRP (₹) *</label>
                      <input
                        required
                        type="number"
                        value={newProd.mrp}
                        onChange={(e) => setNewProd({ ...newProd, mrp: Number(e.target.value) })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">
                        {newProd.category === 'Footwear'
                          ? 'Sizes (comma-separated) *'
                          : 'Colours (comma-separated) *'}
                      </label>
                      <input
                        required
                        value={newProd.initialSizes}
                        onChange={(e) => setNewProd({ ...newProd, initialSizes: e.target.value })}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-5 py-2 font-semibold text-white bg-violet-700 rounded-lg cursor-pointer"
                    >
                      Save Model &amp; Generate Variants
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-4">
                {products.map((prod) => (
                  <div key={prod.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-4">
                        <div className="w-20 h-16 bg-slate-50 rounded-lg p-1.5 shrink-0">
                          <ProductArtwork visualType={prod.visualType} colorHex={prod.primaryColor} />
                        </div>
                        <div>
                          <p className="text-xs text-slate-500 font-mono">
                            {prod.category} · {prod.sku} · HSN {prod.hsnCode} · GST {prod.gstRate}%
                          </p>
                          <h3 className="font-display font-bold text-base text-slate-900">{prod.name}</h3>
                          <p className="text-xs text-slate-600">
                            Common Wholesale Rate:{' '}
                            <span className="font-mono font-bold text-violet-700">
                              {formatINR(prod.wholesalePrice)}
                            </span>{' '}
                            · MRP <span className="font-mono">{formatINR(prod.mrp)}</span> · Min {prod.minOrderQty}{' '}
                            {prod.unit}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs">
                        <button
                          onClick={() => {
                            setEditingPriceId(editingPriceId === prod.id ? null : prod.id);
                            setPriceForm({
                              wholesalePrice: prod.wholesalePrice,
                              mrp: prod.mrp,
                              minOrderQty: prod.minOrderQty,
                              gstRate: prod.gstRate,
                            });
                          }}
                          className="px-3 py-1.5 font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Edit Wholesale Price
                        </button>
                        <button
                          onClick={() =>
                            setAddingVariantProdId(addingVariantProdId === prod.id ? null : prod.id)
                          }
                          className="px-3 py-1.5 font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-lg cursor-pointer"
                        >
                          + Add {prod.category === 'Footwear' ? 'Size' : 'Colour'}
                        </button>
                      </div>
                    </div>

                    {editingPriceId === prod.id && (
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex flex-wrap items-end gap-3 text-xs">
                        <div>
                          <label className="block text-slate-600 mb-1">Wholesale Rate (₹)</label>
                          <input
                            type="number"
                            value={priceForm.wholesalePrice}
                            onChange={(e) =>
                              setPriceForm({ ...priceForm, wholesalePrice: Number(e.target.value) })
                            }
                            className="w-28 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 mb-1">MRP (₹)</label>
                          <input
                            type="number"
                            value={priceForm.mrp}
                            onChange={(e) =>
                              setPriceForm({ ...priceForm, mrp: Number(e.target.value) })
                            }
                            className="w-28 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 mb-1">Min Qty</label>
                          <input
                            type="number"
                            value={priceForm.minOrderQty}
                            onChange={(e) =>
                              setPriceForm({ ...priceForm, minOrderQty: Number(e.target.value) })
                            }
                            className="w-20 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-600 mb-1">GST %</label>
                          <select
                            value={priceForm.gstRate}
                            onChange={(e) =>
                              setPriceForm({ ...priceForm, gstRate: Number(e.target.value) })
                            }
                            className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                          >
                            <option value={5}>5%</option>
                            <option value={12}>12%</option>
                            <option value={18}>18%</option>
                          </select>
                        </div>
                        <button
                          onClick={async () => {
                            await onUpdatePricing(prod.id, priceForm);
                            setEditingPriceId(null);
                            notify(`Updated common wholesale pricing for ${prod.name}.`);
                          }}
                          className="px-4 py-1.5 font-semibold text-white bg-violet-700 rounded-md cursor-pointer"
                        >
                          Save Pricing
                        </button>
                      </div>
                    )}

                    {addingVariantProdId === prod.id && (
                      <div className="p-4 bg-violet-50/50 border border-violet-200 rounded-xl flex flex-wrap items-end gap-3 text-xs">
                        <div>
                          <label className="block text-slate-700 mb-1">Size Label</label>
                          <input
                            value={variantForm.sizeLabel}
                            onChange={(e) => setVariantForm({ ...variantForm, sizeLabel: e.target.value })}
                            placeholder="e.g. 11 or 26T"
                            className="w-24 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 mb-1">Colour Name</label>
                          <input
                            value={variantForm.colorName}
                            onChange={(e) => setVariantForm({ ...variantForm, colorName: e.target.value })}
                            className="w-32 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-700 mb-1">Opening Stock</label>
                          <input
                            type="number"
                            value={variantForm.openingStock}
                            onChange={(e) =>
                              setVariantForm({ ...variantForm, openingStock: Number(e.target.value) })
                            }
                            className="w-24 px-2.5 py-1.5 bg-white border border-slate-300 rounded-md font-mono"
                          />
                        </div>
                        <button
                          onClick={async () => {
                            await onAddVariant(prod.id, variantForm);
                            setAddingVariantProdId(null);
                            notify(`Added new size/colour variant to ${prod.name}.`);
                          }}
                          className="px-4 py-1.5 font-semibold text-white bg-violet-700 rounded-md cursor-pointer"
                        >
                          Add Variant
                        </button>
                      </div>
                    )}

                    {/* Inline Variant Strip */}
                    <div className="flex flex-wrap gap-2 text-xs pt-1">
                      {prod.variants.map((v) => (
                        <div
                          key={v.id}
                          className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg font-mono tabular-nums"
                        >
                          <span className="font-sans font-medium text-slate-800">
                            {v.sizeLabel ? `Size ${v.sizeLabel}` : v.colorName}
                          </span>{' '}
                          · <span className={v.currentStock <= v.minStockAlert ? 'text-red-600 font-bold' : 'text-violet-700 font-semibold'}>{v.currentStock}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. WAREHOUSE STOCK MANAGEMENT (Screen 14) */}
          {activeNav === 'stock' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-2xl text-slate-900">
                  Company Warehouse Stock Management
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Footwear size-wise inventory, Cycle colour-wise inventory, GRN inward receipts, and audit adjustments.
                </p>
              </div>

              {/* GRN Inward / Stock Adjustment Bar */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const delta =
                    grnType === 'GRN_IN' ? Math.abs(Number(grnQty)) : Number(grnQty);
                  await onAdjustStock({
                    variantId: Number(grnVariantId),
                    movementType: grnType,
                    quantityDelta: delta,
                    remarks: grnRemarks,
                  });
                  notify('Warehouse stock updated and logged in movement ledger.');
                }}
                className="bg-white border border-slate-200 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end text-xs"
              >
                <div className="md:col-span-4">
                  <label className="block font-semibold text-slate-700 mb-1">
                    Select Product Size / Variant
                  </label>
                  <select
                    value={grnVariantId}
                    onChange={(e) => setGrnVariantId(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    {allVariantsFlat.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.productSku} · {v.productName} ({v.sizeLabel ? `Size ${v.sizeLabel}` : v.colorName}) — Stock: {v.currentStock}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Entry Type</label>
                  <select
                    value={grnType}
                    onChange={(e) => setGrnType(e.target.value as any)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="GRN_IN">GRN Stock In (+)</option>
                    <option value="ADJUSTMENT">Stock Adjust (+/-)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Qty Delta</label>
                  <input
                    type="number"
                    required
                    value={grnQty}
                    onChange={(e) => setGrnQty(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block font-semibold text-slate-700 mb-1">Remarks</label>
                  <input
                    value={grnRemarks}
                    onChange={(e) => setGrnRemarks(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="md:col-span-2">
                  <button
                    type="submit"
                    className="w-full py-2 px-4 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                  >
                    Record Entry
                  </button>
                </div>
              </form>

              {/* Stock View Tabs */}
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit text-xs">
                {[
                  { id: 'footwear', label: 'Footwear Stock (Size-Wise)' },
                  { id: 'cycles', label: 'Cycles & Gear (Variant-Wise)' },
                  { id: 'alerts', label: `Low-Stock Alerts (${metrics.lowStockVariants.length})` },
                  { id: 'ledger', label: 'Stock Movement Ledger' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setStockTab(tab.id as any)}
                    className={`px-3.5 py-1.5 rounded-md font-medium cursor-pointer ${
                      stockTab === tab.id ? 'bg-white text-slate-900 font-semibold shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {(stockTab === 'footwear' || stockTab === 'cycles' || stockTab === 'alerts') && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-3 px-4">Product Model</th>
                        <th className="py-3 px-3">Variant SKU</th>
                        <th className="py-3 px-3">Size / Colour</th>
                        <th className="py-3 px-3 text-right">Opening</th>
                        <th className="py-3 px-3 text-right">Inward</th>
                        <th className="py-3 px-3 text-right">Dispatched</th>
                        <th className="py-3 px-3 text-right">Current Stock</th>
                        <th className="py-3 px-4 text-right">Stock Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allVariantsFlat
                        .filter((v) => {
                          if (stockTab === 'footwear') return v.category === 'Footwear';
                          if (stockTab === 'cycles') return v.category !== 'Footwear';
                          return v.currentStock <= v.minStockAlert;
                        })
                        .map((v) => (
                          <tr key={v.id} className="hover:bg-slate-50">
                            <td className="py-3 px-4 font-semibold text-slate-900">{v.productName}</td>
                            <td className="py-3 px-3 font-mono tabular-nums text-slate-500">{v.variantSku}</td>
                            <td className="py-3 px-3">
                              {v.sizeLabel ? `Size ${v.sizeLabel} · ${v.colorName}` : v.colorName}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums">{v.openingStock}</td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-violet-600">
                              +{v.stockIn}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                              -{v.stockOut}
                            </td>
                            <td className="py-3 px-3 text-right font-mono tabular-nums font-bold">
                              <span
                                className={
                                  v.currentStock <= v.minStockAlert ? 'text-red-600' : 'text-violet-700'
                                }
                              >
                                {v.currentStock}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold">
                              {formatINR(v.currentStock * v.wholesalePrice)}
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}

              {stockTab === 'ledger' && (
                <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-3 px-4">Reference</th>
                        <th className="py-3 px-3">Movement Type</th>
                        <th className="py-3 px-3">Product &amp; Variant</th>
                        <th className="py-3 px-3 text-right">Qty Delta</th>
                        <th className="py-3 px-3">Remarks</th>
                        <th className="py-3 px-4 text-right">By</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {stockMovements.map((m) => (
                        <tr key={m.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-mono tabular-nums font-semibold">{m.referenceNo}</td>
                          <td className="py-3 px-3 text-slate-700">{m.movementType}</td>
                          <td className="py-3 px-3">
                            <span className="font-medium text-slate-900">{m.productName}</span> · {m.variantLabel}
                          </td>
                          <td
                            className={`py-3 px-3 text-right font-mono tabular-nums font-bold ${
                              m.quantityDelta >= 0 ? 'text-violet-700' : 'text-orange-700'
                            }`}
                          >
                            {m.quantityDelta >= 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                          </td>
                          <td className="py-3 px-3 text-slate-600">{m.remarks}</td>
                          <td className="py-3 px-4 text-right text-slate-500">{m.performedBy}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 5. ORDER MANAGEMENT, DISPATCH ASSIGNMENT & GST INVOICES (Screens 12 & 13) */}
          {activeNav === 'orders' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h1 className="font-display font-bold text-2xl text-slate-900">
                    Order Management &amp; Delivery Fulfilment
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Workflow: Confirmed → Picking → Packed → Dispatched → Out for Delivery → Delivered (Verified).
                  </p>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg text-xs overflow-x-auto">
                  {['All', 'Confirmed', 'Packed', 'Dispatched', 'Delivered', 'Cancellation Requested'].map(
                    (st) => (
                      <button
                        key={st}
                        onClick={() => setOrderFilter(st)}
                        className={`px-3 py-1.5 rounded-md font-medium whitespace-nowrap cursor-pointer ${
                          orderFilter === st
                            ? 'bg-white text-slate-900 font-semibold shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {editingOrder && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await onUpdateFulfilment(editingOrder.id, fulfilmentForm);
                    setEditingOrder(null);
                    notify(`Updated fulfilment & dispatch tracking for ${editingOrder.orderNumber}.`);
                  }}
                  className="bg-white border border-violet-300 rounded-xl p-6 space-y-4 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-display font-bold text-base text-slate-900">
                      Assign Dispatch &amp; Payment Status — {editingOrder.orderNumber} ({editingOrder.buyerBusinessName})
                    </h2>
                    <button
                      type="button"
                      onClick={() => setEditingOrder(null)}
                      className="text-slate-500 hover:text-slate-900 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Fulfilment Stage</label>
                      <select
                        value={fulfilmentForm.orderStatus}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, orderStatus: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="Confirmed">Confirmed</option>
                        <option value="Picking">Picking &amp; Variant Check</option>
                        <option value="Packed">Packed</option>
                        <option value="Dispatched">Dispatched</option>
                        <option value="Out for Delivery">Out for Delivery</option>
                        <option value="Delivered">Delivered</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Payment Status</label>
                      <select
                        value={fulfilmentForm.paymentStatus}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, paymentStatus: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="paid">Paid</option>
                        <option value="pending">Pending (COD)</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tracking ID</label>
                      <input
                        value={fulfilmentForm.trackingNumber}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, trackingNumber: e.target.value })
                        }
                        placeholder="BMT-TRK-98550"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Vehicle Number</label>
                      <input
                        value={fulfilmentForm.dispatchVehicle}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, dispatchVehicle: e.target.value })
                        }
                        placeholder="TN-37-BW-4410"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Delivery Driver</label>
                      <input
                        value={fulfilmentForm.deliveryPerson}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, deliveryPerson: e.target.value })
                        }
                        placeholder="Driver Name"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Driver Mobile</label>
                      <input
                        value={fulfilmentForm.deliveryPersonPhone}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, deliveryPersonPhone: e.target.value })
                        }
                        placeholder="+91 98422 10911"
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Dispatch Date</label>
                      <input
                        type="date"
                        value={fulfilmentForm.dispatchDate}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, dispatchDate: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Expected Delivery</label>
                      <input
                        type="date"
                        value={fulfilmentForm.expectedDeliveryDate}
                        onChange={(e) =>
                          setFulfilmentForm({ ...fulfilmentForm, expectedDeliveryDate: e.target.value })
                        }
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      className="px-5 py-2 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                    >
                      Save Fulfilment &amp; Notify Partner
                    </button>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                      <th className="py-3 px-4">Order / Invoice</th>
                      <th className="py-3 px-3">Customer &amp; Role</th>
                      <th className="py-3 px-3 text-right">Units</th>
                      <th className="py-3 px-3 text-right">Amount</th>
                      <th className="py-3 px-3">Payment</th>
                      <th className="py-3 px-3">Fulfilment &amp; Receipt</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {orders
                      .filter((o) => orderFilter === 'All' || o.orderStatus === orderFilter)
                      .map((ord) => (
                        <tr key={ord.id} className="hover:bg-slate-50">
                          <td className="py-3.5 px-4 font-mono tabular-nums">
                            <p className="font-semibold text-slate-900">{ord.orderNumber}</p>
                            <p className="text-[11px] text-slate-500">
                              {ord.invoiceNumber} · {ord.billingType}
                            </p>
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-slate-900">{ord.buyerBusinessName}</p>
                            <p className="text-[11px] text-slate-500 capitalize">
                              {ord.buyerRole} · {ord.contactPhone}
                            </p>
                          </td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums">{ord.totalQuantity}</td>
                          <td className="py-3.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                            {formatINR(ord.grandTotal)}
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-slate-800">{ord.paymentMethod}</p>
                            <p className="text-[11px] text-slate-500 uppercase">{ord.paymentStatus}</p>
                          </td>
                          <td className="py-3.5 px-3">
                            <p className="font-semibold text-violet-700">{ord.orderStatus}</p>
                            <p className="text-[11px] text-slate-500">
                              {ord.recipientVerified
                                ? '✓ Partner Stock Synced'
                                : ord.trackingNumber || 'Awaiting receipt'}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            <button
                              onClick={() => {
                                setEditingOrder(ord);
                                setFulfilmentForm({
                                  orderStatus: ord.orderStatus,
                                  paymentStatus: ord.paymentStatus,
                                  trackingNumber: ord.trackingNumber || `BMT-TRK-${98000 + ord.id}`,
                                  dispatchVehicle: ord.dispatchVehicle || 'TN-37-BW-4410',
                                  deliveryPerson: ord.deliveryPerson || 'Karthik Raja',
                                  deliveryPersonPhone: ord.deliveryPersonPhone || '+91 98422 10911',
                                  dispatchDate:
                                    ord.dispatchDate || new Date().toISOString().split('T')[0],
                                  expectedDeliveryDate: ord.expectedDeliveryDate || '',
                                });
                              }}
                              className="px-2.5 py-1 font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer"
                            >
                              Dispatch / Edit
                            </button>
                            {!ord.recipientVerified && ord.orderStatus !== 'Cancelled' && (
                              <button
                                onClick={async () => {
                                  await onVerifyReceipt(ord.id, 'POD verified by B-Mart Logistics');
                                  notify(`Marked ${ord.orderNumber} delivered & synced partner stock.`);
                                }}
                                className="px-2.5 py-1 font-semibold text-violet-700 bg-violet-50 hover:bg-violet-100 rounded-md cursor-pointer"
                              >
                                Verify POD
                              </button>
                            )}
                            <button
                              onClick={() => onOpenInvoice(ord)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 font-semibold text-slate-700 hover:text-slate-950 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeNav === 'users' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">All Users</h1><p className="mt-1 text-sm text-slate-500">Every account, its B-Mart card balance, wallet credits, card purchases, wholesale order totals and transaction history.</p></div><button onClick={() => setUserDraft({ mode: 'add', name: '', email: '', password: '', role: 'dealer', businessName: '', mobile: '', city: '' })} className="rounded-lg bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white">+ Add user</button></div>
              <section className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 xl:grid-cols-5">
                <label className="space-y-1 text-xs font-medium text-slate-600">Search users / Customer ID<input value={userSearch} onChange={(e) => { setUserSearch(e.target.value); setUserPage(1); }} placeholder="Name, business, email, BM-CUST-000123" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="space-y-1 text-xs font-medium text-slate-600">Mobile number<input inputMode="tel" value={mobileSearch} onChange={(e) => { setMobileSearch(e.target.value); setUserPage(1); }} placeholder="Filter by mobile number" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="space-y-1 text-xs font-medium text-slate-600">Account role<select value={userRoleFilter} onChange={(e) => { setUserRoleFilter(e.target.value); setUserPage(1); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="all">All roles</option><option value="dealer">Dealer</option><option value="retailer">Retailer</option><option value="school">School</option><option value="college">College</option><option value="admin">Admin</option></select></label>
                <label className="space-y-1 text-xs font-medium text-slate-600">Account status<select value={userStatusFilter} onChange={(e) => { setUserStatusFilter(e.target.value); setUserPage(1); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="all">All statuses</option><option value="active">Active</option><option value="inactive">Deleted / inactive</option></select></label>
                <label className="space-y-1 text-xs font-medium text-slate-600">Approval status<select value={approvalFilter} onChange={(e) => { setApprovalFilter(e.target.value); setUserPage(1); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="all">All approvals</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
                <label className="space-y-1 text-xs font-medium text-slate-600">Store card<select value={userCardFilter} onChange={(e) => { setUserCardFilter(e.target.value); setUserPage(1); }} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="all">With or without card</option><option value="has-card">Has card</option><option value="no-card">No card</option></select></label>
              </section>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"><div className="flex items-center gap-3"><label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={allVisibleUsersSelected} onChange={(e) => setSelectedUserIds(e.target.checked ? [...new Set([...selectedUserIds, ...pagedUsers.map((u) => u.id)])] : selectedUserIds.filter((id) => !pagedUsers.some((u) => u.id === id)))} />Select page</label><span className="text-xs text-slate-500">{selectedUserIds.length} selected</span><button disabled={!selectedUserIds.length} onClick={async () => { if (!window.confirm(`Soft delete ${selectedUserIds.length} selected account(s)? Their orders and wallet history will be retained.`)) return; const count = await onDeleteUsers(selectedUserIds); setSelectedUserIds([]); notify(`${count} account(s) deactivated.`); }} className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 disabled:opacity-40">Bulk delete</button></div><div className="flex items-center gap-3 text-xs text-slate-600"><span>{filteredUsers.length} users</span><label className="flex items-center gap-2">Rows <select value={userPageSize} onChange={(e) => { setUserPageSize(Number(e.target.value)); setUserPage(1); }} className="rounded-lg border border-slate-300 px-2 py-1.5"><option value={10}>10</option><option value={25}>25</option><option value={50}>50</option><option value={100}>100</option></select></label></div></div>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="overflow-x-auto"><table className="w-full min-w-[1250px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500"><tr><th className="px-4 py-3"><input type="checkbox" checked={allVisibleUsersSelected} onChange={(e) => setSelectedUserIds(e.target.checked ? [...new Set([...selectedUserIds, ...pagedUsers.map((u) => u.id)])] : selectedUserIds.filter((id) => !pagedUsers.some((u) => u.id === id)))} /></th>{['Customer ID','User / account','Business & contact','Card / balance','Wallet credits','Card purchases','Wholesale orders','Activity','Amount','Reference / status','Date','Actions'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-slate-100">{pagedUsers.flatMap((user) => {
                    const card = storeCards.find((item) => item.userId === user.id);
                    const ledger = card ? walletTransactions.filter((entry) => entry.cardId === card.id) : [];
                    const posted = ledger.filter((entry) => entry.status === 'posted');
                    const credits = posted.filter((entry) => ['topup', 'return_credit'].includes(entry.type)).reduce((sum, entry) => sum + entry.amount, 0);
                    const purchases = posted.filter((entry) => entry.type === 'order_debit').reduce((sum, entry) => sum + entry.amount, 0);
                    const userOrders = orders.filter((order) => order.userId === user.id);
                    const orderTotal = userOrders.reduce((sum, order) => sum + Number(order.grandTotal || 0), 0);
                    const rows: Array<WalletTransaction | null> = ledger.length ? ledger : [null];
                    return rows.map((entry, index) => <tr key={`${user.id}-${entry?.id ?? 'summary'}`} className={`align-top ${!user.isActive ? 'bg-slate-50 opacity-70' : ''}`}>
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><input type="checkbox" checked={selectedUserIds.includes(user.id)} disabled={user.role === 'admin'} onChange={(e) => setSelectedUserIds(e.target.checked ? [...selectedUserIds, user.id] : selectedUserIds.filter((id) => id !== user.id))} /></td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3 font-mono font-semibold text-violet-700">BM-CUST-{String(user.id).padStart(6, '0')}</td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><p className="font-semibold text-slate-900">{user.name}</p><p className="mt-1 text-slate-500">{user.role} · {user.approvalStatus}</p><p className="text-slate-400">Joined {new Date(user.createdAt).toLocaleDateString('en-IN')}</p></td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><p className="font-semibold text-slate-800">{user.businessName || '—'}</p><p className="mt-1 text-slate-500">{user.mobile} · {user.email}</p><p className="text-slate-400">{user.city || ''}</p></td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3">{card ? <><p className="font-mono font-semibold text-violet-700">{card.cardNumber}</p><p className="mt-1 font-bold text-slate-900">{formatINR(card.balance)}</p><p className="text-slate-500">{card.applicationStatus} · {card.shipmentStatus}</p></> : <span className="text-slate-400">No card</span>}</td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3 font-semibold text-emerald-700">{formatINR(credits)}</td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3 font-semibold text-rose-700">{formatINR(purchases)}</td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><p className="font-semibold text-slate-900">{userOrders.length} orders</p><p className="mt-1 text-slate-600">{formatINR(orderTotal)}</p></td>}
                      <td className="px-4 py-3 font-medium text-slate-700">{entry ? entry.type.replaceAll('_', ' ') : 'No card activity'}</td>
                      <td className={`px-4 py-3 font-mono font-semibold ${entry?.type === 'order_debit' || (entry?.type === 'admin_adjustment' && entry.remarks.startsWith('Debit:')) ? 'text-rose-700' : 'text-emerald-700'}`}>{entry ? `${entry.type === 'order_debit' || (entry.type === 'admin_adjustment' && entry.remarks.startsWith('Debit:')) ? '−' : '+'}${formatINR(entry.amount)}` : '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{entry ? <>{entry.referenceCode}<span className="block text-slate-400">{entry.status}{entry.remarks ? ` · ${entry.remarks}` : ''}</span></> : '—'}</td>
                      <td className="px-4 py-3 text-slate-500">{entry ? new Date(entry.createdAt).toLocaleString('en-IN') : '—'}</td>
                      {index === 0 && <td rowSpan={rows.length} className="space-y-2 px-4 py-3"><button onClick={() => setUserDraft({ mode: 'edit', id: user.id, name: user.name, role: user.role, approvalStatus: user.approvalStatus, businessName: user.businessName, mobile: user.mobile, city: user.city, isActive: user.isActive })} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-semibold text-slate-700">Edit</button><button disabled={user.role === 'admin'} onClick={async () => { await onUpdateUser(user.id, { isActive: !user.isActive }); notify(user.isActive ? 'Account deactivated.' : 'Account restored.'); }} className="w-full rounded-lg border border-slate-300 px-2 py-1.5 font-semibold text-slate-700 disabled:opacity-40">{user.isActive ? 'Deactivate' : 'Restore'}</button></td>}
                    </tr>);
                  })}{!pagedUsers.length && <tr><td colSpan={13} className="px-5 py-10 text-center text-slate-500">No users match these filters.</td></tr>}</tbody>
                </table></div>
                <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-xs text-slate-600"><span>Showing {filteredUsers.length ? (userPage - 1) * userPageSize + 1 : 0}–{Math.min(userPage * userPageSize, filteredUsers.length)} of {filteredUsers.length}</span><div className="flex gap-2"><button disabled={userPage <= 1} onClick={() => setUserPage(userPage - 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Previous</button><span className="px-2 py-1.5">Page {userPage} / {totalUserPages}</span><button disabled={userPage >= totalUserPages} onClick={() => setUserPage(userPage + 1)} className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40">Next</button></div></div>
              </section>
              {userDraft && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 overflow-y-auto"><form onSubmit={async (e) => { e.preventDefault(); setUserSaving(true); try { if (userDraft.mode === 'add') await onCreateUser(userDraft); else await onUpdateUser(userDraft.id, userDraft); setUserDraft(null); notify(userDraft.mode === 'add' ? 'User created.' : 'User updated.'); } finally { setUserSaving(false); } }} className="w-full max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto space-y-4 rounded-2xl bg-white p-5 sm:p-6 shadow-xl"><h2 className="text-lg font-bold text-slate-900">{userDraft.mode === 'add' ? 'Add user' : 'Edit user'}</h2><div className="grid gap-3 sm:grid-cols-2">{[['name','Owner name'],['businessName','Business name'],['mobile','Mobile'],['city','City']].map(([key,label]) => <label key={key} className="space-y-1 text-xs font-medium text-slate-600">{label}<input required={key === 'name'} value={userDraft[key] || ''} onChange={(e) => setUserDraft({ ...userDraft, [key]: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>)}{userDraft.mode === 'add' && <><label className="space-y-1 text-xs font-medium text-slate-600">Email<input type="email" required value={userDraft.email} onChange={(e) => setUserDraft({ ...userDraft, email: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label><label className="space-y-1 text-xs font-medium text-slate-600">Temporary password<input type="password" minLength={8} required value={userDraft.password} onChange={(e) => setUserDraft({ ...userDraft, password: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label></>}<label className="space-y-1 text-xs font-medium text-slate-600">Role<select value={userDraft.role} onChange={(e) => setUserDraft({ ...userDraft, role: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="dealer">Dealer</option><option value="retailer">Retailer</option><option value="school">School</option><option value="college">College</option></select></label>{userDraft.mode === 'edit' && <><label className="space-y-1 text-xs font-medium text-slate-600">Approval status<select value={userDraft.approvalStatus} onChange={(e) => setUserDraft({ ...userDraft, approvalStatus: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label><label className="flex items-center gap-2 pt-5 text-xs text-slate-700"><input type="checkbox" checked={userDraft.isActive} onChange={(e) => setUserDraft({ ...userDraft, isActive: e.target.checked })} />Account active</label></>}</div><div className="flex justify-end gap-2"><button type="button" onClick={() => setUserDraft(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Cancel</button><button disabled={userSaving} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white">{userSaving ? 'Saving…' : userDraft.mode === 'add' ? 'Create user' : 'Save changes'}</button></div></form></div>}
            </div>
          )}

          {activeNav === 'cards' && (
            <div className="space-y-6">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Store Cards &amp; Wallet</h1>
                <p className="mt-1 text-sm text-slate-500">Verify UPI top-ups, review each partner’s balance and manage physical card delivery.</p>
              </div>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">All partner cards &amp; wallet activity</h2><p className="mt-1 text-xs text-slate-500">Credits add balance; order debits record purchases; return credits record refunds. Admin changes are logged.</p></div>
                <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500"><tr>{['Card / holder','Business & contact','Balance','Activity','Amount','Status / reference','Date','Admin adjustment'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
                  <tbody className="divide-y divide-slate-100">{storeCards.flatMap((card) => {
                    const owner = partners.find((partner) => partner.id === card.userId);
                    const activity = walletTransactions.filter((entry) => entry.cardId === card.id);
                    const rows = activity.length ? activity : [null];
                    return rows.map((entry, index) => <tr key={`${card.id}-${entry?.id ?? 'empty'}`} className="align-top">
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><p className="font-mono font-bold text-violet-700">{card.cardNumber}</p><p className="mt-1 font-semibold text-slate-900">{owner?.name || 'Partner'}</p><p className="mt-1 text-slate-500">{owner?.role || ''}</p></td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3"><p className="font-semibold text-slate-800">{owner?.businessName || '—'}</p><p className="mt-1 text-slate-500">{owner?.mobile || ''}</p><p className="text-slate-500">{owner?.email || ''}</p></td>}
                      {index === 0 && <td rowSpan={rows.length} className="px-4 py-3 font-bold text-slate-900">{formatINR(card.balance)}</td>}
                      <td className="px-4 py-3 font-medium text-slate-700">{entry ? entry.type.replaceAll('_', ' ') : 'No transactions'}</td>
                      <td className={`px-4 py-3 font-mono font-semibold ${entry?.type === 'order_debit' || (entry?.type === 'admin_adjustment' && entry.remarks.startsWith('Debit:')) ? 'text-rose-700' : 'text-emerald-700'}`}>{entry ? `${entry.type === 'order_debit' || (entry.type === 'admin_adjustment' && entry.remarks.startsWith('Debit:')) ? '−' : '+'}${formatINR(entry.amount)}` : '—'}</td>
                      <td className="px-4 py-3 text-slate-600">{entry ? <>{entry.status}<span className="block text-slate-400">{entry.referenceCode}</span>{entry.remarks && <span className="block max-w-48 text-slate-400">{entry.remarks}</span>}</> : `${card.applicationStatus} · ${card.shipmentStatus}`}</td>
                      <td className="px-4 py-3 text-slate-500">{entry ? new Date(entry.createdAt).toLocaleString('en-IN') : '—'}</td>
                      {index === 0 && <td rowSpan={rows.length} className="min-w-52 space-y-2 px-4 py-3"><input type="number" value={cardAdjustments[card.id]?.amount || ''} onChange={(e) => setCardAdjustments({ ...cardAdjustments, [card.id]: { amount: e.target.value, remarks: cardAdjustments[card.id]?.remarks || '' } })} placeholder="+/- amount (₹)" className="w-full rounded-lg border border-slate-300 px-2 py-1.5"/><input value={cardAdjustments[card.id]?.remarks || ''} onChange={(e) => setCardAdjustments({ ...cardAdjustments, [card.id]: { amount: cardAdjustments[card.id]?.amount || '', remarks: e.target.value } })} placeholder="Reason (required)" className="w-full rounded-lg border border-slate-300 px-2 py-1.5"/><button onClick={async () => { const value = Number(cardAdjustments[card.id]?.amount); const remarks = cardAdjustments[card.id]?.remarks?.trim() || ''; if (!Number.isInteger(value) || value === 0 || !remarks) { notify('Enter a non-zero whole-rupee amount and reason.'); return; } await onAdjustCardBalance(card.id, value, remarks); setCardAdjustments({ ...cardAdjustments, [card.id]: { amount: '', remarks: '' } }); notify(`Wallet balance updated for ${card.cardNumber}.`); }} className="w-full rounded-lg bg-violet-700 px-3 py-2 font-semibold text-white">Update balance</button></td>}
                    </tr>);
                  })}{!storeCards.length && <tr><td colSpan={8} className="px-5 py-10 text-center text-slate-500">No B-Mart cards have been issued yet.</td></tr>}</tbody>
                </table></div>
              </section>
              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Partner card applications</h2></div>
                {storeCards.length ? <div className="divide-y divide-slate-100">{storeCards.map((card) => {
                  const owner = partners.find((partner) => partner.id === card.userId);
                  const edit = cardEdits[card.id] || { shipmentStatus: card.shipmentStatus, trackingNumber: card.trackingNumber };
                  return <div key={card.id} className="grid gap-5 p-5 lg:grid-cols-12">
                    <div className="space-y-1 text-sm lg:col-span-4"><p className="font-mono font-bold text-violet-700">{card.cardNumber}</p><p className="font-semibold text-slate-900">{owner?.businessName || owner?.name || 'Partner'}</p><p className="text-xs text-slate-500">{owner?.name} · {owner?.email} · {owner?.mobile}</p><p className="pt-1 text-xs text-slate-600">Delivery: {card.deliveryAddress}</p><p className="text-xs text-slate-500">Applied {new Date(card.appliedAt).toLocaleDateString('en-IN')} · ETA {new Date(card.expectedDeliveryAt).toLocaleDateString('en-IN')}</p></div>
                    <div className="lg:col-span-3"><p className="text-xs text-slate-500">Available balance</p><p className="mt-1 text-xl font-bold text-slate-900">{formatINR(card.balance)}</p><p className="mt-1 text-xs font-semibold text-violet-700">{card.applicationStatus} · {card.shipmentStatus}</p></div>
                    <div className="space-y-2 lg:col-span-5"><select value={edit.shipmentStatus} onChange={(event) => setCardEdits({ ...cardEdits, [card.id]: { ...edit, shipmentStatus: event.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"><option>Card Processing</option><option>Card Printed</option><option>Dispatched</option><option>Out for Delivery</option><option>Card Delivered</option></select><input value={edit.trackingNumber} onChange={(event) => setCardEdits({ ...cardEdits, [card.id]: { ...edit, trackingNumber: event.target.value } })} placeholder="Courier tracking number" className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" /><button onClick={async () => { await onUpdateCardShipment(card.id, edit.shipmentStatus, edit.trackingNumber); notify(`Updated delivery for ${card.cardNumber}.`); }} className="rounded-lg bg-violet-700 px-3 py-2 text-xs font-semibold text-white">Save delivery update</button></div>
                  </div>;
                })}</div> : <p className="p-8 text-center text-sm text-slate-500">No B-Mart Card applications yet.</p>}
              </section>

              <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Balance top-up requests</h2><p className="mt-1 text-xs text-slate-500">Only approve after matching the user’s UTR with money received.</p></div>
                {walletTransactions.filter((entry) => entry.type === 'topup').length ? <div className="divide-y divide-slate-100">{walletTransactions.filter((entry) => entry.type === 'topup').map((entry) => {
                  const owner = partners.find((partner) => partner.id === entry.userId);
                  const card = storeCards.find((item) => item.id === entry.cardId);
                  return <div key={entry.id} className="flex flex-col justify-between gap-4 p-5 md:flex-row md:items-center"><div><p className="font-semibold text-slate-900">{owner?.businessName || owner?.name || 'Partner'} · {owner?.email}</p><p className="mt-1 text-xs text-slate-500">{card?.cardNumber} · {entry.referenceCode} · UTR: <span className="font-mono font-semibold text-slate-700">{entry.paymentReference}</span></p><p className="mt-1 text-xs text-slate-500">{entry.status} · Requested {new Date(entry.createdAt).toLocaleString('en-IN')}</p></div><div className="flex items-center gap-3"><p className="font-mono text-lg font-bold text-slate-900">{formatINR(entry.amount)}</p>{entry.status === 'pending' && <><button onClick={async () => { await onReviewCardTopUp(entry.id, 'posted', 'Payment reference verified; balance credited.'); notify(`Credited ${formatINR(entry.amount)} to ${card?.cardNumber || 'card'}.`); }} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Verify &amp; credit</button><button onClick={async () => { await onReviewCardTopUp(entry.id, 'rejected', 'Payment reference could not be verified.'); notify('Top-up rejected.'); }} className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">Reject</button></>}</div></div>;
                })}</div> : <p className="p-8 text-center text-sm text-slate-500">No card top-up requests yet.</p>}
              </section>
            </div>
          )}

          {/* 6. RETURNS & DAMAGED GOODS MANAGEMENT (Screen 15) */}
          {activeNav === 'returns' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-2xl text-slate-900">
                  Returns &amp; Damaged Goods Claims
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Review partner defect evidence and approve replacement, issue refund, request details, or reject.
                </p>
              </div>

              <div className="space-y-4">
                {returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="font-mono tabular-nums text-slate-500">
                          {ret.returnNumber} · Order {ret.orderNumber} · {ret.customerName} ({ret.customerRole})
                        </p>
                        <h3 className="font-display font-bold text-base text-slate-900 mt-0.5">
                          {ret.productName} ({ret.variantLabel}) — Qty: {ret.quantity}
                        </h3>
                        <p className="text-slate-600 mt-1">
                          <span className="font-semibold text-slate-800">{ret.issueType}:</span> {ret.reason}
                        </p>
                        <p className="text-slate-500 mt-0.5">Evidence: {ret.evidenceSummary}</p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono tabular-nums font-bold text-base text-slate-900">
                          Claim {formatINR(ret.claimAmount)}
                        </p>
                        <p className="font-semibold text-violet-700 mt-0.5">{ret.status}</p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-3 border-t border-slate-100">
                      <input
                        value={resolutionNotes[ret.id] ?? ret.adminResolutionNote ?? ''}
                        onChange={(e) =>
                          setResolutionNotes({ ...resolutionNotes, [ret.id]: e.target.value })
                        }
                        placeholder="Enter QC inspection / replacement dispatch remarks..."
                        className="flex-1 px-3 py-2 border border-slate-300 rounded-lg"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={async () => {
                            await onResolveReturn(
                              ret.id,
                              'Approved - Replacement',
                              resolutionNotes[ret.id] || 'Replacement allocated from Coimbatore warehouse'
                            );
                            notify(`Approved replacement for ${ret.returnNumber}.`);
                          }}
                          className="px-3 py-2 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                        >
                          Approve Replacement
                        </button>
                        <button
                          onClick={async () => {
                            await onResolveReturn(
                              ret.id,
                              'Approved - Refund',
                              resolutionNotes[ret.id] || 'Credit note / refund approved'
                            );
                            notify(`Approved refund for ${ret.returnNumber}.`);
                          }}
                          className="px-3 py-2 font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                        >
                          Approve Refund
                        </button>
                        <button
                          onClick={async () => {
                            await onResolveReturn(
                              ret.id,
                              'Rejected',
                              resolutionNotes[ret.id] || 'Outside agreed manufacturing defect policy'
                            );
                            notify(`Rejected return claim ${ret.returnNumber}.`);
                          }}
                          className="px-3 py-2 font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 7. WHATSAPP BUSINESS NOTIFICATIONS & TEMPLATES (Screen 16) */}
          {activeNav === 'whatsapp' && (
            <div className="space-y-6">
              <div>
                <h1 className="font-display font-bold text-2xl text-slate-900">
                  WhatsApp Notification Templates &amp; Logs
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated transactional alerts triggered across registration, order confirmation, payment, dispatch, delivery, and returns.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                        <th className="py-3 px-4">Template Name</th>
                        <th className="py-3 px-3">Trigger Event</th>
                        <th className="py-3 px-3">Format</th>
                        <th className="py-3 px-4 text-right">Active</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {whatsappTemplates.map((tpl) => (
                        <tr
                          key={tpl.id}
                          onClick={() => setSelectedTemplate(tpl)}
                          className={`hover:bg-slate-50 cursor-pointer ${
                            selectedTemplate?.id === tpl.id ? 'bg-violet-50/40' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 font-semibold text-slate-900">
                            {tpl.templateName}
                          </td>
                          <td className="py-3.5 px-3 text-slate-600">{tpl.triggerEvent}</td>
                          <td className="py-3.5 px-3 text-slate-500">{tpl.messageType}</td>
                          <td className="py-3.5 px-4 text-right">
                            <input
                              type="checkbox"
                              checked={tpl.isActive}
                              onChange={async (e) => {
                                e.stopPropagation();
                                await onToggleTemplate(tpl.id, e.target.checked);
                                notify(`Updated ${tpl.templateName} status.`);
                              }}
                              className="rounded text-violet-700 cursor-pointer"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Live WhatsApp Message Preview & Test Trigger */}
                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-xs">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Template Preview &amp; Test Dispatch
                  </h2>

                  {selectedTemplate && (
                    <div className="bg-[#efeae2] rounded-xl p-4 border border-slate-200 space-y-2">
                      <div className="text-[11px] font-semibold text-violet-700">
                        B-Mart Official Business Account
                      </div>
                      <div className="bg-white rounded-lg p-3.5 shadow-xs text-slate-800 leading-relaxed">
                        {selectedTemplate.bodyPreview
                          .replace('{{partner_name}}', 'Ramesh Kumar')
                          .replace('{{business_name}}', testWaPartner)
                          .replace('{{role}}', 'Dealer')
                          .replace('{{order_no}}', 'ORD-2026-1245')
                          .replace('{{amount}}', '17,315')
                          .replace('{{txn_ref}}', 'UPI-6304918')
                          .replace('{{invoice_no}}', 'INV-2026-0845')
                          .replace('{{vehicle}}', 'TN-37-BW-4410')
                          .replace('{{tracking_no}}', 'BMT-TRK-98412')
                          .replace('{{eta}}', 'Tomorrow 5 PM')
                          .replace('{{return_no}}', 'RET-2026-046')
                          .replace('{{status}}', 'Approved - Replacement')
                          .replace('{{remarks}}', 'Dispatched from Coimbatore')}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Partner Name</label>
                      <input
                        value={testWaPartner}
                        onChange={(e) => setTestWaPartner(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">WhatsApp Mobile</label>
                      <input
                        value={testWaPhone}
                        onChange={(e) => setTestWaPhone(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      if (!selectedTemplate) return;
                      await onSendTestWhatsapp({
                        recipientName: testWaPartner,
                        recipientPhone: testWaPhone,
                        triggerEvent: selectedTemplate.templateName,
                        messageBody: selectedTemplate.bodyPreview.replace(
                          '{{business_name}}',
                          testWaPartner
                        ),
                      });
                      notify(`Logged test WhatsApp dispatch to ${testWaPhone}.`);
                    }}
                    className="w-full py-2.5 px-4 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                  >
                    Send Test Notification &amp; Record Log
                  </button>
                </div>
              </div>

              {/* Outbound Notification Log */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="font-display font-bold text-base text-slate-900">
                  Recent Automated Notification Log ({notificationLogs.length})
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-500">
                        <th className="py-2.5 pr-3">Reference</th>
                        <th className="py-2.5 px-3">Partner &amp; Phone</th>
                        <th className="py-2.5 px-3">Event</th>
                        <th className="py-2.5 px-3">Message Summary</th>
                        <th className="py-2.5 pl-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {notificationLogs.slice(0, 10).map((log) => (
                        <tr key={log.id}>
                          <td className="py-2.5 pr-3 font-mono tabular-nums font-semibold">
                            {log.referenceCode}
                          </td>
                          <td className="py-2.5 px-3">
                            {log.recipientName} · <span className="font-mono">{log.recipientPhone}</span>
                          </td>
                          <td className="py-2.5 px-3 font-medium text-slate-800">{log.triggerEvent}</td>
                          <td className="py-2.5 px-3 text-slate-600 max-w-md truncate">{log.messageBody}</td>
                          <td className="py-2.5 pl-3 text-right font-semibold text-violet-700">
                            {log.deliveryStatus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 8. BUSINESS REPORTS & PLATFORM CONFIGURATION (Screen 17 & Section 14) */}
          {activeNav === 'reports' && (
            <div className="space-y-8">
              <div>
                <h1 className="font-display font-bold text-2xl text-slate-900">
                  Business Analytics &amp; Platform Configuration
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dealer &amp; Retailer purchase performance, category revenue split, and global B2B order/delivery thresholds.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Partner Purchase Leaderboard */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Partner-Wise Wholesale Purchases
                  </h2>
                  <div className="divide-y divide-slate-100 text-xs">
                    {Object.values(
                      orders.reduce<
                        Record<
                          string,
                          { name: string; role: string; count: number; units: number; total: number }
                        >
                      >((acc, ord) => {
                        if (ord.orderStatus === 'Cancelled') return acc;
                        const k = ord.buyerBusinessName;
                        if (!acc[k]) {
                          acc[k] = {
                            name: ord.buyerBusinessName,
                            role: ord.buyerRole,
                            count: 0,
                            units: 0,
                            total: 0,
                          };
                        }
                        acc[k].count += 1;
                        acc[k].units += ord.totalQuantity;
                        acc[k].total += ord.grandTotal;
                        return acc;
                      }, {})
                    )
                      .sort((a, b) => b.total - a.total)
                      .map((row) => (
                        <div key={row.name} className="py-3 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">{row.name}</p>
                            <p className="text-slate-500 capitalize">
                              {row.role} · {row.count} orders · {row.units} units
                            </p>
                          </div>
                          <span className="font-mono tabular-nums font-bold text-violet-700">
                            {formatINR(row.total)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Product-Wise Demand */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Top Models by Ordered Quantity
                  </h2>
                  <div className="divide-y divide-slate-100 text-xs">
                    {Object.values(
                      orders
                        .flatMap((o) => o.items)
                        .reduce<Record<string, { name: string; sku: string; qty: number; value: number }>>(
                          (acc, item) => {
                            if (!acc[item.sku]) {
                              acc[item.sku] = {
                                name: item.productName,
                                sku: item.sku,
                                qty: 0,
                                value: 0,
                              };
                            }
                            acc[item.sku].qty += item.quantity;
                            acc[item.sku].value += item.lineTotal;
                            return acc;
                          },
                          {}
                        )
                    )
                      .sort((a, b) => b.qty - a.qty)
                      .map((p) => (
                        <div key={p.sku} className="py-3 flex items-center justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">{p.name}</p>
                            <p className="font-mono text-slate-500">{p.sku}</p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="font-bold text-slate-900">{p.qty} units</p>
                            <p className="text-slate-500">{formatINR(p.value)}</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </div>

              {/* Platform Settings Editor (Section 6, 7 & 14 Decisions!) */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await onSaveSettings(settingsForm);
                  notify('Saved B-Mart wholesale thresholds & company GST billing configuration.');
                }}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <Settings className="w-4 h-4 text-violet-700" />
                  <h2 className="font-display font-bold text-base text-slate-900">
                    Global Wholesale Order, Delivery &amp; GST Billing Settings
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Minimum Order Value (₹)
                    </label>
                    <input
                      type="number"
                      required
                      value={settingsForm.minOrderValue}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, minOrderValue: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Free Delivery Threshold (₹)
                    </label>
                    <input
                      type="number"
                      required
                      value={settingsForm.freeDeliveryThreshold}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          freeDeliveryThreshold: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Freight Charge Below Threshold (₹)
                    </label>
                    <input
                      type="number"
                      required
                      value={settingsForm.deliveryChargeBelow}
                      onChange={(e) =>
                        setSettingsForm({
                          ...settingsForm,
                          deliveryChargeBelow: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Company Legal Name</label>
                    <input
                      required
                      value={settingsForm.companyLegalName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, companyLegalName: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Company GSTIN</label>
                    <input
                      required
                      value={settingsForm.companyGstin}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, companyGstin: e.target.value.toUpperCase() })
                      }
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Official UPI ID</label>
                    <input
                      required
                      value={settingsForm.upiId}
                      onChange={(e) => setSettingsForm({ ...settingsForm, upiId: e.target.value })}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Registered Warehouse &amp; Billing Address
                  </label>
                  <input
                    required
                    value={settingsForm.companyAddress}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, companyAddress: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-5 py-2.5 font-semibold text-white bg-violet-700 hover:bg-violet-700 rounded-lg cursor-pointer"
                  >
                    Save Platform Settings
                  </button>
                </div>
              </form>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
