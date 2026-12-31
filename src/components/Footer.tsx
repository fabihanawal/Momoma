import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CONTACT, COPY } from '../lib/i18n';

export function Footer() {
  const { lang, settings } = useStore();
  const displayPhone = settings.phoneNumber || CONTACT.phoneDisplayEn;
  const cleanWa = displayPhone.replace(/[^\d]/g, '');
  const waHref = cleanWa
    ? `https://wa.me/${cleanWa.startsWith('88') ? cleanWa : `88${cleanWa}`}`
    : CONTACT.whatsappHref;
  const telHref = cleanWa
    ? `tel:+${cleanWa.startsWith('88') ? cleanWa : `88${cleanWa}`}`
    : CONTACT.telHref;
  const addrBn = settings.addressBn || CONTACT.addressBn;
  const addrEn = settings.addressEn || CONTACT.addressEn;

  return (
    <>
      <footer className="bg-[#0B2239] text-slate-200">
        <div className="mx-auto max-w-[1280px] px-4 py-12 sm:px-6 sm:py-14">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10">
            {/* Column 1: বিষয় ভিত্তিক */}
            <div>
              <h3 className="text-[15px] font-semibold tracking-wide text-white">
                {COPY.footerCol1Title[lang]}
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-slate-300">
                <li>
                  <a href="/#categories" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'বই' : 'Books'}
                  </a>
                </li>
                <li>
                  <a href="/#popular-books" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'ই-বুক' : 'E-books'}
                  </a>
                </li>
                <li>
                  <a href="/#new-books" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'প্রি-অর্ডার' : 'Pre-orders'}
                  </a>
                </li>
                <li>
                  <a href="/#packages" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'স্পেশাল প্যাকেজ' : 'Special Packages'}
                  </a>
                </li>
                <li>
                  <a href="/#popular-books" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'অফার' : 'Offers'}
                  </a>
                </li>
              </ul>
            </div>

            {/* Column 2: প্রকাশনী সম্পর্কে */}
            <div>
              <h3 className="text-[15px] font-semibold tracking-wide text-white">
                {COPY.footerCol2Title[lang]}
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-slate-300">
                <li>
                  <Link to="/info/about" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'প্রকাশনী পরিচিতি' : 'About Momma Prokashoni'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/activities" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'আমাদের কার্যক্রম' : 'Our Activities'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/blog" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'ব্লগ' : 'Journal & Blog'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/outlets" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'যেখানে বই পাবেন' : 'Where to Find Books'}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: প্রয়োজনীয় লিংক */}
            <div>
              <h3 className="text-[15px] font-semibold tracking-wide text-white">
                {COPY.footerCol3Title[lang]}
              </h3>
              <ul className="mt-4 space-y-2.5 text-[14px] text-slate-300">
                <li>
                  <Link to="/info/how-to-order" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'কীভাবে অর্ডার করবেন' : 'How to Order'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/delivery-policy" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'ডেলিভারি নীতি' : 'Delivery Policy'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/payment-methods" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'পেমেন্ট পদ্ধতি' : 'Payment Methods'}
                  </Link>
                </li>
                <li>
                  <Link to="/info/return-policy" className="hover:text-white transition-colors">
                    {lang === 'bn' ? 'রিটার্ন নীতি' : 'Return Policy'}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 4: যোগাযোগ */}
            <div>
              <h3 className="text-[15px] font-semibold tracking-wide text-white">
                {COPY.footerCol4Title[lang]}
              </h3>
              <div className="mt-4 space-y-3 text-[14px] text-slate-300">
                <p className="text-[16px] font-bold text-white">
                  {lang === 'bn' ? CONTACT.brandBn : CONTACT.brandEn}
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E67E22]" />
                  <span>
                    {lang === 'bn' ? `ঠিকানা: ${addrBn}।` : `Address: ${addrEn}`}
                  </span>
                </p>
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-[#E67E22]" />
                  <a
                    href={telHref}
                    className="font-latin hover:text-white transition-colors"
                  >
                    {lang === 'bn' ? `মোবাইল: ${displayPhone}` : `Mobile: ${displayPhone}`}
                  </a>
                </p>
                <p className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 shrink-0 text-[#25D366]" />
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="font-latin hover:text-white transition-colors"
                  >
                    {lang === 'bn' ? `হোয়াটসঅ্যাপ: ${displayPhone}` : `WhatsApp: ${displayPhone}`}
                  </a>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-slate-400 sm:flex-row">
            <p>
              © {lang === 'bn' ? '২০২৬' : '2026'}{' '}
              {lang === 'bn' ? CONTACT.brandBn : CONTACT.brandEn}।{' '}
              {lang === 'bn' ? 'সর্বস্বত্ব সংরক্ষিত।' : 'All rights reserved.'}
            </p>
            <p>{lang === 'bn' ? addrBn : addrEn}</p>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Chat Button */}
      <a
        href={CONTACT.whatsappHref}
        target="_blank"
        rel="noreferrer"
        aria-label={lang === 'bn' ? 'হোয়াটসঅ্যাপে যোগাযোগ করুন' : 'Chat on WhatsApp'}
        className="fixed right-4 bottom-4 z-40 flex h-13 w-13 items-center justify-center rounded-full bg-[#25D366] text-white shadow-[0_8px_22px_rgba(37,211,102,0.45)] transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#25D366] sm:right-6 sm:bottom-6"
      >
        <MessageCircle className="h-6.5 w-6.5" />
      </a>
    </>
  );
}
