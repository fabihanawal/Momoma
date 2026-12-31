import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  BellRing,
  BookOpen,
  Clock,
  MessageCircle,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BookCover } from '../components/BookCover';
import { BookCard } from '../components/BookCard';
import { CONTACT, COPY, formatNum, formatTaka, getDiscountPercent } from '../lib/i18n';

export function BookDetailPage() {
  const { id } = useParams<{ id: string }>();
  const {
    lang,
    books,
    addToCart,
    setActiveEbook,
    wishlistIds,
    toggleWishlist,
    settings,
  } = useStore();

  const book = useMemo(() => books.find((b) => b.id === id), [books, id]);

  const relatedBooks = useMemo(() => {
    if (!book) return [];
    return books
      .filter((b) => b.id !== book.id && b.category === book.category)
      .slice(0, 4);
  }, [books, book]);

  if (!book) {
    return (
      <main className="mx-auto max-w-[1280px] px-4 py-20 text-center sm:px-6">
        <h1 className="text-[22px] font-bold text-[#0B2239]">
          {lang === 'bn' ? 'বইটি খুঁজে পাওয়া যায়নি' : 'Book not found'}
        </h1>
        <Link
          to="/"
          className="mt-5 inline-flex items-center gap-2 rounded-[6px] bg-[#0A7B5C] px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'bn' ? 'হোমপেজে ফিরুন' : 'Back to Store'}</span>
        </Link>
      </main>
    );
  }

  const title = lang === 'bn' ? book.titleBn : book.titleEn;
  const author = lang === 'bn' ? book.authorBn : book.authorEn;
  const categoryLabel = lang === 'bn' ? book.categoryBn : book.categoryEn;
  const desc = lang === 'bn' ? book.descriptionBn : book.descriptionEn;
  const edition = lang === 'bn' ? book.editionBn : book.editionEn;
  const discount = getDiscountPercent(book.price, book.originalPrice);
  const isUpcoming = book.status === 'coming_soon';
  const isFreeEbook = book.status === 'free_ebook';
  const isPreOrder = book.status === 'pre_order';
  const isWishlisted = wishlistIds.includes(book.id);

  const statusLabel = isFreeEbook
    ? COPY.ebookOnly[lang]
    : isUpcoming
      ? COPY.comingSoon[lang]
      : isPreOrder
        ? COPY.preOrderBadge[lang]
        : lang === 'bn'
          ? 'স্টকে আছে'
          : 'In Stock';

  const whatsappText = encodeURIComponent(
    lang === 'bn'
      ? `আসসালামু আলাইকুম, আমি "${book.titleBn}" বইটি সম্পর্কে জানতে চাই।`
      : `Hello, I would like to inquire about "${book.titleEn}".`
  );

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-8 sm:py-12">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-slate-600 hover:text-[#0A7B5C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'bn' ? 'সকল বইয়ে ফিরুন' : 'Back to Catalog'}</span>
        </Link>

        <div className="grid grid-cols-1 gap-8 rounded-[10px] border border-[#E2E8F0] bg-white p-5 sm:p-8 lg:grid-cols-12 lg:gap-10">
          {/* Cover Preview */}
          <div className="mx-auto w-full max-w-[300px] lg:col-span-4 lg:max-w-none">
            <BookCover
              titleBn={book.titleBn}
              titleEn={book.titleEn}
              authorBn={book.authorBn}
              authorEn={book.authorEn}
              coverUrl={book.coverUrl}
              coverTheme={book.coverTheme}
              lang={lang}
            />
          </div>

          {/* Book Info & Purchase Module */}
          <div className="flex flex-col justify-between lg:col-span-8">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[13px] font-medium text-slate-500">
                <span className="text-[#0A7B5C]">{categoryLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{statusLabel}</span>
                {book.bookType === 'ebook' && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{lang === 'bn' ? 'ডিজিটাল PDF' : 'Digital PDF'}</span>
                  </>
                )}
              </div>

              <h1 className="mt-2.5 text-[26px] font-bold leading-snug text-[#0B2239] sm:text-[32px]">
                {title}
              </h1>
              <p className="mt-1.5 text-[16px] font-medium text-slate-600">
                {lang === 'bn' ? `লেখক: ${author}` : `By ${author}`}
              </p>

              {/* Price block */}
              <div className="mt-5 flex flex-wrap items-baseline gap-3 tabular-nums">
                <span
                  className={`text-[28px] font-bold ${
                    isFreeEbook ? 'text-[#0B2239]' : 'text-[#0A7B5C]'
                  }`}
                >
                  {isFreeEbook ? formatTaka(0, lang) : formatTaka(book.price, lang)}
                </span>
                {!isFreeEbook && book.originalPrice > book.price && (
                  <>
                    <span className="text-[17px] text-slate-400 line-through">
                      {formatTaka(book.originalPrice, lang)}
                    </span>
                    <span className="rounded-[4px] bg-[#E67E22]/15 px-2 py-0.5 text-[13px] font-semibold text-[#C26510]">
                      {lang === 'bn'
                        ? `${formatNum(discount, 'bn')}% ছাড়`
                        : `${formatNum(discount, 'en')}% off`}
                    </span>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-wrap items-center gap-3">
                {isUpcoming ? (
                  <>
                    <button
                      type="button"
                      disabled
                      className="inline-flex cursor-not-allowed items-center gap-2 rounded-[6px] border border-slate-200 bg-slate-100 px-6 py-3 text-[15px] font-semibold text-slate-500"
                    >
                      <Clock className="h-4.5 w-4.5" />
                      <span>{COPY.comingSoon[lang]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(book)}
                      className={`inline-flex items-center gap-2 rounded-[6px] border px-5 py-3 text-[15px] font-semibold transition-colors ${
                        isWishlisted
                          ? 'border-[#0A7B5C] bg-[#0A7B5C]/10 text-[#0A7B5C]'
                          : 'border-[#E2E8F0] bg-white text-[#0B2239] hover:border-[#0A7B5C]'
                      }`}
                    >
                      {isWishlisted ? (
                        <BellRing className="h-4.5 w-4.5" />
                      ) : (
                        <Bell className="h-4.5 w-4.5" />
                      )}
                      <span>{isWishlisted ? COPY.notified[lang] : COPY.notifyMe[lang]}</span>
                    </button>
                  </>
                ) : isFreeEbook ? (
                  <button
                    type="button"
                    onClick={() => setActiveEbook(book)}
                    className="inline-flex items-center gap-2 rounded-[6px] bg-[#0B2239] px-7 py-3 text-[15px] font-semibold text-white hover:bg-[#133252]"
                  >
                    <BookOpen className="h-4.5 w-4.5" />
                    <span>{COPY.collectFree[lang]}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      addToCart({
                        id: book.id,
                        kind: 'book',
                        titleBn: book.titleBn,
                        titleEn: book.titleEn,
                        authorBn: book.authorBn,
                        authorEn: book.authorEn,
                        price: book.price,
                        originalPrice: book.originalPrice,
                        coverUrl: book.coverUrl,
                        coverTheme: book.coverTheme,
                        isPreOrder,
                      })
                    }
                    className={`inline-flex items-center gap-2 rounded-[6px] px-7 py-3 text-[15px] font-semibold text-white transition-colors ${
                      isPreOrder
                        ? 'bg-[#E67E22] hover:bg-[#CF6D17]'
                        : 'bg-[#0A7B5C] hover:bg-[#08634A]'
                    }`}
                  >
                    <ShoppingBag className="h-4.5 w-4.5" />
                    <span>{isPreOrder ? COPY.preOrder[lang] : COPY.addToCart[lang]}</span>
                  </button>
                )}

                <a
                  href={`${CONTACT.whatsappHref}?text=${whatsappText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-[6px] border border-[#E2E8F0] px-5 py-3 text-[14px] font-semibold text-[#0B2239] hover:border-[#25D366] hover:text-[#128C7E]"
                >
                  <MessageCircle className="h-4.5 w-4.5 text-[#25D366]" />
                  <span>{lang === 'bn' ? 'হোয়াটসঅ্যাপে জিজ্ঞাসা' : 'Ask on WhatsApp'}</span>
                </a>
              </div>

              {/* Synopsis */}
              <div className="mt-7 border-t border-slate-100 pt-6">
                <h2 className="text-[16px] font-bold text-[#0B2239]">
                  {lang === 'bn' ? 'বই পরিচিতি ও সারসংক্ষেপ' : 'Synopsis'}
                </h2>
                <p className="mt-2.5 max-w-prose text-[15px] leading-[1.8] text-slate-700">
                  {desc}
                </p>
              </div>
            </div>

            {/* Metadata grid */}
            <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-100 pt-5 text-[13px] sm:grid-cols-4">
              <div>
                <dt className="text-slate-500">{lang === 'bn' ? 'প্রকাশনী' : 'Publisher'}</dt>
                <dd className="mt-0.5 font-semibold text-[#0B2239]">
                  {lang === 'bn' ? CONTACT.brandBn : CONTACT.brandEn}
                </dd>
              </div>
              {book.pages ? (
                <div>
                  <dt className="text-slate-500">{lang === 'bn' ? 'পৃষ্ঠা সংখ্যা' : 'Pages'}</dt>
                  <dd className="tabular-nums mt-0.5 font-semibold text-[#0B2239]">
                    {formatNum(book.pages, lang)}
                  </dd>
                </div>
              ) : null}
              {edition ? (
                <div>
                  <dt className="text-slate-500">{lang === 'bn' ? 'সংস্করণ' : 'Edition'}</dt>
                  <dd className="mt-0.5 font-semibold text-[#0B2239]">{edition}</dd>
                </div>
              ) : null}
              {book.isbn ? (
                <div>
                  <dt className="text-slate-500">ISBN</dt>
                  <dd className="font-latin tabular-nums mt-0.5 font-semibold text-[#0B2239]">
                    {book.isbn}
                  </dd>
                </div>
              ) : null}
            </dl>

            {!isFreeEbook && (
              <div className="mt-5 flex items-center gap-2 rounded-[6px] bg-[#F8FAFC] px-4 py-3 text-[13px] text-slate-600">
                <Truck className="h-4.5 w-4.5 shrink-0 text-[#0A7B5C]" />
                <span>
                  {lang === 'bn'
                    ? `নওগাঁ জেলার ভেতরে ৳ ${formatNum(settings.deliveryFeeNaogaon, 'bn')} · সারাদেশে ৳ ${formatNum(settings.deliveryFeeOutside, 'bn')} (ক্যাশ অন ডেলিভারি সুবিধা)`
                    : `Inside Naogaon ৳ ${settings.deliveryFeeNaogaon} · Nationwide ৳ ${settings.deliveryFeeOutside} (Cash on Delivery)`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Related Books */}
        {relatedBooks.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-5 text-[20px] font-bold text-[#0B2239] sm:text-[22px]">
              {lang === 'bn' ? 'একই বিভাগের আরও বই' : 'Related Books'}
            </h2>
            <div className="grid grid-cols-2 gap-3.5 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
              {relatedBooks.map((rb) => (
                <BookCard key={rb.id} book={rb} />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
