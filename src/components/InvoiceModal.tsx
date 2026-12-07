import React from 'react';
import { Printer, X } from 'lucide-react';
import { Order, PlatformSettings } from '../types.ts';
import { amountToIndianWords, formatINR } from '../lib/i18n.ts';
import { BMartLogoMark } from './ProductArtwork.tsx';

interface InvoiceModalProps {
  order: Order | null;
  settings: PlatformSettings;
  onClose: () => void;
}

export function InvoiceModal({ order, settings, onClose }: InvoiceModalProps) {
  if (!order) return null;

  const isGst = order.billingType === 'GST';
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full shadow-xl overflow-hidden my-8">
        {/* Modal Toolbar */}
        <div className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6 bg-slate-50 border-b border-slate-200">
          <div>
            <h3 className="font-display font-bold text-slate-900 text-base">
              {isGst ? 'GST Tax Invoice (B2B Wholesale)' : 'Wholesale Bill of Supply (Unregistered)'}
            </h3>
            <p className="text-xs text-slate-500 tabular-nums">
              {order.invoiceNumber} · Order {order.orderNumber} · {order.paymentStatus.toUpperCase()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/60 transition-colors cursor-pointer"
              aria-label="Close invoice preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="p-4 sm:p-8 space-y-6 text-sm text-slate-800">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
            <div className="space-y-1.5">
              <BMartLogoMark />
              <p className="font-semibold text-slate-900 pt-1">{settings.companyLegalName}</p>
              <p className="text-xs text-slate-600 max-w-sm">{settings.companyAddress}</p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                GSTIN: {settings.companyGstin} · Phone: {settings.companyPhone}
              </p>
            </div>

            <div className="sm:text-right space-y-1">
              <p className="font-display font-bold text-lg text-emerald-900">
                {isGst ? 'TAX INVOICE' : 'BILL OF SUPPLY'}
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Invoice No: <span className="font-semibold text-slate-900">{order.invoiceNumber}</span>
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Order Ref: <span className="font-semibold text-slate-900">{order.orderNumber}</span>
              </p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Date: {new Date(order.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
              <p className="text-xs text-slate-600">Place of Supply: Tamil Nadu (33)</p>
            </div>
          </div>

          {/* Buyer & Fulfilment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500">
                Billed &amp; Shipped To ({order.buyerRole === 'dealer' ? 'Authorized Dealer' : 'Registered Retailer'})
              </p>
              <p className="font-semibold text-slate-900 text-base">{order.buyerBusinessName}</p>
              <p className="text-xs text-slate-600">{order.deliveryAddress}</p>
              <p className="text-xs text-slate-600 font-mono tabular-nums">
                Contact: {order.contactPhone}
                {order.buyerGstin ? ` · Buyer GSTIN: ${order.buyerGstin}` : ' · Unregistered Buyer'}
              </p>
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-xs font-semibold text-slate-500">Payment &amp; Dispatch Summary</p>
              <p className="text-xs text-slate-700">
                Payment Mode: <span className="font-semibold text-slate-900">{order.paymentMethod}</span> · Status:{' '}
                <span className="font-semibold text-slate-900">{order.paymentStatus.toUpperCase()}</span>
              </p>
              {order.paymentReference && (
                <p className="text-xs text-slate-600 font-mono tabular-nums">Ref: {order.paymentReference}</p>
              )}
              {order.cardAmount > 0 && (
                <p className="text-xs font-semibold text-violet-700">B-Mart Card debit: {formatINR(order.cardAmount)}</p>
              )}
              <p className="text-xs text-slate-700">
                Fulfilment Status: <span className="font-semibold text-slate-900">{order.orderStatus}</span>
              </p>
              {order.trackingNumber && (
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  Tracking: {order.trackingNumber} {order.dispatchVehicle ? `(${order.dispatchVehicle})` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Line Items Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 px-3">Product Description</th>
                  <th className="py-2.5 px-3">HSN</th>
                  <th className="py-2.5 px-3">Size / Variant</th>
                  <th className="py-2.5 px-3 text-right">Qty</th>
                  <th className="py-2.5 px-3 text-right">Wholesale Rate</th>
                  {isGst && <th className="py-2.5 px-3 text-right">GST %</th>}
                  <th className="py-2.5 pl-3 text-right">Taxable Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {order.items.map((item, idx) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-3 font-mono tabular-nums text-slate-500">{idx + 1}</td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-slate-900">{item.productName}</p>
                      <p className="text-slate-500 font-mono tabular-nums">{item.sku}</p>
                    </td>
                    <td className="py-3 px-3 font-mono tabular-nums text-slate-600">{item.hsnCode}</td>
                    <td className="py-3 px-3 text-slate-700">{item.variantLabel}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium">{item.quantity}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{formatINR(item.unitPrice)}</td>
                    {isGst && (
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-600">
                        {item.gstRate}%
                      </td>
                    )}
                    <td className="py-3 pl-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatINR(item.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals & Amount in Words */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 pt-4 border-t border-slate-200">
            <div className="sm:col-span-7 space-y-2">
              <p className="text-xs text-slate-500">
                Total Quantity: <span className="font-semibold text-slate-900 tabular-nums">{order.totalQuantity} units</span> across{' '}
                <span className="font-semibold text-slate-900 tabular-nums">{order.totalItems} line items</span>
              </p>
              <p className="text-xs font-medium text-slate-800">
                Amount in Words: <span className="font-semibold">{amountToIndianWords(order.grandTotal)}</span>
              </p>
              <div className="pt-2 text-[11px] text-slate-500 space-y-1">
                <p>1. Goods once sold are eligible for return only against verified manufacturing defect or transit damage.</p>
                <p>2. Billing follows applicable Indian GST law. Non-GST bills apply strictly to eligible exempt/unregistered supplies.</p>
                <p>3. Subject to Coimbatore, Tamil Nadu jurisdiction.</p>
              </div>
            </div>

            <div className="sm:col-span-5 bg-slate-50 rounded-lg p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Taxable Subtotal</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">{formatINR(order.subTotal)}</span>
              </div>
              {isGst && (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-600">CGST (Intra-State Share)</span>
                    <span className="font-mono tabular-nums text-slate-800">₹{Number(order.cgstAmount).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-600">SGST (Intra-State Share)</span>
                    <span className="font-mono tabular-nums text-slate-800">₹{Number(order.sgstAmount).toFixed(2)}</span>
                  </div>
                </>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Freight &amp; Delivery</span>
                <span className="font-mono tabular-nums text-slate-800">
                  {order.deliveryCharge === 0 ? 'FREE' : formatINR(order.deliveryCharge)}
                </span>
              </div>
              <div className="flex justify-between pt-2.5 border-t border-slate-200 text-sm font-bold text-emerald-900">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">{formatINR(order.grandTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-end justify-between pt-6 border-t border-slate-100 text-xs text-slate-500">
            <span>Computer-generated B-Mart wholesale invoice.</span>
            <div className="text-right">
              <p className="font-semibold text-slate-800">For {settings.companyLegalName}</p>
              <p className="pt-4 text-[11px]">Authorized Signatory</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
