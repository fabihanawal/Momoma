import React from 'react';
import { BookOpen, Download, ExternalLink, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { FREE_EBOOK_CONTENT } from '../data/seedData';

export function EbookReaderModal() {
  const { activeEbook, setActiveEbook, lang } = useStore();

  if (!activeEbook) return null;

  const sample = FREE_EBOOK_CONTENT[activeEbook.id] || {
    titleBn: activeEbook.titleBn,
    titleEn: activeEbook.titleEn,
    chapters: [
      {
        headingBn: 'ভূমিকা ও সংক্ষিপ্ত পাঠ',
        headingEn: 'Introduction & Excerpt',
        bodyBn: activeEbook.descriptionBn || 'মমমা প্রকাশনীর পক্ষ থেকে ফ্রি ই-বুক নমুনা পাঠ।',
        bodyEn:
          activeEbook.descriptionEn ||
          'Free digital edition excerpt shared by Momma Prokashoni.',
      },
    ],
  };

  const hasExternalPdf =
    activeEbook.pdfUrl &&
    /^https?:\/\//i.test(activeEbook.pdfUrl);

  const handleDownloadText = () => {
    const content = [
      lang === 'bn' ? activeEbook.titleBn : activeEbook.titleEn,
      `${lang === 'bn' ? activeEbook.authorBn : activeEbook.authorEn} — মমমা প্রকাশনী`,
      '',
      ...sample.chapters.flatMap((c) => [
        lang === 'bn' ? c.headingBn : c.headingEn,
        lang === 'bn' ? c.bodyBn : c.bodyEn,
        '',
      ]),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeEbook.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-[#0B2239]/65 backdrop-blur-[2px]"
        onClick={() => setActiveEbook(null)}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-[10px] bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#0B2239] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="h-5 w-5 shrink-0 text-[#E67E22]" />
            <div className="min-w-0">
              <h2 className="truncate text-[16px] font-bold">
                {lang === 'bn' ? sample.titleBn : sample.titleEn}
              </h2>
              <p className="truncate text-[12px] text-slate-300">
                {lang === 'bn' ? activeEbook.authorBn : activeEbook.authorEn}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveEbook(null)}
            aria-label="Close reader"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[6px] text-slate-200 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-[#FCFBF8] px-6 py-6 sm:px-8">
          <div className="mx-auto max-w-prose space-y-6">
            {sample.chapters.map((ch, idx) => (
              <section key={idx} className="border-b border-slate-200/80 pb-6 last:border-b-0">
                <h3 className="text-[18px] font-bold text-[#0B2239]">
                  {lang === 'bn' ? ch.headingBn : ch.headingEn}
                </h3>
                <p className="mt-3 text-[16px] leading-[1.85] text-slate-700">
                  {lang === 'bn' ? ch.bodyBn : ch.bodyEn}
                </p>
              </section>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-5 py-3.5">
          <span className="text-[12px] text-slate-500">
            {lang === 'bn' ? 'মমমা প্রকাশনী · ফ্রি ই-বুক পাঠক' : 'Momma Prokashoni · Free E-book Reader'}
          </span>
          <div className="flex items-center gap-2">
            {hasExternalPdf && (
              <a
                href={activeEbook.pdfUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1.5 rounded-[6px] border border-[#0B2239] px-3.5 py-2 text-[13px] font-semibold text-[#0B2239] hover:bg-slate-50"
              >
                <ExternalLink className="h-4 w-4" />
                <span>{lang === 'bn' ? 'PDF খুলুন' : 'Open PDF'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleDownloadText}
              className="flex items-center gap-1.5 rounded-[6px] bg-[#0B2239] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#133252]"
            >
              <Download className="h-4 w-4" />
              <span>{lang === 'bn' ? 'ডাউনলোড করুন' : 'Download'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
