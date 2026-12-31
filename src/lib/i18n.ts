import type { Lang } from '../types';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatNum(value: number, lang: Lang): string {
  const formatted = value.toLocaleString('en-US');
  return lang === 'bn' ? toBnDigits(formatted) : formatted;
}

export function formatTaka(value: number, lang: Lang): string {
  if (value === 0) {
    return lang === 'bn' ? 'ফ্রি' : 'Free';
  }
  return `৳ ${formatNum(value, lang)}`;
}

export function getDiscountPercent(price: number, originalPrice: number): number {
  if (!originalPrice || originalPrice <= price || price <= 0) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export const CONTACT = {
  brandBn: 'মমমা প্রকাশনী',
  brandEn: 'Momma Prokashoni',
  addressBn: 'বদলগাছী, নওগাঁ',
  addressEn: 'Badalgachhi, Naogaon',
  phoneDisplayBn: '০১৭৯৫-৬৩৫৮৭২',
  phoneDisplayEn: '01795-635872',
  telHref: 'tel:+8801795635872',
  whatsappHref: 'https://wa.me/8801795635872',
};

export const CATEGORIES = [
  { id: 'all', bn: 'সকল বই', en: 'All Books' },
  { id: 'seerah', bn: 'সিরাতে রাসূল ﷺ বিষয়ক বই', en: 'Seerah & Islamic' },
  { id: 'literature', bn: 'সাহিত্য ও উপন্যাস', en: 'Literature & Fiction' },
  { id: 'selfdev', bn: 'আত্মউন্নয়ন', en: 'Self-Development' },
  { id: 'history', bn: 'ইতিহাস ও ঐতিহ্য', en: 'History & Heritage' },
];

export const ORDER_STATUS_LABELS: Record<string, { bn: string; en: string }> = {
  Pending: { bn: 'অপেক্ষমাণ', en: 'Pending' },
  Confirmed: { bn: 'নিশ্চিত', en: 'Confirmed' },
  Processing: { bn: 'প্রস্তুত হচ্ছে', en: 'Processing' },
  Shipped: { bn: 'পথে রয়েছে', en: 'Shipped' },
  Delivered: { bn: 'ডেলিভারি সম্পন্ন', en: 'Delivered' },
  Cancelled: { bn: 'বাতিল', en: 'Cancelled' },
};

export const COPY = {
  searchPlaceholder: {
    bn: 'বই বা লেখকের নাম দিয়ে খুঁজুন...',
    en: 'Search by book title or author...',
  },
  navBooks: { bn: 'সকল বই', en: 'Books' },
  navNew: { bn: 'নতুন বই', en: 'New' },
  navPackages: { bn: 'প্যাকেজ', en: 'Bundles' },
  navEbooks: { bn: 'ই-বুক', en: 'E-books' },
  navAdmin: { bn: 'অ্যাডমিন', en: 'Admin' },
  navAccount: { bn: 'অ্যাকাউন্ট', en: 'Account' },
  cartTitle: { bn: 'আপনার ব্যাগ', en: 'Shopping Cart' },
  cartEmpty: { bn: 'আপনার কার্টটি বর্তমানে খালি।', en: 'Your cart is currently empty.' },
  cartBrowse: { bn: 'বই দেখুন', en: 'Browse Books' },
  subtotal: { bn: 'মোট মূল্য', en: 'Subtotal' },
  checkoutCta: { bn: 'অর্ডার সম্পন্ন করুন', en: 'Proceed to Checkout' },
  addToCart: { bn: 'কার্টে যোগ করুন', en: 'Add to Cart' },
  preOrder: { bn: 'প্রি-অর্ডার', en: 'Pre-order' },
  preOrderBadge: { bn: 'প্রি-অর্ডার', en: 'Pre-order' },
  comingSoon: { bn: 'শীঘ্রই আসছে', en: 'Coming Soon' },
  notifyMe: { bn: 'আমাকে জানান', en: 'Notify Me' },
  notified: { bn: 'তালিকায় যুক্ত', en: 'Saved' },
  ebookOnly: { bn: 'শুধু ই-বুক', en: 'E-book Only' },
  collectFree: { bn: 'সংগ্রহে নিন', en: 'Get Free E-book' },
  addPackage: { bn: 'প্যাকেজ যোগ করুন', en: 'Add Bundle' },
  viewAll: { bn: 'সবগুলো দেখুন', en: 'View All' },
  sectionNew: { bn: 'নতুন প্রকাশিত বই', en: 'Newly Published' },
  sectionPopular: { bn: 'জনপ্রিয় বই', en: 'Popular Books' },
  sectionUpcoming: { bn: 'শীঘ্রই আসছে', en: 'Upcoming Books' },
  sectionPackages: { bn: 'আমাদের স্পেশাল প্যাকেজ', en: 'Special Packages' },
  sectionCategory: { bn: 'বিভাগ অনুযায়ী বই', en: 'Browse by Category' },
  trustHeading: {
    bn: 'আপনার বিশ্বাসই আমাদের সবচেয়ে বড় প্রেরণা',
    en: 'Your trust is our greatest inspiration',
  },
  deliverHeading: {
    bn: 'আমরা যেভাবে আপনার কাছে পৌঁছে দেই',
    en: 'How we deliver to your doorstep',
  },
  heroTrust: [
    { bn: 'সকল ধরনের বই', en: 'All Genres of Books' },
    { bn: 'প্রামাণিক প্রকাশনা', en: 'Authentic Editions' },
    { bn: 'সারাদেশে ডেলিভারি', en: 'Nationwide Delivery' },
  ],
  heroPrimaryCta: { bn: 'বই সম্ভার দেখুন', en: 'Explore Books' },
  heroSecondaryCta: { bn: 'স্পেশাল প্যাকেজ', en: 'Special Bundles' },
  trustCards: [
    {
      titleBn: 'মানসম্পন্ন পণ্য',
      titleEn: 'Quality Printing',
      descBn: 'উন্নত কাগজ, স্পষ্ট ছাপা ও টেকসই বাঁধাইয়ের প্রতিটি বই যাচাই করে পাঠানো হয়।',
      descEn: 'Every volume is inspected for crisp print, durable paper, and archival binding.',
    },
    {
      titleBn: 'সহজ ও নিরাপদ অর্ডার',
      titleEn: 'Simple & Safe Ordering',
      descBn: 'কয়েকটি ধাপে অর্ডার নিশ্চিত করুন এবং প্রয়োজনে সরাসরি হোয়াটসঅ্যাপে কনফার্ম করুন।',
      descEn: 'Complete your order in seconds with optional instant WhatsApp confirmation.',
    },
    {
      titleBn: 'দ্রুত ডেলিভারি ও নিরাপদ পেমেন্ট',
      titleEn: 'Fast Delivery & Payments',
      descBn: 'ক্যাশ অন ডেলিভারি, বিকাশ ও নগদের মাধ্যমে সারাদেশে দ্রুত ও নিরাপদ পেমেন্ট সুবিধা।',
      descEn: 'Pay via Cash on Delivery, bKash, or Nagad with dependable nationwide courier service.',
    },
    {
      titleBn: 'নির্ভরযোগ্য সাপোর্ট',
      titleEn: 'Reliable Support',
      descBn: 'বই নির্বাচন বা অর্ডার সংক্রান্ত যেকোনো প্রশ্নে আমাদের সরাসরি কল বা মেসেজ করুন।',
      descEn: 'Reach our Badalgachhi desk anytime by phone or WhatsApp for personal assistance.',
    },
  ],
  deliverySteps: [
    {
      numBn: '০১',
      numEn: '01',
      titleBn: 'অর্ডার করুন',
      titleEn: 'Place Order',
      descBn: 'পছন্দের বই বা প্যাকেজ কার্টে যোগ করে আপনার ঠিকানা ও ফোন নম্বর দিন।',
      descEn: 'Select your books or bundle and enter your delivery address.',
    },
    {
      numBn: '০২',
      numEn: '02',
      titleBn: 'আমরা প্রস্তুত করি',
      titleEn: 'We Pack with Care',
      descBn: 'প্রতিটি বই নিরাপদে পলি ও শক্ত খামে মোড়ানো হয় যেন ভাঁজ না পড়ে।',
      descEn: 'Every book is wrapped in protective sleeves to arrive spotless.',
    },
    {
      numBn: '০৩',
      numEn: '03',
      titleBn: 'দ্রুত ডেলিভারি',
      titleEn: 'Swift Dispatch',
      descBn: 'বদলগাছী ও নওগাঁসহ দেশের যেকোনো জেলায় নির্ভরযোগ্য কুরিয়ারে পাঠানো হয়।',
      descEn: 'Dispatched promptly from Naogaon to every district in Bangladesh.',
    },
    {
      numBn: '০৪',
      numEn: '04',
      titleBn: 'বই বুঝে নিন',
      titleEn: 'Receive & Read',
      descBn: 'বই হাতে পেয়ে যাচাই করুন এবং ক্যাশ অন ডেলিভারিতে মূল্য পরিশোধ করুন।',
      descEn: 'Inspect your books on arrival and pay comfortably at your doorstep.',
    },
  ],
  footerCol1Title: { bn: 'বিষয় ভিত্তিক', en: 'Explore' },
  footerCol2Title: { bn: 'প্রকাশনী সম্পর্কে', en: 'About Press' },
  footerCol3Title: { bn: 'প্রয়োজনীয় লিংক', en: 'Helpful Links' },
  footerCol4Title: { bn: 'যোগাযোগ', en: 'Contact' },
};
