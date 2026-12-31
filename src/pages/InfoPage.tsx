import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { CONTACT } from '../lib/i18n';

const INFO_CONTENT: Record<
  string,
  { titleBn: string; titleEn: string; bodyBn: string[]; bodyEn: string[] }
> = {
  about: {
    titleBn: 'প্রকাশনী পরিচিতি',
    titleEn: 'About Momma Prokashoni',
    bodyBn: [
      'মমমা প্রকাশনী নওগাঁ জেলার বদলগাছী থেকে পরিচালিত একটি মননশীল প্রকাশনা ও অনলাইন বই বিপণন প্রতিষ্ঠান। আমাদের লক্ষ্য হলো পাঠকদের হাতে নির্ভুল, প্রামাণিক ও রুচিশীল বই পৌঁছে দেওয়া।',
      'সিরাতে রাসূল ﷺ, বাংলা সাহিত্য, ইতিহাস, ঐতিহ্য এবং আত্মউন্নয়নমূলক বই প্রকাশ ও বিপণনে আমরা নিরলসভাবে কাজ করে যাচ্ছি।',
    ],
    bodyEn: [
      'Momma Prokashoni is an independent publishing house and online bookstore based in Badalgachhi, Naogaon, dedicated to delivering authentic, thoughtfully edited books to readers across Bangladesh.',
      'Our catalog spans Seerah & Islamic studies, Bengali literature, regional history, and practical self-development, alongside free digital e-books.',
    ],
  },
  activities: {
    titleBn: 'আমাদের কার্যক্রম',
    titleEn: 'Our Activities',
    bodyBn: [
      'নিয়মিত নতুন বই প্রকাশ, পাণ্ডুলিপি সম্পাদনা, গ্রামীণ ও শহরে পাঠচক্র আয়োজন এবং শিক্ষার্থীদের জন্য বিশেষ বই প্যাকেজ সরবরাহ আমাদের প্রধান কার্যক্রম।',
    ],
    bodyEn: [
      'We curate manuscripts, produce archival hardcover and paperback editions, support local reading circles, and distribute discounted student and family book bundles nationwide.',
    ],
  },
  blog: {
    titleBn: 'ব্লগ ও পাঠ-আলোচনা',
    titleEn: 'Journal & Reading Notes',
    bodyBn: [
      'শীঘ্রই মমমা প্রকাশনীর লেখক ও সম্পাদকদের নিয়মিত প্রবন্ধ, বই পর্যালোচনা এবং নতুন প্রকাশনার নেপথ্য গল্প এখানে প্রকাশিত হবে।',
    ],
    bodyEn: [
      'Essays from our authors, book reviews, and behind-the-scenes editorial notes from Badalgachhi are published regularly here.',
    ],
  },
  outlets: {
    titleBn: 'যেখানে বই পাবেন',
    titleEn: 'Where to Find Our Books',
    bodyBn: [
      'আমাদের সরাসরি বিক্রয় ও বিতরণ কেন্দ্র: বদলগাছী, নওগাঁ। পাশাপাশি এই ওয়েবসাইট ও হোয়াটসঅ্যাপ (01795-635872) থেকে দেশের যেকোনো প্রান্তে সরাসরি অর্ডার করতে পারবেন।',
    ],
    bodyEn: [
      'Direct desk & distribution center: Badalgachhi, Naogaon. Orders are also shipped nationwide directly through this website and WhatsApp (01795-635872).',
    ],
  },
  'how-to-order': {
    titleBn: 'কীভাবে অর্ডার করবেন',
    titleEn: 'How to Order',
    bodyBn: [
      '১. পছন্দের বই বা স্পেশাল প্যাকেজ কার্টে যোগ করুন।',
      '২. চেকআউট পেজে আপনার নাম, ফোন নম্বর, ঠিকানা ও ডেলিভারি এলাকা নির্বাচন করুন।',
      '৩. ক্যাশ অন ডেলিভারি অথবা বিকাশ/নগদ পেমেন্ট বেছে নিয়ে অর্ডার নিশ্চিত করুন।',
      '৪. চাইলে এক ক্লিকেই হোয়াটসঅ্যাপে অর্ডার সামারি পাঠিয়ে কনফার্ম করতে পারবেন।',
    ],
    bodyEn: [
      '1. Add your desired books or special packages to the cart.',
      '2. Fill in your name, phone number, delivery address, and zone on Checkout.',
      '3. Choose Cash on Delivery or bKash / Nagad with TrxID.',
      '4. Optionally send the pre-filled summary on WhatsApp for instant confirmation.',
    ],
  },
  'delivery-policy': {
    titleBn: 'ডেলিভারি নীতি',
    titleEn: 'Delivery Policy',
    bodyBn: [
      'নওগাঁ জেলার ভেতরে ডেলিভারি চার্জ ৳ ৬০ (সাধারণত ১–২ কার্যদিবস)।',
      'নওগাঁর বাইরে সারাদেশে ডেলিভারি চার্জ ৳ ১২০ (সাধারণত ৩–৫ কার্যদিবস)।',
    ],
    bodyEn: [
      'Inside Naogaon district: ৳ 60 (typically 1–2 business days).',
      'Nationwide across Bangladesh: ৳ 120 (typically 3–5 business days).',
    ],
  },
  'payment-methods': {
    titleBn: 'পেমেন্ট পদ্ধতি',
    titleEn: 'Payment Methods',
    bodyBn: [
      'ক্যাশ অন ডেলিভারি (বই হাতে পেয়ে মূল্য পরিশোধ)।',
      'বিকাশ ও নগদ পার্সোনাল নম্বর: 01795-635872 (সেন্ড মানি করে TrxID চেকআউটে উল্লেখ করুন)।',
    ],
    bodyEn: [
      'Cash on Delivery (pay upon receiving and inspecting your books).',
      'bKash & Nagad Send Money: 01795-635872 (enter your TrxID during checkout).',
    ],
  },
  'return-policy': {
    titleBn: 'রিটার্ন ও পরিবর্তন নীতি',
    titleEn: 'Return & Replacement Policy',
    bodyBn: [
      'যদি কোনো বইয়ে ছাপাজনিত ত্রুটি, পৃষ্ঠা মিসিং বা পরিবহনকালে ক্ষতিগ্রস্ত হয়, তাহলে বই পাওয়ার ৭ দিনের মধ্যে আমাদের সাথে যোগাযোগ করুন। আমরা কোনো অতিরিক্ত খরচ ছাড়াই নতুন কপি পাঠিয়ে দেব।',
    ],
    bodyEn: [
      'If a book arrives with printing defects, missing pages, or transit damage, contact us within 7 days of delivery for a free replacement copy.',
    ],
  },
};

export function InfoPage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang } = useStore();
  const page = INFO_CONTENT[slug || 'about'] || INFO_CONTENT.about;

  return (
    <main className="min-h-[70vh] bg-[#F8FAFC] py-12">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-[14px] font-medium text-slate-600 hover:text-[#0A7B5C]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{lang === 'bn' ? 'হোমপেজে ফিরুন' : 'Back to Home'}</span>
        </Link>

        <article className="rounded-[10px] border border-[#E2E8F0] bg-white p-6 sm:p-10">
          <h1 className="text-[26px] font-bold text-[#0B2239] sm:text-[30px]">
            {lang === 'bn' ? page.titleBn : page.titleEn}
          </h1>

          <div className="mt-5 space-y-4 text-[15px] leading-[1.8] text-slate-700">
            {(lang === 'bn' ? page.bodyBn : page.bodyEn).map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap gap-4 border-t border-slate-100 pt-6 text-[14px] text-slate-700">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#0A7B5C]" />
              {lang === 'bn' ? CONTACT.addressBn : CONTACT.addressEn}
            </span>
            <a href={CONTACT.telHref} className="flex items-center gap-1.5 font-latin hover:text-[#0A7B5C]">
              <Phone className="h-4 w-4 text-[#0A7B5C]" />
              {CONTACT.phoneDisplayEn}
            </a>
            <a
              href={CONTACT.whatsappHref}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1.5 font-latin hover:text-[#25D366]"
            >
              <MessageCircle className="h-4 w-4 text-[#25D366]" />
              WhatsApp
            </a>
          </div>
        </article>
      </div>
    </main>
  );
}
