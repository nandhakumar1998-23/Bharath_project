import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  FileCheck2,
  Menu,
  ShieldCheck,
  Store,
  Truck,
  X,
} from 'lucide-react';
import { PlatformSettings, PortalRole, Product } from '../types.ts';
import { formatINR } from '../lib/i18n.ts';
import { BMartLogoMark } from './ProductArtwork.tsx';
import { StorefrontHome } from './StorefrontHome.tsx';

interface EntryAndRegistrationProps {
  products: Product[];
  settings: PlatformSettings;
  authError: string | null;
  onSelectPortalLogin: (preferredRole: PortalRole, email: string, password: string) => Promise<void>;
  onSubmitPublicRegistration: (payload: any) => Promise<{ applicationCode: string }>;
}

export function EntryAndRegistration({
  products,
  settings,
  authError,
  onSelectPortalLogin,
  onSubmitPublicRegistration,
}: EntryAndRegistrationProps) {
  const isAdminRoute = window.location.pathname.replace(/\/+$/, '') === '/admin';
  const [activeTab, setActiveTab] = useState<'home' | 'dealer_login' | 'retailer_login' | 'school_login' | 'college_login' | 'register'>(() => isAdminRoute ? 'dealer_login' : 'home');
  const [portalMenuOpen, setPortalMenuOpen] = useState(false);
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

  // 4-Step Registration Form (Screen 11)
  const [regStep, setRegStep] = useState<1 | 2 | 3 | 4>(1);
  const [submittingReg, setSubmittingReg] = useState(false);
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [regError, setRegError] = useState<string | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginSubmitting, setLoginSubmitting] = useState(false);

  const [regForm, setRegForm] = useState({
    accountType: 'dealer',
    businessName: '',
    ownerName: '',
    mobile: '',
    alternateMobile: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessType: 'Footwear & Cycles',
    gstin: '',
    businessAddress: '',
    deliveryAddress: '',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641002',
    gstDocUploaded: true,
    businessProofUploaded: true,
    ownerIdUploaded: true,
    shopPhotoUploaded: true,
  });

  const handleRegistrationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);
    setSubmittingReg(true);
    try {
      const res = await onSubmitPublicRegistration(regForm);
      setSubmittedCode(res.applicationCode);
    } catch (err: any) {
      setRegError(err?.message || 'Could not submit application.');
    } finally {
      setSubmittingReg(false);
    }
  };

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

          {/* Zone 1: Single-line Brand Wordmark (hidden on mobile — the
              side-menu drawer already shows the logo) */}
          <button
            onClick={() => setActiveTab('home')}
            className="hidden md:block text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <BMartLogoMark />
          </button>

          {/* Zone 2: 4 concise single-line text links */}
          {!isAdminRoute && <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              onClick={() => setActiveTab('home')}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'home' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''
              }`}
            >
              Wholesale Catalogue
            </button>
            <div className="relative">
              <button
                type="button"
                onClick={() => setPortalMenuOpen((open) => !open)}
                className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  ['dealer_login', 'retailer_login', 'school_login', 'college_login'].includes(activeTab)
                    ? 'text-emerald-900 font-semibold underline underline-offset-8'
                    : ''
                }`}
              >
                Partner Login ▾
              </button>
              {portalMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-44 rounded-xl border border-slate-200 bg-white shadow-lg z-40 py-1">
                  {[
                    { tab: 'dealer_login', label: 'Dealer Login' },
                    { tab: 'retailer_login', label: 'Retailer Login' },
                    { tab: 'school_login', label: 'School Login' },
                    { tab: 'college_login', label: 'College Login' },
                  ].map((option) => (
                    <button
                      key={option.tab}
                      type="button"
                      onClick={() => {
                        setActiveTab(option.tab as any);
                        setPortalMenuOpen(false);
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => {
                setSubmittedCode(null);
                setRegStep(1);
                setActiveTab('register');
              }}
              className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'register' ? 'text-emerald-900 font-semibold underline underline-offset-8' : ''
              }`}
            >
              Partner Registration
            </button>
          </nav>}

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              onClick={() => setActiveTab('dealer_login')}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isAdminRoute ? 'Super Admin Sign In' : 'Partner / Admin Sign In'}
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
            onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }}
            aria-label="B-Mart home"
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

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          {!isAdminRoute && (
            <>
              <button
                type="button"
                onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }}
                className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm cursor-pointer ${activeTab === 'home' ? 'bg-emerald-50 font-semibold text-emerald-900' : 'font-medium text-slate-700 hover:bg-slate-50'}`}
              >
                Wholesale Catalogue
              </button>

              <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Partner Login</p>
              {([
                ['dealer_login', 'Dealer Login'],
                ['retailer_login', 'Retailer Login'],
                ['school_login', 'School Login'],
                ['college_login', 'College Login'],
              ] as const).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => { setActiveTab(tab); setMobileMenuOpen(false); }}
                  className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm cursor-pointer ${activeTab === tab ? 'bg-emerald-50 font-semibold text-emerald-900' : 'font-medium text-slate-700 hover:bg-slate-50'}`}
                >
                  {label}
                </button>
              ))}

              <p className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">New Partner</p>
              <button
                type="button"
                onClick={() => { setSubmittedCode(null); setRegStep(1); setActiveTab('register'); setMobileMenuOpen(false); }}
                className={`flex w-full items-center rounded-lg px-3 py-3 text-left text-sm cursor-pointer ${activeTab === 'register' ? 'bg-emerald-50 font-semibold text-emerald-900' : 'font-medium text-slate-700 hover:bg-slate-50'}`}
              >
                Partner Registration
              </button>
            </>
          )}

          {isAdminRoute && (
            <button
              type="button"
              onClick={() => { setActiveTab('dealer_login'); setMobileMenuOpen(false); }}
              className="flex w-full items-center rounded-lg bg-emerald-50 px-3 py-3 text-left text-sm font-semibold text-emerald-900 cursor-pointer"
            >
              Super Admin Sign In
            </button>
          )}
        </nav>

        {!isAdminRoute && (
          <div className="border-t border-slate-200 p-4">
            <button
              type="button"
              onClick={() => { setActiveTab('dealer_login'); setMobileMenuOpen(false); }}
              className="w-full rounded-lg bg-emerald-800 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-900 cursor-pointer"
            >
              Partner / Admin Sign In
            </button>
          </div>
        )}
      </aside>

      <main className="flex-1">
        {activeTab === 'home' && (
          <StorefrontHome
            products={products}
            settings={settings}
            onLogin={() => setActiveTab('dealer_login')}
            onRegister={() => setActiveTab('register')}
          />
        )}

        {/* Screens 3 & 4: Dealer Login & Retailer Login */}
        {(activeTab === 'dealer_login' || activeTab === 'retailer_login' || activeTab === 'school_login' || activeTab === 'college_login') && (
          <section className="max-w-xl mx-auto px-4 py-8 sm:px-6 sm:py-12">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6">
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">
                  B-Mart Verified Partner Access · {activeTab === 'dealer_login' ? 'Wholesale Distributor' : activeTab === 'retailer_login' ? 'Retail Store' : activeTab === 'school_login' ? 'School' : 'College'}
                </p>
                <h1 className="font-display font-bold text-2xl text-slate-900">
                  {isAdminRoute ? 'Super Admin Login' : activeTab === 'dealer_login' ? 'Dealer Login' : activeTab === 'retailer_login' ? 'Retailer Login' : activeTab === 'school_login' ? 'School Login' : 'College Login'}
                </h1>
                <p className="text-xs text-slate-600">
                  {isAdminRoute
                    ? 'Sign in with your configured superuser email and password to manage B-Mart.'
                    : activeTab === 'dealer_login'
                    ? 'Sign in to browse wholesale cartons, check Coimbatore warehouse stock, and place bulk orders.'
                    : activeTab === 'retailer_login'
                    ? 'Sign in to order footwear sizes and cycle variants at direct B-Mart wholesale prices.'
                    : activeTab === 'school_login'
                    ? 'Sign in to order bags and supplies for your school at B-Mart wholesale prices.'
                    : 'Sign in to order bags and supplies for your college at B-Mart wholesale prices.'}
                </p>
              </div>

              {authError && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <form className="space-y-4" onSubmit={async (event) => {
                event.preventDefault();
                setLoginSubmitting(true);
                try { await onSelectPortalLogin(isAdminRoute ? 'admin' : activeTab === 'dealer_login' ? 'dealer' : activeTab === 'retailer_login' ? 'retailer' : activeTab === 'school_login' ? 'school' : 'college', loginEmail, loginPassword); }
                catch { /* authError is displayed above */ }
                finally { setLoginSubmitting(false); }
              }}>
                <label className="block text-xs font-semibold text-slate-700">Email address
                  <input required type="email" autoComplete="username" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" pattern="[^@\s]+@[^@\s]+\.[cC][oO][mM]$" title="Email must end with .com" placeholder="partner@store.com" />
                </label>
                <label className="block text-xs font-semibold text-slate-700">Password
                  <input required type="password" autoComplete="current-password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} className="mt-1 w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg" placeholder="Your password" />
                </label>
                <button type="submit" disabled={loginSubmitting} className="w-full flex items-center justify-center gap-2.5 py-3 px-4 text-sm font-semibold text-white bg-emerald-800 hover:bg-emerald-900 disabled:opacity-60 rounded-lg transition-colors cursor-pointer">
                  <ShieldCheck className="w-4 h-4" />{loginSubmitting ? 'Signing in…' : 'Sign in securely'}
                </button>
              </form>

                <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab(activeTab === 'dealer_login' ? 'retailer_login' : 'dealer_login')}
                    className="hover:text-slate-900 underline cursor-pointer"
                  >
                    Switch to {activeTab === 'dealer_login' ? 'Retailer Login' : 'Dealer Login'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('register')}
                    className="font-semibold text-emerald-800 hover:underline cursor-pointer"
                  >
                    Apply for Partner Account
                  </button>
                </div>
            </div>
          </section>
        )}

        {/* Screen 11: 4-Step Dealer / Retailer Registration Flow */}
        {activeTab === 'register' && (
          <section className="max-w-3xl mx-auto px-4 py-8 sm:px-6 sm:py-12">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">Company Review &amp; Onboarding</p>
                  <h1 className="font-display font-bold text-2xl text-slate-900 mt-0.5">
                    Dealer &amp; Retailer Registration Application
                  </h1>
                </div>
                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-slate-500">
                  <span className={regStep >= 1 ? 'font-bold text-emerald-800' : ''}>1. Business</span>
                  <span>→</span>
                  <span className={regStep >= 2 ? 'font-bold text-emerald-800' : ''}>2. Address</span>
                  <span>→</span>
                  <span className={regStep >= 3 ? 'font-bold text-emerald-800' : ''}>3. Docs</span>
                  <span>→</span>
                  <span className={regStep === 4 ? 'font-bold text-emerald-800' : ''}>4. Review</span>
                </div>
              </div>

              {submittedCode ? (
                <div className="py-8 text-center space-y-4">
                  <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
                  <h2 className="font-display font-bold text-xl text-slate-900">
                    Application Submitted for Company Verification
                  </h2>
                  <p className="text-sm text-slate-600 max-w-md mx-auto">
                    Application Reference:{' '}
                    <span className="font-mono font-bold text-slate-900">{submittedCode}</span>. B-Mart Admin will
                    verify your GSTIN / Shop documents and notify your WhatsApp number upon approval.
                  </p>
                  <div className="flex justify-center gap-3 pt-2">
                    <button
                      onClick={() => setActiveTab('home')}
                      className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Back to Home
                    </button>
                    <button
                      onClick={() => {
                        setActiveTab(regForm.accountType === 'dealer' ? 'dealer_login' : 'retailer_login');
                        setLoginEmail(regForm.email);
                      }}
                      className="px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                    >
                      Sign In to Track Status
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRegistrationSubmit} className="space-y-6">
                  {regError && (
                    <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
                      <span>{regError}</span>
                      {regError.includes('B-Mart superuser') && (
                        <button type="button" onClick={() => { setLoginEmail(regForm.email); setActiveTab('dealer_login'); }} className="shrink-0 font-semibold underline">
                          Sign in
                        </button>
                      )}
                    </div>
                  )}

                  {regStep === 1 && (
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-2">
                          Select Partner Account Type
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <button
                            type="button"
                            onClick={() => setRegForm({ ...regForm, accountType: 'dealer' })}
                            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                              regForm.accountType === 'dealer'
                                ? 'border-emerald-800 bg-emerald-50/50'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <p className="font-display font-bold text-sm text-slate-900">Dealer (Wholesale)</p>
                            <p className="text-xs text-slate-500 mt-0.5">Regional distribution &amp; bulk carton supply</p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setRegForm({ ...regForm, accountType: 'retailer' })}
                            className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                              regForm.accountType === 'retailer'
                                ? 'border-orange-600 bg-orange-50/50'
                                : 'border-slate-200 hover:border-slate-300'
                            }`}
                          >
                            <p className="font-display font-bold text-sm text-slate-900">Retailer (Shop)</p>
                            <p className="text-xs text-slate-500 mt-0.5">Footwear / cycle showroom replenishment</p>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Business / Trade Name *</label>
                          <input
                            required
                            value={regForm.businessName}
                            onChange={(e) => setRegForm({ ...regForm, businessName: e.target.value })}
                            placeholder="e.g. Sri Balaji Stores"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Create Password *</label>
                          <input required minLength={8} type="password" autoComplete="new-password" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} placeholder="At least 8 characters" className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm Password *</label>
                          <input required minLength={8} type="password" autoComplete="new-password" value={regForm.confirmPassword} onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })} placeholder="Enter password again" className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg" />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Product Category Focus *</label>
                          <select
                            value={regForm.businessType}
                            onChange={(e) => setRegForm({ ...regForm, businessType: e.target.value })}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="Footwear & Cycles">Footwear &amp; Cycles</option>
                            <option value="Footwear">Footwear Only</option>
                            <option value="Cycles">Cycles &amp; Spares Only</option>
                            <option value="Bags">Bags Only</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">GSTIN (Optional for Unregistered)</label>
                          <input
                            value={regForm.gstin}
                            onChange={(e) => setRegForm({ ...regForm, gstin: e.target.value.toUpperCase() })}
                            placeholder="33ABCDE1234F1Z5"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Business Email *</label>
                          <input
                            required
                            type="email"
                            value={regForm.email}
                            onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                            pattern="[^@\s]+@[^@\s]+\.[cC][oO][mM]$" title="Email must end with .com"
                            placeholder="partner@store.com"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                      </div>

                      <div className="flex justify-end pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (!regForm.businessName || !regForm.email || !regForm.password || !regForm.confirmPassword) {
                              setRegError('Please enter Business Name, Email, and both password fields.');
                              return;
                            }
                            if (!/^[^\s@]+@[^\s@]+\.com$/i.test(regForm.email.trim())) {
                              setRegError('Email must end with .com (for example partner@store.com).');
                              return;
                            }
                            if (regForm.password !== regForm.confirmPassword) {
                              setRegError('Passwords do not match.');
                              return;
                            }
                            setRegError(null);
                            setRegStep(2);
                          }}
                          className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                        >
                          Next: Owner &amp; Address →
                        </button>
                      </div>
                    </div>
                  )}

                  {regStep === 2 && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Proprietor / Owner Name *</label>
                          <input
                            required
                            value={regForm.ownerName}
                            onChange={(e) => setRegForm({ ...regForm, ownerName: e.target.value })}
                            placeholder="e.g. Ramesh Kumar"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">Primary WhatsApp / Mobile *</label>
                          <input
                            required
                            value={regForm.mobile}
                            onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })}
                            placeholder="+91 98765 43210"
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Registered Shop / Godown Address *</label>
                        <input
                          required
                          value={regForm.businessAddress}
                          onChange={(e) =>
                            setRegForm({
                              ...regForm,
                              businessAddress: e.target.value,
                              deliveryAddress: regForm.deliveryAddress || e.target.value,
                            })
                          }
                          placeholder="Door No, Street, Area"
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Freight Delivery Unloading Address *</label>
                        <input
                          required
                          value={regForm.deliveryAddress}
                          onChange={(e) => setRegForm({ ...regForm, deliveryAddress: e.target.value })}
                          placeholder="Unloading godown / shop address"
                          className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                          <input
                            required
                            value={regForm.city}
                            onChange={(e) => setRegForm({ ...regForm, city: e.target.value })}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                          <input
                            required
                            value={regForm.state}
                            onChange={(e) => setRegForm({ ...regForm, state: e.target.value })}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code *</label>
                          <input
                            required
                            value={regForm.pincode}
                            onChange={(e) => setRegForm({ ...regForm, pincode: e.target.value })}
                            className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg font-mono"
                          />
                        </div>
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => setRegStep(1)}
                          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!regForm.ownerName || !regForm.mobile || !regForm.businessAddress) {
                              setRegError('Please complete Owner Name, Mobile, and Business Address.');
                              return;
                            }
                            setRegError(null);
                            setRegStep(3);
                          }}
                          className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                        >
                          Next: Verification Documents →
                        </button>
                      </div>
                    </div>
                  )}

                  {regStep === 3 && (
                    <div className="space-y-4">
                      <p className="text-xs text-slate-600">
                        Confirm business verification documents enclosed for B-Mart compliance review:
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {[
                          { key: 'gstDocUploaded', label: 'GST Certificate / MSME Udyam' },
                          { key: 'businessProofUploaded', label: 'Shop & Establishment License' },
                          { key: 'ownerIdUploaded', label: 'Proprietor PAN / Aadhaar KYC' },
                          { key: 'shopPhotoUploaded', label: 'Storefront / Nameboard Photograph' },
                        ].map((doc) => {
                          const checked = (regForm as any)[doc.key];
                          return (
                            <label
                              key={doc.key}
                              className="flex items-center justify-between p-3.5 border border-slate-200 rounded-xl cursor-pointer hover:bg-slate-50"
                            >
                              <div className="flex items-center gap-2.5">
                                <FileCheck2 className="w-4 h-4 text-emerald-700" />
                                <span className="text-xs font-medium text-slate-800">{doc.label}</span>
                              </div>
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) => setRegForm({ ...regForm, [doc.key]: e.target.checked })}
                                className="rounded text-emerald-800"
                              />
                            </label>
                          );
                        })}
                      </div>

                      <div className="flex justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => setRegStep(2)}
                          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="button"
                          onClick={() => setRegStep(4)}
                          className="px-5 py-2.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg cursor-pointer"
                        >
                          Next: Review Application →
                        </button>
                      </div>
                    </div>
                  )}

                  {regStep === 4 && (
                    <div className="space-y-5">
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div>
                          <p className="text-slate-500">Account Role &amp; Trade Name</p>
                          <p className="font-semibold text-slate-900 mt-0.5">
                            {regForm.accountType.toUpperCase()} · {regForm.businessName}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Owner &amp; Mobile</p>
                          <p className="font-semibold text-slate-900 mt-0.5 font-mono tabular-nums">
                            {regForm.ownerName} · {regForm.mobile}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">Category &amp; GSTIN</p>
                          <p className="font-semibold text-slate-900 mt-0.5 font-mono">
                            {regForm.businessType} · {regForm.gstin || 'Unregistered'}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-500">City &amp; Delivery Location</p>
                          <p className="font-semibold text-slate-900 mt-0.5">
                            {regForm.city}, {regForm.state} - {regForm.pincode}
                          </p>
                        </div>
                      </div>

                      <div className="flex justify-between items-center">
                        <button
                          type="button"
                          onClick={() => setRegStep(3)}
                          className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                        >
                          ← Back
                        </button>
                        <button
                          type="submit"
                          disabled={submittingReg}
                          className="px-6 py-2.5 text-xs font-semibold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 rounded-lg cursor-pointer"
                        >
                          {submittingReg ? 'Submitting Application...' : 'Submit Partner Registration'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Truck className="w-4 h-4 text-emerald-800" />
            <span>
              {settings.companyLegalName} · GSTIN {settings.companyGstin} · Coimbatore, Tamil Nadu
            </span>
          </div>
          <span>Wholesale B2B Platform for Approved Dealers &amp; Retailers Only</span>
        </div>
      </footer>
    </div>
  );
}
