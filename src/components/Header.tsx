import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Menu,
  Search,
  ShieldCheck,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CONTACT, COPY, formatNum, formatTaka } from '../lib/i18n';

export function Header() {
  const {
    lang,
    setLang,
    books,
    cartCount,
    setCartOpen,
    user,
    isAdmin,
    searchQuery,
    setSearchQuery,
    settings,
  } = useStore();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const filteredResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return books
      .filter(
        (b) =>
          b.titleBn.toLowerCase().includes(q) ||
          b.titleEn.toLowerCase().includes(q) ||
          b.authorBn.toLowerCase().includes(q) ||
          b.authorEn.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [books, searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectBook = (bookId: string) => {
    setSearchFocused(false);
    setDrawerOpen(false);
    navigate(`/books/${bookId}`);
  };

  return (
    <>
      {settings.noticeBarEnabled && (
        <div className="bg-[#0B2239] px-4 py-1.5 text-center text-[12px] font-medium text-white/95">
          {lang === 'bn' ? settings.noticeBarBn : settings.noticeBarEn}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 sm:gap-5 sm:px-6">
          {/* Left: Hamburger (mobile) + Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={lang === 'bn' ? 'মেনু খুলুন' : 'Open menu'}
              className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[#0B2239] hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              to="/"
              className="flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#0A7B5C]"
            >
              <svg
                viewBox="0 0 36 36"
                className="h-8 w-8 shrink-0"
                aria-hidden="true"
              >
                <rect width="36" height="36" rx="8" fill="#0A7B5C" />
                <path
                  d="M9 11.5C12.2 11.5 15.8 12.6 18 14.4C20.2 12.6 23.8 11.5 27 11.5V24.5C23.8 24.5 20.2 25.4 18 27C15.8 25.4 12.2 24.5 9 24.5V11.5Z"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path d="M18 14.4V26.6" stroke="#E67E22" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <span className="text-[18px] font-bold tracking-tight text-[#0B2239] sm:text-[20px]">
                {lang === 'bn' ? CONTACT.brandBn : CONTACT.brandEn}
              </span>
            </Link>
          </div>

          {/* Center: Live Search Bar (desktop) */}
          <div ref={searchWrapRef} className="relative hidden flex-1 max-w-md md:block">
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onFocus={() => setSearchFocused(true)}
                placeholder={COPY.searchPlaceholder[lang]}
                className="h-10 w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-[14px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A7B5C] focus:bg-white focus:outline-none"
              />
            </div>

            {searchFocused && searchQuery.trim().length > 0 && (
              <div className="absolute right-0 left-0 top-12 z-50 overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white shadow-lg">
                {filteredResults.length > 0 ? (
                  <ul className="divide-y divide-slate-100">
                    {filteredResults.map((b) => (
                      <li key={b.id}>
                        <button
                          type="button"
                          onClick={() => handleSelectBook(b.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#F8FAFC]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[14px] font-semibold text-[#0F172A]">
                              {lang === 'bn' ? b.titleBn : b.titleEn}
                            </p>
                            <p className="truncate text-[12px] text-slate-500">
                              {lang === 'bn' ? b.authorBn : b.authorEn}
                            </p>
                          </div>
                          <span className="tabular-nums shrink-0 text-[13px] font-semibold text-[#0A7B5C]">
                            {b.status === 'free_ebook'
                              ? formatTaka(0, lang)
                              : formatTaka(b.price, lang)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-4 text-center text-[13px] text-slate-500">
                    {lang === 'bn' ? 'কোনো বই পাওয়া যায়নি' : 'No books found'}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Right: Language Switcher (always visible) + Quick Actions */}
          <div className="flex items-center gap-1.5 shrink-0 sm:gap-2.5">
            {/* Bilingual Toggle: always visible on mobile & desktop */}
            <div
              className="flex items-center rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-0.5 text-[12px] font-semibold"
              role="group"
              aria-label="Language switcher"
            >
              <button
                type="button"
                onClick={() => setLang('bn')}
                className={`rounded-[4px] px-2 py-1 transition-colors whitespace-nowrap ${
                  lang === 'bn'
                    ? 'bg-[#0A7B5C] text-white'
                    : 'text-slate-600 hover:text-[#0B2239]'
                }`}
              >
                বাং
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`rounded-[4px] px-2 py-1 transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#0A7B5C] text-white'
                    : 'text-slate-600 hover:text-[#0B2239]'
                }`}
              >
                ইং
              </button>
            </div>

            {isAdmin && (
              <Link
                to="/admin"
                title={COPY.navAdmin[lang]}
                className="flex h-10 items-center gap-1.5 rounded-[6px] px-2.5 text-[13px] font-semibold text-[#0A7B5C] hover:bg-[#0A7B5C]/10 whitespace-nowrap"
              >
                <ShieldCheck className="h-4.5 w-4.5 shrink-0" />
                <span className="hidden lg:inline">{COPY.navAdmin[lang]}</span>
              </Link>
            )}

            <Link
              to="/account"
              title={user ? user.displayName || COPY.navAccount[lang] : COPY.navAccount[lang]}
              className="flex h-10 w-10 items-center justify-center rounded-[6px] text-[#0B2239] hover:bg-slate-100"
            >
              <User className="h-5 w-5" />
            </Link>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={COPY.cartTitle[lang]}
              className="relative flex h-10 items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-3 text-[13px] font-semibold text-white transition-colors hover:bg-[#08634A] whitespace-nowrap"
            >
              <ShoppingBag className="h-4.5 w-4.5 shrink-0" />
              <span className="tabular-nums">{formatNum(cartCount, lang)}</span>
            </button>
          </div>
        </div>

        {/* Mobile search bar */}
        <div className="border-t border-slate-100 px-4 py-2 md:hidden">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={COPY.searchPlaceholder[lang]}
              className="h-9 w-full rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] pl-9 pr-3 text-[13px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0A7B5C] focus:bg-white focus:outline-none"
            />
          </div>
          {searchQuery.trim().length > 0 && (
            <div className="mt-2 max-h-60 overflow-y-auto rounded-[6px] border border-[#E2E8F0] bg-white shadow-sm">
              {filteredResults.length > 0 ? (
                <ul className="divide-y divide-slate-100">
                  {filteredResults.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectBook(b.id)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-[13px] hover:bg-slate-50"
                      >
                        <span className="truncate font-medium text-[#0F172A]">
                          {lang === 'bn' ? b.titleBn : b.titleEn}
                        </span>
                        <span className="tabular-nums shrink-0 font-semibold text-[#0A7B5C]">
                          {b.status === 'free_ebook'
                            ? formatTaka(0, lang)
                            : formatTaka(b.price, lang)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="py-3 text-center text-[12px] text-slate-500">
                  {lang === 'bn' ? 'কোনো বই পাওয়া যায়নি' : 'No books found'}
                </p>
              )}
            </div>
          )}
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#0B2239]/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <nav className="relative z-10 flex w-72 max-w-[82vw] flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-[18px] font-bold text-[#0B2239]">
                {lang === 'bn' ? CONTACT.brandBn : CONTACT.brandEn}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-[6px] text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex flex-col gap-1 text-[15px] font-medium text-[#0F172A]">
              <a
                href="/#new-books"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.sectionNew[lang]}
              </a>
              <a
                href="/#popular-books"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.sectionPopular[lang]}
              </a>
              <a
                href="/#upcoming-books"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.sectionUpcoming[lang]}
              </a>
              <a
                href="/#packages"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.sectionPackages[lang]}
              </a>
              <a
                href="/#categories"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.sectionCategory[lang]}
              </a>
              <div className="my-2 border-t border-slate-100" />
              <Link
                to="/account"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.navAccount[lang]}
              </Link>
              <Link
                to="/checkout"
                onClick={() => setDrawerOpen(false)}
                className="rounded-[6px] px-3 py-2.5 hover:bg-slate-50"
              >
                {COPY.checkoutCta[lang]}
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setDrawerOpen(false)}
                  className="rounded-[6px] px-3 py-2.5 font-semibold text-[#0A7B5C] hover:bg-[#0A7B5C]/10"
                >
                  {COPY.navAdmin[lang]}
                </Link>
              )}
            </div>

            <div className="mt-auto border-t border-slate-100 pt-4 text-[13px] text-slate-600">
              <p className="font-semibold text-[#0B2239]">
                {lang === 'bn' ? CONTACT.addressBn : CONTACT.addressEn}
              </p>
              <a href={CONTACT.telHref} className="mt-1 block font-latin text-[#0A7B5C]">
                {lang === 'bn' ? CONTACT.phoneDisplayBn : CONTACT.phoneDisplayEn}
              </a>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
