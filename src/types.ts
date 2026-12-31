export type Lang = 'bn' | 'en';

export type BookStatus = 'in_stock' | 'pre_order' | 'coming_soon' | 'free_ebook';
export type BookType = 'hardcover' | 'paperback' | 'ebook';
export type BookSection = 'new' | 'popular' | 'upcoming' | 'bestseller';
export type CoverTheme = 'emerald' | 'navy' | 'amber' | 'cream' | 'teal' | 'burgundy';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'cash';
export type PaymentStatus = 'paid' | 'due' | 'partial';
export type DeliveryZone = 'naogaon' | 'outside' | 'direct';

export type ExpenseCategory =
  | 'printing'
  | 'courier'
  | 'marketing'
  | 'packaging'
  | 'salary'
  | 'other';

export type ExpensePaymentMethod = 'cash' | 'bkash' | 'nagad' | 'bank';

export interface Book {
  id: string;
  titleBn: string;
  titleEn: string;
  authorBn: string;
  authorEn: string;
  category: string;
  categoryBn: string;
  categoryEn: string;
  price: number;
  originalPrice: number;
  costPrice?: number;
  stockQty?: number;
  status: BookStatus;
  bookType: BookType;
  sections: BookSection[];
  coverUrl?: string;
  coverTheme: CoverTheme;
  pdfUrl?: string;
  pages?: number;
  editionBn?: string;
  editionEn?: string;
  isbn?: string;
  descriptionBn?: string;
  descriptionEn?: string;
  featured?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookPackage {
  id: string;
  titleBn: string;
  titleEn: string;
  subtitleBn?: string;
  subtitleEn?: string;
  bookCount: number;
  bundlePrice: number;
  regularPrice: number;
  coverUrl?: string;
  includedTitlesBn?: string[];
  includedTitlesEn?: string[];
  inStock: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  id: string;
  kind: 'book' | 'package';
  titleBn: string;
  titleEn: string;
  authorBn?: string;
  authorEn?: string;
  price: number;
  originalPrice?: number;
  qty: number;
  coverUrl?: string;
  coverTheme?: CoverTheme;
  bookCount?: number;
  isPreOrder?: boolean;
}

export interface OrderItem {
  itemId: string;
  kind: 'book' | 'package';
  titleBn: string;
  titleEn: string;
  price: number;
  qty: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  district?: string;
  address: string;
  deliveryZone: DeliveryZone;
  deliveryFee: number;
  discount?: number;
  subtotal: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  paidAmount?: number;
  source?: 'online' | 'manual';
  trxId?: string;
  notes?: string;
  saleDate?: string;
  status: OrderStatus;
  items: OrderItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  paymentMethod: ExpensePaymentMethod;
  expenseDate: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  heroTitleBn: string;
  heroTitleEn: string;
  heroSubtitleBn: string;
  heroSubtitleEn: string;
  noticeBarBn: string;
  noticeBarEn: string;
  noticeBarEnabled: boolean;
  deliveryFeeNaogaon: number;
  deliveryFeeOutside: number;
  bkashNumber: string;
  nagadNumber: string;
  heroImageUrl: string;
  addressBn?: string;
  addressEn?: string;
  phoneNumber?: string;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  displayName?: string;
  email: string;
  phone?: string;
  address?: string;
  role: 'customer' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HeroSlide {
  id: string;
  titleBn: string;
  titleEn?: string;
  subtitleBn?: string;
  subtitleEn?: string;
  imageUrl?: string;
  ctaLabelBn?: string;
  ctaLabelEn?: string;
  ctaHref?: string;
  secondaryLabelBn?: string;
  secondaryLabelEn?: string;
  secondaryHref?: string;
  order: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}
