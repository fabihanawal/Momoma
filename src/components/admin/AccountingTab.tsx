import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  Banknote,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { formatNum, formatTaka } from '../../lib/i18n';
import type {
  Book,
  Expense,
  ExpenseCategory,
  ExpensePaymentMethod,
  Lang,
  Order,
} from '../../types';

interface AccountingTabProps {
  lang: Lang;
  orders: Order[];
  expenses: Expense[];
  books: Book[];
  onRefreshExpenses: () => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const EXPENSE_CATEGORIES: { id: ExpenseCategory; bn: string; en: string }[] = [
  { id: 'printing', bn: 'ছাপা ও কাগজ খরচ', en: 'Printing & Paper' },
  { id: 'packaging', bn: 'প্যাকেজিং ও বাঁধাই', en: 'Packaging & Binding' },
  { id: 'courier', bn: 'কুরিয়ার ও ডেলিভারি', en: 'Courier & Delivery' },
  { id: 'marketing', bn: 'বিজ্ঞাপন ও প্রচার', en: 'Marketing & Ads' },
  { id: 'salary', bn: 'বেতন ও সম্মানি', en: 'Salaries & Honorarium' },
  { id: 'other', bn: 'অন্যান্য খরচ', en: 'Other Expenses' },
];

const PAYMENT_METHODS: { id: ExpensePaymentMethod; bn: string; en: string }[] = [
  { id: 'cash', bn: 'নগদ (Cash)', en: 'Cash' },
  { id: 'bkash', bn: 'বিকাশ', en: 'bKash' },
  { id: 'nagad', bn: 'নগদ (Nagad)', en: 'Nagad' },
  { id: 'bank', bn: 'ব্যাংক', en: 'Bank' },
];

const EMPTY_EXPENSE = {
  id: '',
  title: '',
  category: 'printing' as ExpenseCategory,
  amount: 0,
  paymentMethod: 'cash' as ExpensePaymentMethod,
  expenseDate: new Date().toISOString().slice(0, 10),
  notes: '',
};

export function AccountingTab({
  lang,
  orders,
  expenses,
  books,
  onRefreshExpenses,
  onToast,
}: AccountingTabProps) {
  const [period, setPeriod] = useState<'all' | 'month' | 'today'>('all');
  const [editing, setEditing] = useState<typeof EMPTY_EXPENSE | null>(null);
  const [saving, setSaving] = useState(false);

  const todayStr = new Date().toISOString().slice(0, 10);
  const monthPrefix = todayStr.slice(0, 7);

  const matchesPeriod = (dateStr?: string) => {
    if (period === 'all') return true;
    const d = dateStr || '';
    if (period === 'today') return d.startsWith(todayStr);
    if (period === 'month') return d.startsWith(monthPrefix);
    return true;
  };

  const activeOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status !== 'Cancelled' && matchesPeriod(o.saleDate || todayStr)
      ),
    [orders, period]
  );

  const activeExpenses = useMemo(
    () => expenses.filter((e) => matchesPeriod(e.expenseDate)),
    [expenses, period]
  );

  const summary = useMemo(() => {
    const grossSales = activeOrders.reduce((s, o) => s + (o.total || 0), 0);
    const totalDelivery = activeOrders.reduce((s, o) => s + (o.deliveryFee || 0), 0);
    const totalDiscount = activeOrders.reduce((s, o) => s + (o.discount || 0), 0);
    const collected = activeOrders.reduce((s, o) => {
      if (o.paymentStatus === 'paid' || o.status === 'Delivered') {
        return s + (o.total || 0);
      }
      return s + (o.paidAmount || 0);
    }, 0);
    const due = Math.max(0, grossSales - collected);
    const totalBooksSold = activeOrders.reduce(
      (s, o) => s + o.items.reduce((is, item) => is + (item.qty || 0), 0),
      0
    );
    const totalExpense = activeExpenses.reduce((s, e) => s + (e.amount || 0), 0);
    const netProfit = collected - totalExpense;
    const projectedProfit = grossSales - totalExpense;

    const categoryTotals: Record<ExpenseCategory, number> = {
      printing: 0,
      courier: 0,
      marketing: 0,
      packaging: 0,
      salary: 0,
      other: 0,
    };
    activeExpenses.forEach((e) => {
      categoryTotals[e.category] = (categoryTotals[e.category] || 0) + e.amount;
    });

    const inventoryValue = books.reduce(
      (s, b) => s + (b.stockQty || 0) * (b.costPrice || b.price || 0),
      0
    );

    return {
      grossSales,
      totalDelivery,
      totalDiscount,
      collected,
      due,
      totalBooksSold,
      totalExpense,
      netProfit,
      projectedProfit,
      categoryTotals,
      inventoryValue,
    };
  }, [activeOrders, activeExpenses, books]);

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.title.trim() || Number(editing.amount) <= 0) return;
    setSaving(true);
    try {
      const safeId = (
        editing.id.trim() || `exp-${Date.now().toString(36)}`
      ).replace(/[^a-zA-Z0-9_-]/g, '-');
      const payload = {
        title: editing.title.trim().slice(0, 200),
        category: editing.category,
        amount: Math.max(1, Number(editing.amount)),
        paymentMethod: editing.paymentMethod,
        expenseDate: editing.expenseDate || todayStr,
        notes: editing.notes.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      };

      if (editing.id) {
        await updateDoc(doc(db, 'expenses', safeId), payload);
      } else {
        await setDoc(doc(db, 'expenses', safeId), {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      await onRefreshExpenses();
      setEditing(null);
      onToast(
        lang === 'bn' ? 'খরচের হিসাব সংরক্ষিত হয়েছে' : 'Expense entry saved',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'expenses');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'expenses', id));
      await onRefreshExpenses();
      onToast(lang === 'bn' ? 'খরচ মুছে ফেলা হয়েছে' : 'Expense deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `expenses/${id}`);
    }
  };

  const handleExportCsv = () => {
    const header = ['Type', 'Date', 'Ref / Order#', 'Title / Customer', 'Category / Method', 'Income (BDT)', 'Expense (BDT)', 'Status'];
    const rows: string[][] = [];

    activeOrders.forEach((o) => {
      rows.push([
        'Sale',
        o.saleDate || '',
        o.orderNumber,
        o.customerName.replace(/,/g, ' '),
        o.paymentMethod.toUpperCase(),
        String(o.total),
        '0',
        o.paymentStatus || o.status,
      ]);
    });

    activeExpenses.forEach((ex) => {
      rows.push([
        'Expense',
        ex.expenseDate,
        ex.id,
        ex.title.replace(/,/g, ' '),
        ex.category,
        '0',
        String(ex.amount),
        ex.paymentMethod,
      ]);
    });

    rows.push(['', '', '', 'TOTAL', '', String(summary.grossSales), String(summary.totalExpense), `Net: ${summary.projectedProfit}`]);

    const csv = [header.join(','), ...rows.map((r) => r.map((c) => `"${c}"`).join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `momma-accounts-${period}-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onToast(lang === 'bn' ? 'হিসাব CSV ডাউনলোড হয়েছে' : 'Accounting CSV downloaded', 'success');
  };

  return (
    <div className="space-y-6">
      {/* Header & Period Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'বই বিক্রয় ও হিসাব-নিকাশ' : 'Sales & Expense Accounting'}
          </h2>
          <p className="text-[13px] text-slate-500">
            {lang === 'bn'
              ? 'মোট বিক্রয়, নগদ আদায়, বকেয়া, খরচ ও নিট লাভের পূর্ণাঙ্গ হিসাব'
              : 'Track revenue, collections, due amounts, expenses, and net profit'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-[6px] border border-[#E2E8F0] bg-white p-0.5 text-[12px] font-semibold">
            {[
              { id: 'all', bn: 'সব সময়', en: 'All Time' },
              { id: 'month', bn: 'চলতি মাস', en: 'This Month' },
              { id: 'today', bn: 'আজ', en: 'Today' },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id as 'all' | 'month' | 'today')}
                className={`rounded-[4px] px-3 py-1.5 transition-colors whitespace-nowrap ${
                  period === p.id ? 'bg-[#0A7B5C] text-white' : 'text-slate-600 hover:text-[#0B2239]'
                }`}
              >
                {p[lang]}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0B2239] hover:border-[#0A7B5C] whitespace-nowrap"
          >
            <Download className="h-4 w-4 text-[#0A7B5C]" />
            <span>{lang === 'bn' ? 'CSV ডাউনলোড' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* KPI Financial Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12px] font-semibold sm:text-[13px]">
              {lang === 'bn' ? 'মোট বিক্রয় (অর্ডার)' : 'Gross Sales'}
            </span>
            <TrendingUp className="h-4 w-4 text-[#0A7B5C]" />
          </div>
          <p className="tabular-nums mt-2 text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
            {formatTaka(summary.grossSales, lang)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {lang === 'bn'
              ? `${formatNum(summary.totalBooksSold, 'bn')} কপি · ${formatNum(activeOrders.length, 'bn')} অর্ডার`
              : `${summary.totalBooksSold} items · ${activeOrders.length} orders`}
          </p>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12px] font-semibold sm:text-[13px]">
              {lang === 'bn' ? 'নগদ আদায় / বকেয়া' : 'Collected / Due'}
            </span>
            <Banknote className="h-4 w-4 text-[#0A7B5C]" />
          </div>
          <p className="tabular-nums mt-2 text-[22px] font-bold text-[#0A7B5C] sm:text-[26px]">
            {formatTaka(summary.collected, lang)}
          </p>
          <p className="tabular-nums mt-1 text-[12px] font-medium text-[#E67E22]">
            {lang === 'bn'
              ? `বকেয়া: ${formatTaka(summary.due, 'bn')}`
              : `Due: ${formatTaka(summary.due, 'en')}`}
          </p>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-[12px] font-semibold sm:text-[13px]">
              {lang === 'bn' ? 'মোট খরচ' : 'Total Expenses'}
            </span>
            <TrendingDown className="h-4 w-4 text-red-600" />
          </div>
          <p className="tabular-nums mt-2 text-[22px] font-bold text-red-600 sm:text-[26px]">
            {formatTaka(summary.totalExpense, lang)}
          </p>
          <p className="mt-1 text-[12px] text-slate-500">
            {lang === 'bn'
              ? `${formatNum(activeExpenses.length, 'bn')}টি খরচের এন্ট্রি`
              : `${activeExpenses.length} expense entries`}
          </p>
        </div>

        <div className="rounded-[8px] border border-[#E2E8F0] bg-[#0B2239] p-4 text-white sm:p-5">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-[12px] font-semibold sm:text-[13px]">
              {lang === 'bn' ? 'সম্ভাব্য নিট লাভ' : 'Net Balance'}
            </span>
            <Wallet className="h-4 w-4 text-[#E67E22]" />
          </div>
          <p
            className={`tabular-nums mt-2 text-[22px] font-bold sm:text-[26px] ${
              summary.projectedProfit >= 0 ? 'text-[#4ADE80]' : 'text-red-300'
            }`}
          >
            {formatTaka(summary.projectedProfit, lang)}
          </p>
          <p className="tabular-nums mt-1 text-[12px] text-slate-300">
            {lang === 'bn'
              ? `আদায়কৃত লাভ: ${formatTaka(summary.netProfit, 'bn')}`
              : `Cash Net: ${formatTaka(summary.netProfit, 'en')}`}
          </p>
        </div>
      </div>

      {/* Category Expense Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 lg:col-span-4">
          <h3 className="mb-4 text-[15px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'খাতভিত্তিক খরচের সারাংশ' : 'Expense Breakdown'}
          </h3>
          <div className="space-y-3">
            {EXPENSE_CATEGORIES.map((cat) => {
              const amt = summary.categoryTotals[cat.id] || 0;
              const pct =
                summary.totalExpense > 0 ? Math.round((amt / summary.totalExpense) * 100) : 0;
              return (
                <div key={cat.id}>
                  <div className="mb-1 flex justify-between text-[13px]">
                    <span className="text-slate-700">{cat[lang]}</span>
                    <span className="tabular-nums font-semibold text-[#0B2239]">
                      {formatTaka(amt, lang)}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0A7B5C] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-[13px] text-slate-600">
            <div className="flex justify-between">
              <span>{lang === 'bn' ? 'মোট ডেলিভারি চার্জ:' : 'Total Delivery Fees:'}</span>
              <span className="tabular-nums font-semibold text-[#0B2239]">
                {formatTaka(summary.totalDelivery, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>{lang === 'bn' ? 'মোট ছাড় (ডিসকাউন্ট):' : 'Total Discounts:'}</span>
              <span className="tabular-nums font-semibold text-[#0B2239]">
                {formatTaka(summary.totalDiscount, lang)}
              </span>
            </div>
            {summary.inventoryValue > 0 && (
              <div className="flex justify-between">
                <span>{lang === 'bn' ? 'স্টক ইনভেন্টরি মূল্য:' : 'Stock Value:'}</span>
                <span className="tabular-nums font-semibold text-[#0A7B5C]">
                  {formatTaka(summary.inventoryValue, lang)}
                </span>
              </div>
            )}
          </div>
        </section>

        {/* Expense Ledger CRUD */}
        <section className="space-y-4 rounded-[8px] border border-[#E2E8F0] bg-white p-5 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-[16px] font-bold text-[#0B2239]">
              {lang === 'bn' ? 'খরচের খাতা (Expense Ledger)' : 'Expense Ledger'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing({ ...EMPTY_EXPENSE })}
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
            >
              <Plus className="h-4 w-4" />
              <span>{lang === 'bn' ? 'নতুন খরচ যোগ করুন' : 'Add Expense'}</span>
            </button>
          </div>

          {editing && (
            <form
              onSubmit={handleSaveExpense}
              className="rounded-[6px] border border-[#0A7B5C]/30 bg-[#F8FAFC] p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder={lang === 'bn' ? 'খরচের বিবরণ (যেমন: কাগজ ক্রয়) *' : 'Expense title *'}
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px] sm:col-span-2"
                />
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing({ ...editing, category: e.target.value as ExpenseCategory })
                  }
                  className="h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px]"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.bn}
                    </option>
                  ))}
                </select>
                <input
                  required
                  type="number"
                  min={1}
                  placeholder={lang === 'bn' ? 'টাকার পরিমাণ (৳) *' : 'Amount (BDT) *'}
                  value={editing.amount || ''}
                  onChange={(e) => setEditing({ ...editing, amount: Number(e.target.value) })}
                  className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px]"
                />
                <select
                  value={editing.paymentMethod}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      paymentMethod: e.target.value as ExpensePaymentMethod,
                    })
                  }
                  className="h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px]"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.bn}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  required
                  value={editing.expenseDate}
                  onChange={(e) => setEditing({ ...editing, expenseDate: e.target.value })}
                  className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px]"
                />
                <input
                  placeholder={lang === 'bn' ? 'নোট বা রসিদ নম্বর (ঐচ্ছিক)' : 'Notes / Receipt #'}
                  value={editing.notes}
                  onChange={(e) => setEditing({ ...editing, notes: e.target.value })}
                  className="h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px] sm:col-span-2"
                />
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-[6px] border border-[#E2E8F0] bg-white px-4 py-1.5 text-[13px] font-semibold"
                >
                  {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-[6px] bg-[#0A7B5C] px-4 py-1.5 text-[13px] font-semibold text-white"
                >
                  {saving ? '...' : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Expense'}
                </button>
              </div>
            </form>
          )}

          {activeExpenses.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-slate-500">
              {lang === 'bn'
                ? 'এই সময়ে কোনো খরচের এন্ট্রি নেই। উপরে "নতুন খরচ যোগ করুন" বাটনে ক্লিক করুন।'
                : 'No expenses logged for this period.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">{lang === 'bn' ? 'তারিখ' : 'Date'}</th>
                    <th className="px-3 py-2.5">{lang === 'bn' ? 'বিবরণ' : 'Title'}</th>
                    <th className="px-3 py-2.5">{lang === 'bn' ? 'খাত' : 'Category'}</th>
                    <th className="px-3 py-2.5 text-right">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                    <th className="px-3 py-2.5 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {activeExpenses.map((ex) => {
                    const catLabel =
                      EXPENSE_CATEGORIES.find((c) => c.id === ex.category)?.[lang] || ex.category;
                    return (
                      <tr key={ex.id} className="hover:bg-slate-50/70">
                        <td className="font-latin tabular-nums whitespace-nowrap px-3 py-2.5 text-slate-600">
                          {ex.expenseDate}
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-[#0F172A]">{ex.title}</p>
                          {ex.notes && <p className="text-[11px] text-slate-500">{ex.notes}</p>}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{catLabel}</td>
                        <td className="tabular-nums whitespace-nowrap px-3 py-2.5 text-right font-bold text-red-600">
                          {formatTaka(ex.amount, lang)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setEditing({
                                id: ex.id,
                                title: ex.title,
                                category: ex.category,
                                amount: ex.amount,
                                paymentMethod: ex.paymentMethod,
                                expenseDate: ex.expenseDate,
                                notes: ex.notes || '',
                              })
                            }
                            className="mr-1 rounded p-1 text-slate-600 hover:bg-slate-100 hover:text-[#0A7B5C]"
                            aria-label="Edit expense"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteExpense(ex.id)}
                            className="rounded p-1 text-slate-600 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete expense"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
