import React, { useCallback, useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { EntryAndRegistration } from './components/EntryAndRegistration.tsx';
import { PartnerPortal } from './components/PartnerPortal.tsx';
import { AdminPortal } from './components/AdminPortal.tsx';
import { InvoiceModal } from './components/InvoiceModal.tsx';
import { readApiResponse } from './lib/api-response.ts';
import {
  LanguageCode,
  Order,
  PlatformSettings,
  PortalRole,
  Product,
  WorkspaceBootstrap,
} from './types.ts';

const DEFAULT_SETTINGS: PlatformSettings = {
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

function BMartWorkspace() {
  const { currentUser, loadingAuth, authError, signIn, logout, apiFetch } = useAuth();
  const isAdminRoute = window.location.pathname.replace(/\/+$/, '') === '/admin';

  const [publicProducts, setPublicProducts] = useState<Product[]>([]);
  const [publicSettings, setPublicSettings] = useState<PlatformSettings>(DEFAULT_SETTINGS);
  const [workspace, setWorkspace] = useState<WorkspaceBootstrap | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [preferredRole, setPreferredRole] = useState<PortalRole | null>(null);
  const [activePortal, setActivePortal] = useState<PortalRole>('dealer');
  const [lang, setLang] = useState<LanguageCode>('en');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Load public catalog on mount
  useEffect(() => {
    let active = true;
    fetch('/api/public/catalog')
      .then((res) => readApiResponse<{ products?: Product[]; settings?: PlatformSettings }>(res, 'Unable to load public catalogue'))
      .then((data) => {
        if (!active) return;
        setPublicProducts(data.products || []);
        if (data.settings) setPublicSettings(data.settings);
      })
      .catch((err) => {
        console.error('Public catalog load warning:', err);
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!currentUser) {
      setWorkspace(null);
      return;
    }
    setLoadingWorkspace(true);
    setDataError(null);
    try {
      const data = await apiFetch<WorkspaceBootstrap>('/api/bootstrap');
      setWorkspace(data);
      setLang((data.currentUser.preferredLanguage as LanguageCode) || 'en');
      const authenticatedRole = data.currentUser.role || 'dealer';
      setActivePortal(preferredRole === authenticatedRole ? preferredRole : authenticatedRole);
      setPreferredRole(null);
    } catch (err: any) {
      console.error('Workspace load error:', err);
      setDataError(err?.message || 'Unable to load workspace data right now.');
    } finally {
      setLoadingWorkspace(false);
    }
  }, [currentUser, apiFetch, preferredRole]);

  useEffect(() => {
    if (currentUser) {
      refreshWorkspace();
    } else {
      setWorkspace(null);
    }
  }, [currentUser, refreshWorkspace]);

  // Synchronize initial role from DB when user first loads without explicit override
  useEffect(() => {
    if (workspace?.currentUser?.role && !preferredRole) {
      setActivePortal(workspace.currentUser.role);
    }
  }, [workspace?.currentUser?.uid]);

  const handleSelectPortalLogin = async (role: PortalRole, email: string, password: string) => {
    setPreferredRole(role);
    setActivePortal(role);
    await signIn(email, password);
  };

  const handleSubmitPublicRegistration = async (payload: any) => {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return readApiResponse<{ applicationCode: string }>(response, 'Registration failed');
  };

  const handleChangeLang = async (nextLang: LanguageCode) => {
    setLang(nextLang);
    if (currentUser) {
      try {
        await apiFetch('/api/profile', {
          method: 'PATCH',
          body: JSON.stringify({ preferredLanguage: nextLang }),
        });
      } catch {
        // Non-blocking preference save
      }
    }
  };

  if (loadingAuth || (currentUser && loadingWorkspace && !workspace)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 max-w-md w-full space-y-4">
          <div className="h-5 w-40 bg-slate-200 rounded animate-pulse" />
          <div className="h-3.5 w-64 bg-slate-100 rounded animate-pulse" />
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="h-20 bg-slate-100 rounded-xl animate-pulse" />
            <div className="h-20 bg-slate-100 rounded-xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!currentUser || !workspace) {
    return (
      <>
        {dataError && (
          <div className="bg-amber-50 border-b border-amber-200 px-6 py-3 text-xs text-amber-900 flex items-center justify-between">
            <span>{dataError}</span>
            <button
              onClick={refreshWorkspace}
              className="font-semibold underline cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
        <EntryAndRegistration
          products={publicProducts}
          settings={publicSettings}
          authError={authError}
          onSelectPortalLogin={handleSelectPortalLogin}
          onSubmitPublicRegistration={handleSubmitPublicRegistration}
        />
      </>
    );
  }

  if (isAdminRoute && workspace.currentUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-violet-100 text-violet-700">B</div>
          <h1 className="text-xl font-bold text-slate-900">Super Admin access required</h1>
          <p className="mt-2 text-sm text-slate-500">Sign in with the configured B-Mart superuser account to open this dashboard.</p>
          <div className="mt-6 flex justify-center gap-3">
            <button onClick={() => { window.location.href = '/'; }} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700">Storefront</button>
            <button onClick={logout} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white">Sign out</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {dataError && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
          <span>{dataError}</span>
          <button
            onClick={refreshWorkspace}
            className="font-semibold underline cursor-pointer"
          >
            Refresh Data
          </button>
        </div>
      )}

      {workspace.currentUser.approvalStatus !== 'approved' && activePortal !== 'admin' && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 sm:px-6 py-3 text-sm text-amber-900">
          {workspace.currentUser.approvalStatus === 'rejected'
            ? 'Your partner application was not approved. Contact B-Mart support for details.'
            : 'Your partner account is created and awaiting B-Mart approval. Ordering will be enabled after approval.'}
        </div>
      )}

      {workspace.currentUser.role === 'admin' && (isAdminRoute || activePortal === 'admin') ? (
        <AdminPortal
          currentUser={workspace.currentUser}
          settings={workspace.settings}
          products={workspace.products}
          orders={workspace.orders}
          partners={workspace.partners}
          registrations={workspace.registrations}
          returns={workspace.returns}
          stockMovements={workspace.stockMovements}
          whatsappTemplates={workspace.whatsappTemplates}
          notificationLogs={workspace.notificationLogs}
          storeCards={workspace.storeCards}
          walletTransactions={workspace.walletTransactions}
          lang={lang}
          onChangeLang={handleChangeLang}
          onSwitchPortal={setActivePortal}
          onLogout={logout}
          onReviewRegistration={async (id, status, adminRemarks) => {
            await apiFetch(`/api/registrations/${id}/review`, {
              method: 'PATCH',
              body: JSON.stringify({ status, adminRemarks }),
            });
            await refreshWorkspace();
          }}
          onCreateProduct={async (payload) => {
            await apiFetch('/api/products', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onUpdatePricing={async (productId, payload) => {
            await apiFetch(`/api/products/${productId}/pricing`, {
              method: 'PATCH',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onAddVariant={async (productId, payload) => {
            await apiFetch(`/api/products/${productId}/variants`, {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onAdjustStock={async (payload) => {
            await apiFetch('/api/stock/adjust', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onUpdateFulfilment={async (orderId, payload) => {
            await apiFetch(`/api/orders/${orderId}/fulfilment`, {
              method: 'PATCH',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onVerifyReceipt={async (orderId, discrepancyNote) => {
            await apiFetch(`/api/orders/${orderId}/verify-receipt`, {
              method: 'POST',
              body: JSON.stringify({ discrepancyNote }),
            });
            await refreshWorkspace();
          }}
          onResolveReturn={async (returnId, status, adminResolutionNote) => {
            await apiFetch(`/api/returns/${returnId}/resolve`, {
              method: 'PATCH',
              body: JSON.stringify({ status, adminResolutionNote }),
            });
            await refreshWorkspace();
          }}
          onReviewCardTopUp={async (transactionId, status, remarks) => {
            await apiFetch(`/api/cards/topups/${transactionId}/review`, {
              method: 'PATCH',
              body: JSON.stringify({ status, remarks }),
            });
            await refreshWorkspace();
          }}
          onUpdateCardShipment={async (cardId, shipmentStatus, trackingNumber) => {
            await apiFetch(`/api/cards/${cardId}/shipment`, {
              method: 'PATCH',
              body: JSON.stringify({ shipmentStatus, trackingNumber }),
            });
            await refreshWorkspace();
          }}
          onAdjustCardBalance={async (cardId, amount, remarks) => {
            await apiFetch(`/api/cards/${cardId}/adjustments`, {
              method: 'POST',
              body: JSON.stringify({ amount, remarks }),
            });
            await refreshWorkspace();
          }}
          onCreateUser={async (payload) => {
            await apiFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(payload) });
            await refreshWorkspace();
          }}
          onUpdateUser={async (id, payload) => {
            await apiFetch(`/api/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
            await refreshWorkspace();
          }}
          onDeleteUsers={async (ids) => {
            const result = await apiFetch<{ deletedCount: number }>('/api/admin/users/bulk-delete', { method: 'POST', body: JSON.stringify({ ids }) });
            await refreshWorkspace();
            return result.deletedCount;
          }}
          onSaveSettings={async (payload) => {
            await apiFetch('/api/settings', {
              method: 'PUT',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onToggleTemplate={async (templateId, isActive) => {
            await apiFetch(`/api/whatsapp/templates/${templateId}`, {
              method: 'PATCH',
              body: JSON.stringify({ isActive }),
            });
            await refreshWorkspace();
          }}
          onSendTestWhatsapp={async (payload) => {
            await apiFetch('/api/whatsapp/send-test', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onOpenInvoice={(ord) => setInvoiceOrder(ord)}
        />
      ) : (
        <PartnerPortal
          portalRole={activePortal as any}
          currentUser={workspace.currentUser}
          settings={workspace.settings}
          products={workspace.products}
          orders={workspace.orders}
          myPartnerStock={
            workspace.myPartnerStock.length > 0
              ? workspace.myPartnerStock
              : workspace.allPartnerStock
          }
          returns={workspace.returns}
          storeCard={workspace.storeCard}
          walletTransactions={workspace.walletTransactions}
          lang={lang}
          onChangeLang={handleChangeLang}
          onSwitchPortal={setActivePortal}
          onLogout={logout}
          onPlaceOrder={async (payload) => {
            const created = await apiFetch<Order>('/api/orders', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
            const refreshed = await apiFetch<WorkspaceBootstrap>('/api/bootstrap');
            setWorkspace(refreshed);
            const fullOrd = refreshed.orders.find((o) => o.id === created.id);
            return fullOrd || { ...created, items: [] };
          }}
          onVerifyReceipt={async (orderId, discrepancyNote) => {
            await apiFetch(`/api/orders/${orderId}/verify-receipt`, {
              method: 'POST',
              body: JSON.stringify({ discrepancyNote }),
            });
            await refreshWorkspace();
          }}
          onRequestCancel={async (orderId, reason) => {
            await apiFetch(`/api/orders/${orderId}/cancel-request`, {
              method: 'POST',
              body: JSON.stringify({ reason }),
            });
            await refreshWorkspace();
          }}
          onSubmitReturn={async (payload) => {
            await apiFetch('/api/returns', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onApplyCard={async (deliveryAddress) => {
            const card = await apiFetch('/api/cards/apply', {
              method: 'POST',
              body: JSON.stringify({ deliveryAddress }),
            });
            await refreshWorkspace();
            return card;
          }}
          onRequestCardTopUp={async (payload) => {
            await apiFetch('/api/cards/topups', {
              method: 'POST',
              body: JSON.stringify(payload),
            });
            await refreshWorkspace();
          }}
          onOpenInvoice={(ord) => setInvoiceOrder(ord)}
        />
      )}

      <InvoiceModal
        order={invoiceOrder}
        settings={workspace.settings}
        onClose={() => setInvoiceOrder(null)}
      />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BMartWorkspace />
    </AuthProvider>
  );
}
