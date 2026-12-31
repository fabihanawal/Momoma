import React from 'react';
import { Printer, X } from 'lucide-react';
import { CONTACT, formatNum, formatTaka } from '../../lib/i18n';
import type { Lang, Order } from '../../types';

interface InvoiceModalProps {
  order: Order | null;
  lang: Lang;
  onClose: () => void;
}

export function InvoiceModal({ order, lang, onClose }: InvoiceModalProps) {
  if (!order) return null;

  const due = Math.max(
    0,
    order.paymentStatus === 'paid' || order.status === 'Delivered'
      ? 0
      : order.total - (order.paidAmount || 0)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B2239]/60 backdrop-blur-[2px] print:hidden"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[10px] bg-white p-6 shadow-2xl sm:p-8 print:max-h-none print:rounded-none print:shadow-none">
        <div className="mb-6 flex items-center justify-between border-b border-[#E2E8F0] pb-4">
          <div>
            <h2 className="text-[22px] font-bold text-[#0B2239]">
              {CONTACT.brandBn}
            </h2>
            <p className="text-[13px] text-slate-500">
              {CONTACT.addressBn} · {CONTACT.phoneDisplayEn}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[12px] font-semibold text-slate-500">
              {lang === 'bn' ? 'ক্যাশ মেমো / ইনভয়েস' : 'INVOICE'}
            </p>
            <p className="font-latin text-[16px] font-bold text-[#0A7B5C]">
              #{order.orderNumber}
            </p>
            <p className="font-latin text-[12px] text-slate-500">
              {order.saleDate || new Date().toISOString().slice(0, 10)}
            </p>
          </div>
        </div>

        <div className="mb-6 grid grid-cols-1 gap-4 rounded-[6px] bg-[#F8FAFC] p-4 text-[13px] sm:grid-cols-2">
          <div>
            <p className="font-semibold text-slate-500">
              {lang === 'bn' ? 'গ্রাহকের তথ্য:' : 'Bill To:'}
            </p>
            <p className="mt-1 font-bold text-[#0B2239]">{order.customerName}</p>
            <p className="font-latin text-slate-700">{order.customerPhone}</p>
            <p className="text-slate-600">
              {order.address}
              {order.district ? `, ${order.district}` : ''}
            </p>
          </div>
          <div className="sm:text-right">
            <p className="font-semibold text-slate-500">
              {lang === 'bn' ? 'পেমেন্ট তথ্য:' : 'Payment Info:'}
            </p>
            <p className="mt-1 font-semibold uppercase text-[#0B2239]">
              {order.paymentMethod}
            </p>
            {order.trxId && (
              <p className="font-latin text-slate-600">TrxID: {order.trxId}</p>
            )}
            <p className="font-semibold text-[#0A7B5C]">
              {due === 0
                ? lang === 'bn'
                  ? 'পরিশোধিত (Paid)'
                  : 'Paid'
                : lang === 'bn'
                  ? `বকেয়া: ${formatTaka(due, 'bn')}`
                  : `Due: ${formatTaka(due, 'en')}`}
            </p>
          </div>
        </div>

        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-[#E2E8F0] text-[12px] font-semibold text-slate-600">
            <tr>
              <th className="py-2">{lang === 'bn' ? 'বই / প্যাকেজ' : 'Item'}</th>
              <th className="py-2 text-center">{lang === 'bn' ? 'পরিমাণ' : 'Qty'}</th>
              <th className="py-2 text-right">{lang === 'bn' ? 'দর' : 'Rate'}</th>
              <th className="py-2 text-right">{lang === 'bn' ? 'মোট' : 'Total'}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {order.items.map((item, idx) => (
              <tr key={idx}>
                <td className="py-2.5 font-medium text-[#0F172A]">
                  {lang === 'bn' ? item.titleBn : item.titleEn}
                </td>
                <td className="tabular-nums py-2.5 text-center">{formatNum(item.qty, lang)}</td>
                <td className="tabular-nums py-2.5 text-right">{formatTaka(item.price, lang)}</td>
                <td className="tabular-nums py-2.5 text-right font-semibold">
                  {formatTaka(item.price * item.qty, lang)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="ml-auto mt-5 max-w-xs space-y-1.5 border-t border-[#E2E8F0] pt-3 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-slate-600">{lang === 'bn' ? 'সাবটোটাল' : 'Subtotal'}</dt>
            <dd className="tabular-nums font-semibold">{formatTaka(order.subtotal, lang)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-slate-600">{lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery'}</dt>
            <dd className="tabular-nums font-semibold">{formatTaka(order.deliveryFee, lang)}</dd>
          </div>
          {(order.discount || 0) > 0 && (
            <div className="flex justify-between text-[#E67E22]">
              <dt>{lang === 'bn' ? 'বিশেষ ছাড়' : 'Discount'}</dt>
              <dd className="tabular-nums font-semibold">-{formatTaka(order.discount || 0, lang)}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-slate-200 pt-2 text-[16px] font-bold text-[#0B2239]">
            <dt>{lang === 'bn' ? 'সর্বমোট' : 'Total'}</dt>
            <dd className="tabular-nums text-[#0A7B5C]">{formatTaka(order.total, lang)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold text-slate-700"
          >
            <X className="h-4 w-4" />
            <span>{lang === 'bn' ? 'বন্ধ করুন' : 'Close'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0B2239] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#133252]"
          >
            <Printer className="h-4 w-4" />
            <span>{lang === 'bn' ? 'প্রিন্ট / PDF' : 'Print Invoice'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
