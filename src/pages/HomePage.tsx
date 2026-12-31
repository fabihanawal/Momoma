import React, { useMemo, useState } from 'react';
import {
  Award,
  Box,
  Headphones,
  PackageCheck,
  ShieldCheck,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BookCard } from '../components/BookCard';
import { PackageCard } from '../components/PackageCard';
import { HeroSlideshow } from '../components/HeroSlideshow';
import { CATEGORIES, COPY } from '../lib/i18n';

const TRUST_ICONS = [Award, ShieldCheck, Truck, Headphones];
const STEP_ICONS = [ShoppingCart, Box, Truck, PackageCheck];

export function HomePage() {
  const { lang, books, packages, searchQuery } = useStore();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const newBooks = useMemo(
    () => books.filter((b) => b.sections?.includes('new')).slice(0, 5),
    [books]
  );

  const popularBooks = useMemo(
    () => books.filter((b) => b.sections?.includes('popular')).slice(0, 5),
    [books]
  );

  const upcomingBooks = useMemo(
    () =>
      books
        .filter((b) => b.sections?.includes('upcoming') || b.status === 'coming_soon')
        .slice(0, 5),
    [books]
  );

  const categoryFilteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      const catMatch = selectedCategory === 'all' || b.category === selectedCategory;
      const searchMatch =
        !q ||
        b.titleBn.toLowerCase().includes(q) ||
        b.titleEn.toLowerCase().includes(q) ||
        b.authorBn.toLowerCase().includes(q) ||
        b.authorEn.toLowerCase().includes(q);
      return catMatch && searchMatch;
    });
  }, [books, selectedCategory, searchQuery]);

  return (
    <main className="min-h-screen bg-[#F8FAFC]">
      {/* Smooth Interactive Hero Slideshow */}
      <HeroSlideshow />

      {/* Newly Published Books */}
      <section id="new-books" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#E2E8F0] pb-3.5">
          <div>
            <h2 className="text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
              {COPY.sectionNew[lang]}
            </h2>
            <p className="mt-1 text-[13px] text-slate-600 sm:text-[14px]">
              {lang === 'bn'
                ? 'সদ্য প্রকাশিত ও প্রি-অর্ডারে থাকা নতুন সংস্করণসমূহ'
                : 'Fresh releases and pre-order editions from our desk'}
            </p>
          </div>
          <a
            href="#categories"
            onClick={() => setSelectedCategory('all')}
            className="shrink-0 text-[13px] font-semibold text-[#0A7B5C] hover:text-[#08634A] sm:text-[14px] whitespace-nowrap"
          >
            {COPY.viewAll[lang]} →
          </a>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {newBooks.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      </section>

      {/* Popular Books (includes discounts + Free E-books) */}
      <section
        id="popular-books"
        className="border-y border-[#E2E8F0] bg-white py-12 sm:py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-slate-100 pb-3.5">
            <div>
              <h2 className="text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
                {COPY.sectionPopular[lang]}
              </h2>
              <p className="mt-1 text-[13px] text-slate-600 sm:text-[14px]">
                {lang === 'bn'
                  ? 'পাঠকপ্রিয় মুদ্রিত বই ও সম্পূর্ণ ফ্রি ই-বুক সংগ্রহ'
                  : 'Reader favorites, discounted prints, and free e-books'}
              </p>
            </div>
            <a
              href="#categories"
              className="shrink-0 text-[13px] font-semibold text-[#0A7B5C] hover:text-[#08634A] sm:text-[14px] whitespace-nowrap"
            >
              {COPY.viewAll[lang]} →
            </a>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {popularBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Books */}
      {upcomingBooks.length > 0 && (
        <section id="upcoming-books" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-14">
          <div className="mb-6 flex items-end justify-between gap-4 border-b border-[#E2E8F0] pb-3.5">
            <div>
              <h2 className="text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
                {COPY.sectionUpcoming[lang]}
              </h2>
              <p className="mt-1 text-[13px] text-slate-600 sm:text-[14px]">
                {lang === 'bn'
                  ? 'প্রকাশের অপেক্ষায় থাকা আসন্ন বইসমূহ — প্রকাশ পেলে জানতে নোটিফাই বাটনে ক্লিক করুন'
                  : 'Forthcoming titles currently in press — click Notify Me for release alerts'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {upcomingBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        </section>
      )}

      {/* Special Packages / Bundles */}
      <section
        id="packages"
        className="border-y border-[#E2E8F0] bg-white py-12 sm:py-14"
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mb-6 border-b border-slate-100 pb-3.5">
            <h2 className="text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
              {COPY.sectionPackages[lang]}
            </h2>
            <p className="mt-1 text-[13px] text-slate-600 sm:text-[14px]">
              {lang === 'bn'
                ? 'একসাথে একাধিক বই কিনে বিশেষ মূল্যছাড় ও সাশ্রয় উপভোগ করুন'
                : 'Curated multi-book bundles with instant savings'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
            {packages.map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        </div>
      </section>

      {/* Browse by Category */}
      <section id="categories" className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-14">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[22px] font-bold text-[#0B2239] sm:text-[26px]">
              {COPY.sectionCategory[lang]}
            </h2>
          </div>

          <div
            className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar"
            role="tablist"
            aria-label="Book categories"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-[6px] px-3.5 py-2 text-[13px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#0A7B5C] text-white'
                      : 'border border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0A7B5C] hover:text-[#0A7B5C]'
                  }`}
                >
                  {cat[lang]}
                </button>
              );
            })}
          </div>
        </div>

        {categoryFilteredBooks.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {categoryFilteredBooks.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : (
          <div className="rounded-[8px] border border-[#E2E8F0] bg-white py-12 text-center">
            <p className="text-[15px] text-slate-600">
              {lang === 'bn'
                ? 'এই বিভাগে বা অনুসন্ধানে কোনো বই পাওয়া যায়নি।'
                : 'No books match this category or search query.'}
            </p>
          </div>
        )}
      </section>

      {/* Single Trust Section (Zero Duplicates) */}
      <section className="border-t border-[#E2E8F0] bg-white py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2
              className="text-[24px] font-bold text-[#0B2239] sm:text-[28px]"
              style={{ textWrap: 'balance' }}
            >
              {COPY.trustHeading[lang]}
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {COPY.trustCards.map((card, idx) => {
              const Icon = TRUST_ICONS[idx];
              return (
                <div
                  key={idx}
                  className="flex flex-col rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-5"
                >
                  <div className="mb-3.5 flex h-11 w-11 items-center justify-center rounded-[8px] bg-[#0A7B5C]/10 text-[#0A7B5C]">
                    <Icon className="h-5.5 w-5.5" />
                  </div>
                  <h3 className="text-[16px] font-semibold text-[#0B2239]">
                    {lang === 'bn' ? card.titleBn : card.titleEn}
                  </h3>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-slate-600">
                    {lang === 'bn' ? card.descBn : card.descEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How We Deliver Section */}
      <section className="border-t border-[#E2E8F0] bg-[#F8FAFC] py-14">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <h2
              className="text-[24px] font-bold text-[#0B2239] sm:text-[28px]"
              style={{ textWrap: 'balance' }}
            >
              {COPY.deliverHeading[lang]}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
            {COPY.deliverySteps.map((step, idx) => {
              const Icon = STEP_ICONS[idx];
              return (
                <div
                  key={idx}
                  className="flex flex-col rounded-[8px] border border-[#E2E8F0] bg-white p-5"
                >
                  <div className="mb-4 flex items-center justify-between">
                    <span className="tabular-nums text-[26px] font-bold leading-none text-[#E67E22]">
                      {lang === 'bn' ? step.numBn : step.numEn}
                    </span>
                    <Icon className="h-5.5 w-5.5 text-[#0A7B5C]" />
                  </div>
                  <h3 className="text-[15px] font-semibold text-[#0B2239] sm:text-[16px]">
                    {lang === 'bn' ? step.titleBn : step.titleEn}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-slate-600 sm:text-[14px]">
                    {lang === 'bn' ? step.descBn : step.descEn}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}
