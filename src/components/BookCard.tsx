import React from 'react';
import { Link } from 'react-router-dom';
import { Bell, BellRing, BookOpen, Clock, ShoppingBag } from 'lucide-react';
import { BookCover } from './BookCover';
import { useStore } from '../context/StoreContext';
import { COPY, formatNum, formatTaka, getDiscountPercent } from '../lib/i18n';
import type { Book } from '../types';

interface BookCardProps {
  book: Book;
}

export function BookCard({ book }: BookCardProps) {
  const { lang, addToCart, wishlistIds, toggleWishlist, setActiveEbook } = useStore();
  const title = lang === 'bn' ? book.titleBn : book.titleEn;
  const author = lang === 'bn' ? book.authorBn : book.authorEn;
  const discount = getDiscountPercent(book.price, book.originalPrice);
  const isUpcoming = book.status === 'coming_soon';
  const isFreeEbook = book.status === 'free_ebook';
  const isPreOrder = book.status === 'pre_order';
  const isWishlisted = wishlistIds.includes(book.id);

  const handlePrimaryAction = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isFreeEbook) {
      setActiveEbook(book);
      return;
    }

    if (isUpcoming) {
      toggleWishlist(book);
      return;
    }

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
    });
  };

  return (
    <article className="group flex h-full flex-col justify-between rounded-[8px] border border-[#E2E8F0] bg-white p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgba(11,34,57,0.2)] sm:p-3.5">
      <div>
        <Link to={`/books/${book.id}`} className="relative block">
          <BookCover
            titleBn={book.titleBn}
            titleEn={book.titleEn}
            authorBn={book.authorBn}
            authorEn={book.authorEn}
            coverUrl={book.coverUrl}
            coverTheme={book.coverTheme}
            lang={lang}
          />

          {/* Single restrained contextual tag */}
          {isFreeEbook ? (
            <span className="absolute top-2 left-2 rounded-[4px] bg-[#0B2239] px-2 py-0.5 text-[11px] font-medium text-white">
              {COPY.ebookOnly[lang]}
            </span>
          ) : isUpcoming ? (
            <span className="absolute top-2 left-2 rounded-[4px] bg-[#0B2239]/90 px-2 py-0.5 text-[11px] font-medium text-white">
              {COPY.comingSoon[lang]}
            </span>
          ) : isPreOrder ? (
            <span className="absolute top-2 left-2 rounded-[4px] bg-[#E67E22] px-2 py-0.5 text-[11px] font-semibold text-white">
              {COPY.preOrderBadge[lang]}
            </span>
          ) : discount > 0 ? (
            <span className="tabular-nums absolute top-2 left-2 rounded-[4px] bg-[#E67E22] px-2 py-0.5 text-[11px] font-semibold text-white">
              -{formatNum(discount, lang)}%
            </span>
          ) : null}
        </Link>

        <div className="mt-3">
          <Link to={`/books/${book.id}`} className="block">
            <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-[#0F172A] transition-colors group-hover:text-[#0A7B5C] sm:text-[15px]">
              {title}
            </h3>
          </Link>
          <p className="mt-1 line-clamp-1 text-[12px] text-slate-500 sm:text-[13px]">{author}</p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-2.5 border-t border-slate-100 pt-2.5">
        <div className="flex items-baseline gap-2 tabular-nums">
          <span
            className={`text-[15px] font-bold sm:text-[16px] ${
              isFreeEbook ? 'text-[#0B2239]' : 'text-[#0A7B5C]'
            }`}
          >
            {isFreeEbook ? formatTaka(0, lang) : formatTaka(book.price, lang)}
          </span>
          {!isFreeEbook && book.originalPrice > book.price && (
            <span className="text-[12px] text-slate-400 line-through">
              {formatTaka(book.originalPrice, lang)}
            </span>
          )}
        </div>

        {isUpcoming ? (
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              disabled
              className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-[6px] border border-slate-200 bg-slate-100 px-3 py-2 text-[12px] font-medium text-slate-500 whitespace-nowrap"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>{COPY.comingSoon[lang]}</span>
            </button>
            <button
              type="button"
              onClick={handlePrimaryAction}
              className={`flex w-full items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 text-[12px] font-medium transition-colors whitespace-nowrap ${
                isWishlisted
                  ? 'bg-[#0A7B5C]/10 text-[#0A7B5C]'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#0A7B5C]'
              }`}
            >
              {isWishlisted ? (
                <BellRing className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Bell className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{isWishlisted ? COPY.notified[lang] : COPY.notifyMe[lang]}</span>
            </button>
          </div>
        ) : isFreeEbook ? (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0B2239] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#133252] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B2239]"
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0" />
            <span>{COPY.collectFree[lang]}</span>
          </button>
        ) : isPreOrder ? (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#E67E22] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#CF6D17] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E67E22]"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span>{COPY.preOrder[lang]}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#08634A] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7B5C]"
          >
            <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
            <span>{COPY.addToCart[lang]}</span>
          </button>
        )}
      </div>
    </article>
  );
}
