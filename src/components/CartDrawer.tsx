import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BookCover } from './BookCover';
import { COPY, formatNum, formatTaka } from '../lib/i18n';

export function CartDrawer() {
  const {
    lang,
    cart,
    cartOpen,
    setCartOpen,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
  } = useStore();

  if (!cartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-[#0B2239]/50 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />

      <aside
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl"
        aria-label={COPY.cartTitle[lang]}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0A7B5C]" />
            <h2 className="text-[17px] font-bold text-[#0B2239]">
              {COPY.cartTitle[lang]}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-[6px] text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <ShoppingBag className="mb-3 h-10 w-10 text-slate-300" />
              <p className="text-[15px] font-medium text-slate-600">
                {COPY.cartEmpty[lang]}
              </p>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="mt-4 rounded-[6px] bg-[#0A7B5C] px-5 py-2 text-[14px] font-semibold text-white hover:bg-[#08634A]"
              >
                {COPY.cartBrowse[lang]}
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {cart.map((item) => {
                const title = lang === 'bn' ? item.titleBn : item.titleEn;
                return (
                  <li key={`${item.kind}-${item.id}`} className="flex gap-3.5 py-4">
                    <div className="w-16 shrink-0">
                      <BookCover
                        titleBn={item.titleBn}
                        titleEn={item.titleEn}
                        authorBn={item.authorBn || CONTACT_FALLBACK}
                        authorEn={item.authorEn || 'Momma Bundle'}
                        coverUrl={item.coverUrl}
                        coverTheme={item.coverTheme || 'emerald'}
                        lang={lang}
                        compact
                        showPublisher={false}
                      />
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-2 text-[14px] font-semibold text-[#0F172A]">
                            {title}
                          </p>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.id, item.kind)}
                            aria-label="Remove item"
                            className="shrink-0 p-1 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="mt-0.5 text-[12px] text-slate-500">
                          {item.kind === 'package'
                            ? lang === 'bn'
                              ? `${formatNum(item.bookCount || 2, 'bn')}টি বইয়ের প্যাকেজ`
                              : `${formatNum(item.bookCount || 2, 'en')}-Book Bundle`
                            : item.isPreOrder
                              ? COPY.preOrderBadge[lang]
                              : lang === 'bn'
                                ? 'মুদ্রিত বই'
                                : 'Printed Edition'}
                        </p>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between">
                        <div className="flex items-center rounded-[6px] border border-[#E2E8F0]">
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.kind, item.qty - 1)}
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="tabular-nums w-8 text-center text-[13px] font-semibold">
                            {formatNum(item.qty, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(item.id, item.kind, item.qty + 1)}
                            className="flex h-8 w-8 items-center justify-center text-slate-600 hover:bg-slate-50"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <span className="tabular-nums text-[15px] font-bold text-[#0A7B5C]">
                          {formatTaka(item.price * item.qty, lang)}
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {cart.length > 0 && (
          <div className="border-t border-[#E2E8F0] bg-[#F8FAFC] p-5">
            <div className="mb-3 flex items-center justify-between text-[15px]">
              <span className="font-medium text-slate-600">{COPY.subtotal[lang]}</span>
              <span className="tabular-nums text-[18px] font-bold text-[#0B2239]">
                {formatTaka(cartSubtotal, lang)}
              </span>
            </div>
            <Link
              to="/checkout"
              onClick={() => setCartOpen(false)}
              className="flex w-full items-center justify-center rounded-[6px] bg-[#0A7B5C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#08634A]"
            >
              {COPY.checkoutCta[lang]}
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

const CONTACT_FALLBACK = 'মমমা প্যাকেজ';
