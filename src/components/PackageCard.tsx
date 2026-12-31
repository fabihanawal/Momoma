import React, { useState } from 'react';
import { PackageCheck, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { COPY, formatNum, formatTaka } from '../lib/i18n';
import type { BookPackage } from '../types';

interface PackageCardProps {
  pkg: BookPackage;
}

export function PackageCard({ pkg }: PackageCardProps) {
  const { lang, addToCart } = useStore();
  const [imgErr, setImgErr] = useState(false);

  const title = lang === 'bn' ? pkg.titleBn : pkg.titleEn;
  const subtitle = lang === 'bn' ? pkg.subtitleBn : pkg.subtitleEn;
  const savings = Math.max(0, pkg.regularPrice - pkg.bundlePrice);
  const included = lang === 'bn' ? pkg.includedTitlesBn : pkg.includedTitlesEn;

  const handleAdd = () => {
    addToCart({
      id: pkg.id,
      kind: 'package',
      titleBn: pkg.titleBn,
      titleEn: pkg.titleEn,
      price: pkg.bundlePrice,
      originalPrice: pkg.regularPrice,
      coverUrl: pkg.coverUrl,
      bookCount: pkg.bookCount,
    });
  };

  return (
    <article className="group flex h-full flex-col justify-between overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-14px_rgba(11,34,57,0.22)]">
      <div>
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
          {pkg.coverUrl && !imgErr ? (
            <img
              src={pkg.coverUrl}
              alt={title}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgErr(true)}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0A7B5C]/15 to-[#0B2239]/15 p-4 text-center">
              <PackageCheck className="mb-2 h-8 w-8 text-[#0A7B5C]" />
              <p className="text-sm font-semibold text-[#0B2239]">{title}</p>
            </div>
          )}

          {savings > 0 && (
            <span className="tabular-nums absolute top-2.5 right-2.5 rounded-[4px] bg-[#E67E22] px-2 py-0.5 text-[11px] font-semibold text-white">
              {lang === 'bn'
                ? `৳ ${formatNum(savings, 'bn')} সাশ্রয়`
                : `Save ৳ ${formatNum(savings, 'en')}`}
            </span>
          )}
        </div>

        <div className="p-3.5 sm:p-4">
          <div className="text-[12px] font-medium text-[#0A7B5C]">
            {lang === 'bn'
              ? `${formatNum(pkg.bookCount, 'bn')}টি বইয়ের প্যাকেজ`
              : `${formatNum(pkg.bookCount, 'en')}-Book Bundle`}
          </div>
          <h3 className="mt-1 line-clamp-2 text-[15px] font-semibold leading-snug text-[#0F172A] sm:text-[16px]">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-1 line-clamp-2 text-[12px] text-slate-600 sm:text-[13px]">
              {subtitle}
            </p>
          )}
          {included && included.length > 0 && (
            <p className="mt-2 line-clamp-2 text-[12px] text-slate-500">
              {included.join(' · ')}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-slate-100 p-3.5 pt-3 sm:p-4 sm:pt-3">
        <div className="flex items-baseline gap-2 tabular-nums">
          <span className="text-[16px] font-bold text-[#0A7B5C] sm:text-[17px]">
            {formatTaka(pkg.bundlePrice, lang)}
          </span>
          {pkg.regularPrice > pkg.bundlePrice && (
            <span className="text-[12px] text-slate-400 line-through">
              {formatTaka(pkg.regularPrice, lang)}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!pkg.inStock}
          className="flex w-full items-center justify-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-3 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-[#08634A] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A7B5C]"
        >
          <ShoppingBag className="h-3.5 w-3.5 shrink-0" />
          <span>{COPY.addPackage[lang]}</span>
        </button>
      </div>
    </article>
  );
}
