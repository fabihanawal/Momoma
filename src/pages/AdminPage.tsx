import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  BookOpen,
  Calculator,
  Database,
  Edit3,
  Image as ImageIcon,
  LayoutDashboard,
  MessageCircle,
  Package,
  Plus,
  Printer,
  Search,
  Settings as SettingsIcon,
  ShieldAlert,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { uploadPdfToStorage, uploadPortalImage } from '../lib/mediaUpload';
import { useStore } from '../context/StoreContext';
import { BookCover } from '../components/BookCover';
import { AccountingTab } from '../components/admin/AccountingTab';
import { HeroSlidesTab } from '../components/admin/HeroSlidesTab';
import { MediaTab } from '../components/admin/MediaTab';
import { InvoiceModal } from '../components/admin/InvoiceModal';
import { CATEGORIES, ORDER_STATUS_LABELS, formatNum, formatTaka } from '../lib/i18n';
import { DEFAULT_SETTINGS, DEMO_BOOKS, DEMO_PACKAGES } from '../data/seedData';
import type {
  Book,
  BookPackage,
  BookSection,
  BookStatus,
  BookType,
  CoverTheme,
  DeliveryZone,
  Expense,
  Order,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StoreSettings,
} from '../types';

type AdminTab =
  | 'overview'
  | 'slides'
  | 'accounting'
  | 'books'
  | 'packages'
  | 'orders'
  | 'media'
  | 'settings';

const EMPTY_BOOK: Omit<Book, 'id'> & { id: string } = {
  id: '',
  titleBn: '',
  titleEn: '',
  authorBn: '',
  authorEn: '',
  category: 'seerah',
  categoryBn: 'সিরাতে রাসূল ﷺ বিষয়ক বই',
  categoryEn: 'Seerah & Islamic',
  price: 250,
  originalPrice: 320,
  costPrice: 120,
  stockQty: 50,
  status: 'in_stock',
  bookType: 'hardcover',
  sections: ['new'],
  coverUrl: '',
  coverTheme: 'emerald',
  pdfUrl: '',
  pages: 240,
  editionBn: 'প্রথম সংস্করণ, ২০২৬',
  editionEn: '1st Edition, 2026',
  isbn: '',
  descriptionBn: '',
  descriptionEn: '',
  featured: false,
};

const EMPTY_PKG: BookPackage & { includedTextBn?: string } = {
  id: '',
  titleBn: '',
  titleEn: '',
  subtitleBn: '',
  subtitleEn: '',
  bookCount: 2,
  bundlePrice: 400,
  regularPrice: 500,
  coverUrl: '',
  includedTitlesBn: [],
  includedTitlesEn: [],
  includedTextBn: '',
  inStock: true,
};

export function AdminPage() {
  const {
    lang,
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    books,
    packages,
    heroSlides,
    settings,
    refreshCatalog,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Order filters & modals
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const [showManualOrder, setShowManualOrder] = useState(false);
  const [manualSale, setManualSale] = useState({
    customerName: '',
    customerPhone: '',
    district: 'নওগাঁ',
    address: 'বদলগাছী, নওগাঁ (সরাসরি বিক্রয়)',
    itemTitle: '',
    qty: 1,
    unitPrice: 250,
    deliveryZone: 'direct' as DeliveryZone,
    deliveryFee: 0,
    discount: 0,
    paymentMethod: 'cash' as PaymentMethod,
    paymentStatus: 'paid' as PaymentStatus,
    paidAmount: 250,
    saleDate: new Date().toISOString().slice(0, 10),
    notes: '',
  });
  const [savingManual, setSavingManual] = useState(false);

  // Book editor state
  const [editingBook, setEditingBook] = useState<(Omit<Book, 'id'> & { id: string }) | null>(null);
  const [savingBook, setSavingBook] = useState(false);

  // Package editor state
  const [editingPkg, setEditingPkg] = useState<(BookPackage & { includedTextBn?: string }) | null>(null);
  const [savingPkg, setSavingPkg] = useState(false);

  // Settings form state
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setSettingsForm(settings);
  }, [settings]);

  const loadOrders = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingOrders(true);
    try {
      const snap = await getDocs(query(collection(db, 'orders'), limit(150)));
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<Order, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => b.orderNumber.localeCompare(a.orderNumber));
      setOrders(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'orders');
    } finally {
      setLoadingOrders(false);
    }
  }, [isAdmin]);

  const loadExpenses = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDocs(query(collection(db, 'expenses'), limit(200)));
      const list = snap.docs.map((d) => ({
        ...(d.data() as Omit<Expense, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => b.expenseDate.localeCompare(a.expenseDate));
      setExpenses(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'expenses');
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin && authReady) {
      loadOrders();
      loadExpenses();
    }
  }, [isAdmin, authReady, loadOrders, loadExpenses]);

  const handleSeedDemoData = async () => {
    if (!isAdmin) return;
    setSeeding(true);
    try {
      for (const b of DEMO_BOOKS) {
        const { id, ...rest } = b;
        await setDoc(doc(db, 'books', id), {
          ...rest,
          costPrice: Math.round((rest.price || 200) * 0.5),
          stockQty: rest.status === 'free_ebook' ? 0 : 40,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const p of DEMO_PACKAGES) {
        const { id, ...rest } = p;
        await setDoc(doc(db, 'packages', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await setDoc(doc(db, 'settings', 'storefront'), {
        ...DEFAULT_SETTINGS,
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
      showToast(
        lang === 'bn'
          ? '১২টি ডেমো বই, ৪টি প্যাকেজ ও সেটিংস সফলভাবে যোগ হয়েছে!'
          : 'Seeded 12 demo books, 4 bundles, and storefront settings!',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    } finally {
      setSeeding(false);
    }
  };

  const handleFileUpload = async (
    file: File,
    folder: 'covers' | 'packages' | 'hero' | 'ebooks',
    onUrl: (url: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      if (folder === 'ebooks') {
        const url = await uploadPdfToStorage(file);
        onUrl(url);
        showToast(
          lang === 'bn' ? 'PDF সফলভাবে আপলোড হয়েছে' : 'PDF uploaded successfully',
          'success'
        );
      } else {
        const uploaded = await uploadPortalImage(file, folder);
        onUrl(uploaded.url);
        showToast(
          lang === 'bn'
            ? 'ছবি অপ্টিমাইজ করে সফলভাবে আপলোড হয়েছে!'
            : 'Image optimized and uploaded successfully!',
          'success'
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'STORAGE_UNAVAILABLE') {
        showToast(
          lang === 'bn'
            ? 'সরাসরি PDF আপলোডের জন্য Firebase Storage চালু নেই। দয়া করে Google Drive বা সরাসরি PDF লিংক পেস্ট করুন।'
            : 'Firebase Storage is not enabled for PDFs. Please paste a Google Drive or direct PDF URL.',
          'info'
        );
      } else {
        showToast(
          lang === 'bn'
            ? 'সঠিক ছবি বা PDF ফাইল নির্বাচন করুন।'
            : 'Please select a valid image or PDF file.',
          'error'
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSaveBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    setSavingBook(true);
    try {
      const safeId = (
        editingBook.id.trim() || `book-${Date.now().toString(36)}`
      ).replace(/[^a-zA-Z0-9_-]/g, '-');
      const cat = CATEGORIES.find((c) => c.id === editingBook.category);
      const payload = {
        titleBn: editingBook.titleBn.trim().slice(0, 200),
        titleEn: (editingBook.titleEn.trim() || editingBook.titleBn.trim()).slice(0, 200),
        authorBn: editingBook.authorBn.trim().slice(0, 140),
        authorEn: (editingBook.authorEn.trim() || editingBook.authorBn.trim()).slice(0, 140),
        category: editingBook.category,
        categoryBn: cat?.bn || 'অন্যান্য',
        categoryEn: cat?.en || 'Other',
        price: Math.max(0, Number(editingBook.price) || 0),
        originalPrice: Math.max(0, Number(editingBook.originalPrice) || 0),
        costPrice: Math.max(0, Number(editingBook.costPrice) || 0),
        stockQty: Math.max(0, Number(editingBook.stockQty) || 0),
        status: editingBook.status,
        bookType: editingBook.bookType,
        sections: editingBook.sections.length > 0 ? editingBook.sections : ['new'],
        coverUrl: (editingBook.coverUrl || '').trim().slice(0, 350000),
        coverTheme: editingBook.coverTheme,
        pdfUrl: (editingBook.pdfUrl || '').trim().slice(0, 1000),
        pages: Math.max(0, Number(editingBook.pages) || 0),
        editionBn: (editingBook.editionBn || '').trim().slice(0, 100),
        editionEn: (editingBook.editionEn || '').trim().slice(0, 100),
        isbn: (editingBook.isbn || '').trim().slice(0, 40),
        descriptionBn: (editingBook.descriptionBn || '').trim().slice(0, 3000),
        descriptionEn: (editingBook.descriptionEn || '').trim().slice(0, 3000),
        featured: Boolean(editingBook.featured),
        updatedAt: serverTimestamp(),
      };

      const bookRef = doc(db, 'books', safeId);
      const snap = await getDoc(bookRef);
      if (snap.exists()) {
        await updateDoc(bookRef, payload);
      } else {
        await setDoc(bookRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      await refreshCatalog();
      setEditingBook(null);
      showToast(lang === 'bn' ? 'বইয়ের তথ্য সংরক্ষিত হয়েছে' : 'Book saved', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `books/${editingBook.id || 'new'}`);
    } finally {
      setSavingBook(false);
    }
  };

  const handleDeleteBook = async (id: string, title: string) => {
    if (!window.confirm(lang === 'bn' ? `"${title}" বইটি কি মুছে ফেলতে চান?` : `Delete "${title}"?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'books', id));
      await refreshCatalog();
      showToast(lang === 'bn' ? 'বই মুছে ফেলা হয়েছে' : 'Book deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `books/${id}`);
    }
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    setSavingPkg(true);
    try {
      const safeId = (
        editingPkg.id.trim() || `pkg-${Date.now().toString(36)}`
      ).replace(/[^a-zA-Z0-9_-]/g, '-');
      const includedArr = (editingPkg.includedTextBn || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 15);
      const payload = {
        titleBn: editingPkg.titleBn.trim().slice(0, 200),
        titleEn: (editingPkg.titleEn.trim() || editingPkg.titleBn.trim()).slice(0, 200),
        subtitleBn: (editingPkg.subtitleBn || '').trim().slice(0, 300),
        subtitleEn: (editingPkg.subtitleEn || '').trim().slice(0, 300),
        bookCount: Math.max(1, Number(editingPkg.bookCount) || 1),
        bundlePrice: Math.max(0, Number(editingPkg.bundlePrice) || 0),
        regularPrice: Math.max(0, Number(editingPkg.regularPrice) || 0),
        coverUrl: (editingPkg.coverUrl || '').trim().slice(0, 350000),
        includedTitlesBn: includedArr.length > 0 ? includedArr : editingPkg.includedTitlesBn || [],
        includedTitlesEn: editingPkg.includedTitlesEn || [],
        inStock: Boolean(editingPkg.inStock),
        updatedAt: serverTimestamp(),
      };

      const pkgRef = doc(db, 'packages', safeId);
      const snap = await getDoc(pkgRef);
      if (snap.exists()) {
        await updateDoc(pkgRef, payload);
      } else {
        await setDoc(pkgRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      await refreshCatalog();
      setEditingPkg(null);
      showToast(lang === 'bn' ? 'প্যাকেজ সংরক্ষিত হয়েছে' : 'Bundle saved', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `packages/${editingPkg.id || 'new'}`);
    } finally {
      setSavingPkg(false);
    }
  };

  const handleDeletePackage = async (id: string, title: string) => {
    if (!window.confirm(lang === 'bn' ? `"${title}" প্যাকেজটি কি মুছে ফেলবেন?` : `Delete "${title}"?`)) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'packages', id));
      await refreshCatalog();
      showToast(lang === 'bn' ? 'প্যাকেজ মুছে ফেলা হয়েছে' : 'Bundle deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `packages/${id}`);
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !manualSale.customerName.trim() || !manualSale.itemTitle.trim()) return;
    setSavingManual(true);
    try {
      const subtotal = Math.max(0, manualSale.qty * manualSale.unitPrice);
      const total = Math.max(0, subtotal + manualSale.deliveryFee - manualSale.discount);
      const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
      const orderNumber = `MP-M${new Date().getFullYear().toString().slice(-2)}${suffix}`;
      const orderId = orderNumber.replace(/[^A-Za-z0-9_-]/g, '-');
      const paidAmt =
        manualSale.paymentStatus === 'paid'
          ? total
          : manualSale.paymentStatus === 'due'
            ? 0
            : Math.min(total, Math.max(0, manualSale.paidAmount));

      await setDoc(doc(db, 'orders', orderId), {
        orderNumber,
        userId: user.uid,
        customerName: manualSale.customerName.trim().slice(0, 120),
        customerPhone: (manualSale.customerPhone.trim() || '01795-635872').slice(0, 30),
        customerEmail: (user.email || '').slice(0, 160),
        district: manualSale.district.trim().slice(0, 80),
        address: manualSale.address.trim().slice(0, 500),
        deliveryZone: manualSale.deliveryZone,
        deliveryFee: Math.max(0, Number(manualSale.deliveryFee) || 0),
        discount: Math.max(0, Number(manualSale.discount) || 0),
        subtotal,
        total,
        paymentMethod: manualSale.paymentMethod,
        paymentStatus: manualSale.paymentStatus,
        paidAmount: paidAmt,
        source: 'manual',
        notes: manualSale.notes.trim().slice(0, 500),
        saleDate: manualSale.saleDate,
        status: manualSale.paymentStatus === 'paid' ? 'Delivered' : 'Confirmed',
        items: [
          {
            itemId: 'manual',
            kind: 'book',
            titleBn: manualSale.itemTitle.trim().slice(0, 200),
            titleEn: manualSale.itemTitle.trim().slice(0, 200),
            price: Math.max(0, Number(manualSale.unitPrice) || 0),
            qty: Math.max(1, Number(manualSale.qty) || 1),
          },
        ],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await loadOrders();
      setShowManualOrder(false);
      setManualSale((prev) => ({
        ...prev,
        customerName: '',
        customerPhone: '',
        itemTitle: '',
        qty: 1,
        discount: 0,
        notes: '',
      }));
      showToast(
        lang === 'bn' ? 'ম্যানুয়াল বিক্রয় হিসাবভুক্ত হয়েছে!' : 'Manual sale recorded!',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    } finally {
      setSavingManual(false);
    }
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: Partial<Pick<Order, 'status' | 'paymentStatus' | 'paidAmount'>>
  ) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, ...patch } : o)));
      showToast(lang === 'bn' ? 'অর্ডার আপডেট হয়েছে' : 'Order updated', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  const handleDeleteOrder = async (order: Order) => {
    if (
      !window.confirm(
        lang === 'bn'
          ? `অর্ডার #${order.orderNumber} কি স্থায়ীভাবে মুছে ফেলতে চান?`
          : `Delete order #${order.orderNumber}?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'orders', order.id));
      setOrders((prev) => prev.filter((o) => o.id !== order.id));
      showToast(lang === 'bn' ? 'অর্ডার মুছে ফেলা হয়েছে' : 'Order deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `orders/${order.id}`);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'storefront'), {
        ...settingsForm,
        deliveryFeeNaogaon: Math.max(0, Number(settingsForm.deliveryFeeNaogaon) || 0),
        deliveryFeeOutside: Math.max(0, Number(settingsForm.deliveryFeeOutside) || 0),
        updatedAt: serverTimestamp(),
      });
      await refreshCatalog();
      showToast(lang === 'bn' ? 'পোর্টাল সেটিংস সংরক্ষিত হয়েছে' : 'Settings saved', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/storefront');
    } finally {
      setSavingSettings(false);
    }
  };

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      const statusOk = orderStatusFilter === 'all' || o.status === orderStatusFilter;
      const searchOk =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q);
      return statusOk && searchOk;
    });
  }, [orders, orderSearch, orderStatusFilter]);

  if (!authReady) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#F8FAFC]">
        <p className="text-[14px] text-slate-500">লোড হচ্ছে...</p>
      </main>
    );
  }

  if (!user || !isAdmin) {
    return (
      <main className="min-h-[75vh] bg-[#F8FAFC] px-4 py-16">
        <div className="mx-auto max-w-md rounded-[10px] border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-[#E67E22]">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="text-[22px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'সুরক্ষিত অ্যাডমিন প্যানেল' : 'Protected Admin Portal'}
          </h1>
          <p className="mt-2 text-[14px] text-slate-600">
            {user
              ? lang === 'bn'
                ? `(${user.email}) অনুমোদিত অ্যাডমিন নয়। tayebkjl@gmail.com দিয়ে লগইন করুন।`
                : `(${user.email}) is not authorized. Please sign in with tayebkjl@gmail.com.`
              : lang === 'bn'
                ? 'সম্পূর্ণ পোর্টাল ও হিসাব-নিকাশ পরিচালনা করতে অনুমোদিত জিমেইল (tayebkjl@gmail.com) দিয়ে লগইন করুন।'
                : 'Sign in with tayebkjl@gmail.com to manage the bookstore and accounts.'}
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 w-full rounded-[6px] bg-[#0A7B5C] px-5 py-3 text-[14px] font-semibold text-white hover:bg-[#08634A]"
          >
            {lang === 'bn' ? 'গুগল দিয়ে অ্যাডমিন লগইন' : 'Admin Sign in with Google'}
          </button>
        </div>
      </main>
    );
  }

  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const totalSales = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.total, 0);
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalSales - totalExpenses;

  const toggleSection = (sec: BookSection) => {
    if (!editingBook) return;
    const has = editingBook.sections.includes(sec);
    setEditingBook({
      ...editingBook,
      sections: has
        ? editingBook.sections.filter((s) => s !== sec)
        : [...editingBook.sections, sec],
    });
  };

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-8">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        {/* Admin Top Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[24px] font-bold text-[#0B2239] sm:text-[28px]">
              {lang === 'bn' ? 'মমমা প্রকাশনী — অ্যাডমিন ও হিসাব প্যানেল' : 'Admin & Accounting Dashboard'}
            </h1>
            <p className="font-latin text-[13px] text-slate-500">
              {lang === 'bn' ? 'অ্যাডমিন আইডি:' : 'Admin ID:'} {user.email}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeedDemoData}
            disabled={seeding}
            className="inline-flex items-center gap-2 rounded-[6px] bg-[#0B2239] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#133252] disabled:opacity-60"
          >
            <Database className="h-4 w-4 text-[#E67E22]" />
            <span>
              {seeding
                ? lang === 'bn'
                  ? 'সিড হচ্ছে...'
                  : 'Seeding...'
                : lang === 'bn'
                  ? 'ডেমো ডেটা সিড করুন'
                  : 'Seed Demo Data'}
            </span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="mb-6 flex gap-1.5 overflow-x-auto border-b border-[#E2E8F0] pb-2 no-scrollbar">
          {[
            { id: 'overview', icon: LayoutDashboard, bn: 'ওভারভিউ', en: 'Overview' },
            { id: 'slides', icon: SlidersHorizontal, bn: 'স্লাইডশো', en: 'Slideshow' },
            { id: 'accounting', icon: Calculator, bn: 'হিসাব-নিকাশ', en: 'Accounting' },
            { id: 'books', icon: BookOpen, bn: 'বই সমূহ', en: 'Books' },
            { id: 'packages', icon: Package, bn: 'প্যাকেজ', en: 'Packages' },
            { id: 'orders', icon: ShoppingBag, bn: 'অর্ডার ও বিক্রয়', en: 'Orders' },
            { id: 'media', icon: ImageIcon, bn: 'ছবি ও মিডিয়া', en: 'Media' },
            { id: 'settings', icon: SettingsIcon, bn: 'পোর্টাল সেটিংস', en: 'Settings' },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as AdminTab)}
                className={`inline-flex items-center gap-2 rounded-[6px] px-4 py-2 text-[14px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#0A7B5C] text-white'
                    : 'text-slate-600 hover:bg-white hover:text-[#0B2239]'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item[lang]}</span>
              </button>
            );
          })}
        </div>

        {/* Overview Tab */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
                <p className="text-[13px] text-slate-500">{lang === 'bn' ? 'মোট বই / প্যাকেজ' : 'Books / Bundles'}</p>
                <p className="tabular-nums mt-2 text-[26px] font-bold text-[#0B2239]">
                  {formatNum(books.length, lang)} / {formatNum(packages.length, lang)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
                <p className="text-[13px] text-slate-500">{lang === 'bn' ? 'অপেক্ষমাণ অর্ডার' : 'Pending Orders'}</p>
                <p className="tabular-nums mt-2 text-[26px] font-bold text-[#E67E22]">
                  {formatNum(pendingOrdersCount, lang)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5">
                <p className="text-[13px] text-slate-500">{lang === 'bn' ? 'মোট বিক্রয়' : 'Total Sales'}</p>
                <p className="tabular-nums mt-2 text-[26px] font-bold text-[#0A7B5C]">
                  {formatTaka(totalSales, lang)}
                </p>
              </div>
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#0B2239] p-5 text-white">
                <p className="text-[13px] text-slate-300">{lang === 'bn' ? 'নিট ব্যালেন্স (বিক্রয় - খরচ)' : 'Net Balance'}</p>
                <p className="tabular-nums mt-2 text-[26px] font-bold text-[#4ADE80]">
                  {formatTaka(netBalance, lang)}
                </p>
              </div>
            </div>

            <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-6">
              <h2 className="text-[16px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'দ্রুত কার্যক্রম' : 'Quick Actions'}
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBook({ ...EMPTY_BOOK });
                    setTab('books');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#08634A]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{lang === 'bn' ? 'নতুন বই যোগ করুন' : 'Add Book'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowManualOrder(true);
                    setTab('orders');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E67E22] px-4 py-2 text-[14px] font-semibold text-white hover:bg-[#CF6D17]"
                >
                  <Plus className="h-4 w-4" />
                  <span>{lang === 'bn' ? 'ম্যানুয়াল বিক্রয় এন্ট্রি' : 'Manual Sale'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('accounting')}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-4 py-2 text-[14px] font-semibold text-[#0B2239] hover:border-[#0A7B5C]"
                >
                  <Calculator className="h-4 w-4 text-[#0A7B5C]" />
                  <span>{lang === 'bn' ? 'হিসাব-নিকাশ খুলুন' : 'Open Accounting'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('slides')}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-4 py-2 text-[14px] font-semibold text-[#0B2239] hover:border-[#0A7B5C]"
                >
                  <SlidersHorizontal className="h-4 w-4 text-[#0A7B5C]" />
                  <span>{lang === 'bn' ? 'স্লাইডশো সম্পাদনা' : 'Manage Slideshow'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('media')}
                  className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-4 py-2 text-[14px] font-semibold text-[#0B2239] hover:border-[#0A7B5C]"
                >
                  <ImageIcon className="h-4 w-4 text-[#0A7B5C]" />
                  <span>{lang === 'bn' ? 'ছবি আপলোড / গ্যালারি' : 'Media Library'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hero Slideshow Tab */}
        {tab === 'slides' && (
          <HeroSlidesTab
            lang={lang}
            slides={heroSlides}
            onRefresh={refreshCatalog}
            onToast={showToast}
          />
        )}

        {/* Accounting Tab */}
        {tab === 'accounting' && (
          <AccountingTab
            lang={lang}
            orders={orders}
            expenses={expenses}
            books={books}
            onRefreshExpenses={loadExpenses}
            onToast={showToast}
          />
        )}

        {/* Books CRUD Tab */}
        {tab === 'books' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'বই তালিকা ও স্টক' : 'Books & Inventory'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingBook({ ...EMPTY_BOOK })}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
              >
                <Plus className="h-4 w-4" />
                <span>{lang === 'bn' ? 'নতুন বই' : 'Add Book'}</span>
              </button>
            </div>

            {editingBook && (
              <form
                onSubmit={handleSaveBook}
                className="rounded-[8px] border border-[#0A7B5C]/30 bg-white p-5 sm:p-6"
              >
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-[16px] font-bold text-[#0B2239]">
                    {editingBook.id
                      ? lang === 'bn'
                        ? 'বই সম্পাদনা করুন'
                        : 'Edit Book'
                      : lang === 'bn'
                        ? 'নতুন বই যোগ করুন'
                        : 'Create New Book'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingBook(null)}
                    className="rounded p-1 text-slate-400 hover:bg-slate-100"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-9">
                    <input
                      required
                      placeholder="বইয়ের নাম (বাংলা) *"
                      value={editingBook.titleBn}
                      onChange={(e) => setEditingBook({ ...editingBook, titleBn: e.target.value })}
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      placeholder="Book Title (English)"
                      value={editingBook.titleEn}
                      onChange={(e) => setEditingBook({ ...editingBook, titleEn: e.target.value })}
                      className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      required
                      placeholder="লেখকের নাম (বাংলা) *"
                      value={editingBook.authorBn}
                      onChange={(e) => setEditingBook({ ...editingBook, authorBn: e.target.value })}
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      placeholder="Author Name (English)"
                      value={editingBook.authorEn}
                      onChange={(e) => setEditingBook({ ...editingBook, authorEn: e.target.value })}
                      className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <select
                      value={editingBook.category}
                      onChange={(e) => setEditingBook({ ...editingBook, category: e.target.value })}
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    >
                      {CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.bn}
                        </option>
                      ))}
                    </select>
                    <select
                      value={editingBook.status}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, status: e.target.value as BookStatus })
                      }
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    >
                      <option value="in_stock">স্টকে আছে (In Stock)</option>
                      <option value="pre_order">প্রি-অর্ডার (Pre-order)</option>
                      <option value="coming_soon">শীঘ্রই আসছে (Coming Soon)</option>
                      <option value="free_ebook">ফ্রি ই-বুক (Free E-book)</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      placeholder="বিক্রয় মূল্য (৳)"
                      value={editingBook.price}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, price: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="গায়ের মূল্য / পূর্বমূল্য (৳)"
                      value={editingBook.originalPrice}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, originalPrice: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="ছাপা / ক্রয় খরচ (৳)"
                      value={editingBook.costPrice ?? 0}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, costPrice: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="স্টক সংখ্যা (কপি)"
                      value={editingBook.stockQty ?? 0}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, stockQty: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <select
                      value={editingBook.bookType}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, bookType: e.target.value as BookType })
                      }
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    >
                      <option value="hardcover">হার্ডকভার</option>
                      <option value="paperback">পেপারব্যাক</option>
                      <option value="ebook">ই-বুক (PDF)</option>
                    </select>
                    <select
                      value={editingBook.coverTheme}
                      onChange={(e) =>
                        setEditingBook({
                          ...editingBook,
                          coverTheme: e.target.value as CoverTheme,
                        })
                      }
                      className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    >
                      <option value="emerald">কভার থিম: এমারেল্ড</option>
                      <option value="navy">কভার থিম: নেভি</option>
                      <option value="amber">কভার থিম: অ্যাম্বার</option>
                      <option value="cream">কভার থিম: ক্রিম</option>
                      <option value="teal">কভার থিম: টিল</option>
                      <option value="burgundy">কভার থিম: বার্গান্ডি</option>
                    </select>

                    {/* Cover URL + Upload + Clear */}
                    <div className="flex flex-wrap gap-2 sm:col-span-2">
                      <input
                        placeholder="কভার ছবির URL (অথবা আপলোড করুন)"
                        value={editingBook.coverUrl || ''}
                        onChange={(e) =>
                          setEditingBook({ ...editingBook, coverUrl: e.target.value })
                        }
                        className="font-latin h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
                      />
                      <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-semibold text-[#0B2239] hover:border-[#0A7B5C] whitespace-nowrap">
                        <Upload className="h-4 w-4" />
                        <span>{uploading ? '...' : lang === 'bn' ? 'আপলোড' : 'Upload'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleFileUpload(file, 'covers', (url) =>
                                setEditingBook((prev) =>
                                  prev ? { ...prev, coverUrl: url } : null
                                )
                              );
                            }
                          }}
                        />
                      </label>
                      {editingBook.coverUrl && (
                        <button
                          type="button"
                          onClick={() => setEditingBook({ ...editingBook, coverUrl: '' })}
                          className="h-10 rounded-[6px] border border-red-200 px-3 text-[12px] font-semibold text-red-600 hover:bg-red-50"
                        >
                          {lang === 'bn' ? 'ছবি সরান' : 'Clear'}
                        </button>
                      )}
                    </div>

                    {/* PDF URL + Upload */}
                    <div className="flex gap-2 sm:col-span-2">
                      <input
                        placeholder="ই-বুক PDF লিংক (ঐচ্ছিক)"
                        value={editingBook.pdfUrl || ''}
                        onChange={(e) =>
                          setEditingBook({ ...editingBook, pdfUrl: e.target.value })
                        }
                        className="font-latin h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
                      />
                      <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-semibold whitespace-nowrap">
                        <Upload className="h-4 w-4" />
                        <span>PDF</span>
                        <input
                          type="file"
                          accept="application/pdf"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleFileUpload(file, 'ebooks', (url) =>
                                setEditingBook((prev) =>
                                  prev ? { ...prev, pdfUrl: url } : null
                                )
                              );
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-[13px] sm:col-span-2">
                      <span className="font-semibold text-slate-600">সেকশন:</span>
                      {[
                        { id: 'new', bn: 'নতুন প্রকাশিত' },
                        { id: 'popular', bn: 'জনপ্রিয়' },
                        { id: 'upcoming', bn: 'শীঘ্রই আসছে' },
                        { id: 'bestseller', bn: 'বেস্টসেলার' },
                      ].map((sec) => (
                        <label key={sec.id} className="flex items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={editingBook.sections.includes(sec.id as BookSection)}
                            onChange={() => toggleSection(sec.id as BookSection)}
                            className="accent-[#0A7B5C]"
                          />
                          <span>{sec.bn}</span>
                        </label>
                      ))}
                    </div>

                    <textarea
                      rows={3}
                      placeholder="বই পরিচিতি (বাংলা)"
                      value={editingBook.descriptionBn || ''}
                      onChange={(e) =>
                        setEditingBook({ ...editingBook, descriptionBn: e.target.value })
                      }
                      className="rounded-[6px] border border-[#E2E8F0] p-3 text-[14px] sm:col-span-2"
                    />
                  </div>

                  {/* Live Cover Preview */}
                  <div className="flex flex-col items-center lg:col-span-3">
                    <p className="mb-2 text-[12px] font-semibold text-slate-500">
                      {lang === 'bn' ? 'কভার প্রিভিউ' : 'Live Preview'}
                    </p>
                    <div className="w-40">
                      <BookCover
                        titleBn={editingBook.titleBn || 'বইয়ের নাম'}
                        titleEn={editingBook.titleEn || 'Book Title'}
                        authorBn={editingBook.authorBn || 'লেখক'}
                        authorEn={editingBook.authorEn || 'Author'}
                        coverUrl={editingBook.coverUrl}
                        coverTheme={editingBook.coverTheme}
                        lang={lang}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
                  <button
                    type="button"
                    onClick={() => setEditingBook(null)}
                    className="rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold text-slate-700"
                  >
                    {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={savingBook}
                    className="rounded-[6px] bg-[#0A7B5C] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
                  >
                    {savingBook ? '...' : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Book'}
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-[8px] border border-[#E2E8F0] bg-white">
              <table className="w-full text-left text-[14px]">
                <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[12px] font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">{lang === 'bn' ? 'বই' : 'Book'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'বিক্রয় / খরচ' : 'Price / Cost'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'স্টক' : 'Stock'}</th>
                    <th className="px-4 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                    <th className="px-4 py-3 text-right">{lang === 'bn' ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {books.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 shrink-0">
                            <BookCover
                              titleBn={b.titleBn}
                              titleEn={b.titleEn}
                              authorBn={b.authorBn}
                              authorEn={b.authorEn}
                              coverUrl={b.coverUrl}
                              coverTheme={b.coverTheme}
                              lang={lang}
                              compact
                              showPublisher={false}
                            />
                          </div>
                          <div>
                            <p className="font-semibold text-[#0F172A]">{b.titleBn}</p>
                            <p className="text-[12px] text-slate-500">{b.authorBn}</p>
                          </div>
                        </div>
                      </td>
                      <td className="tabular-nums px-4 py-3">
                        <span className="font-semibold text-[#0A7B5C]">
                          {b.status === 'free_ebook' ? formatTaka(0, lang) : formatTaka(b.price, lang)}
                        </span>
                        {b.costPrice ? (
                          <span className="block text-[11px] text-slate-400">
                            {lang === 'bn' ? 'খরচ:' : 'Cost:'} {formatTaka(b.costPrice, lang)}
                          </span>
                        ) : null}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-[13px] font-medium text-slate-700">
                        {b.status === 'free_ebook'
                          ? '∞'
                          : `${formatNum(b.stockQty || 0, lang)} কপি`}
                      </td>
                      <td className="px-4 py-3 text-[13px] text-slate-600">{b.status}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingBook({ ...b })}
                            className="rounded p-1.5 text-slate-600 hover:bg-slate-100 hover:text-[#0A7B5C]"
                            aria-label="Edit book"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteBook(b.id, b.titleBn)}
                            className="rounded p-1.5 text-slate-600 hover:bg-red-50 hover:text-red-600"
                            aria-label="Delete book"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Packages Tab */}
        {tab === 'packages' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'স্পেশাল প্যাকেজ সমূহ' : 'Special Packages'}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPkg({ ...EMPTY_PKG })}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
              >
                <Plus className="h-4 w-4" />
                <span>{lang === 'bn' ? 'নতুন প্যাকেজ' : 'Add Package'}</span>
              </button>
            </div>

            {editingPkg && (
              <form
                onSubmit={handleSavePackage}
                className="rounded-[8px] border border-[#0A7B5C]/30 bg-white p-5 sm:p-6"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <input
                    required
                    placeholder="প্যাকেজের নাম (বাংলা) *"
                    value={editingPkg.titleBn}
                    onChange={(e) => setEditingPkg({ ...editingPkg, titleBn: e.target.value })}
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <input
                    placeholder="Package Title (English)"
                    value={editingPkg.titleEn}
                    onChange={(e) => setEditingPkg({ ...editingPkg, titleEn: e.target.value })}
                    className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <input
                    placeholder="সংক্ষিপ্ত বিবরণ (বাংলা)"
                    value={editingPkg.subtitleBn || ''}
                    onChange={(e) => setEditingPkg({ ...editingPkg, subtitleBn: e.target.value })}
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="মোট বইয়ের সংখ্যা"
                    value={editingPkg.bookCount}
                    onChange={(e) =>
                      setEditingPkg({ ...editingPkg, bookCount: Number(e.target.value) })
                    }
                    className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      placeholder="প্যাকেজ মূল্য (৳)"
                      value={editingPkg.bundlePrice}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, bundlePrice: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="সাধারণ মূল্য (৳)"
                      value={editingPkg.regularPrice}
                      onChange={(e) =>
                        setEditingPkg({ ...editingPkg, regularPrice: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 sm:col-span-2">
                    <input
                      placeholder="প্যাকেজ ছবির URL"
                      value={editingPkg.coverUrl || ''}
                      onChange={(e) => setEditingPkg({ ...editingPkg, coverUrl: e.target.value })}
                      className="font-latin h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
                    />
                    <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[13px] font-semibold">
                      <Upload className="h-4 w-4" />
                      <span>আপলোড</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleFileUpload(file, 'packages', (url) =>
                              setEditingPkg((prev) => (prev ? { ...prev, coverUrl: url } : null))
                            );
                          }
                        }}
                      />
                    </label>
                    {editingPkg.coverUrl && (
                      <button
                        type="button"
                        onClick={() => setEditingPkg({ ...editingPkg, coverUrl: '' })}
                        className="h-10 rounded-[6px] border border-red-200 px-3 text-[12px] font-semibold text-red-600"
                      >
                        ছবি সরান
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={3}
                    placeholder="অন্তর্ভুক্ত বইসমূহ (প্রতি লাইনে একটি বইয়ের নাম লিখুন)"
                    value={editingPkg.includedTextBn ?? (editingPkg.includedTitlesBn || []).join('\n')}
                    onChange={(e) =>
                      setEditingPkg({ ...editingPkg, includedTextBn: e.target.value })
                    }
                    className="rounded-[6px] border border-[#E2E8F0] p-3 text-[14px] sm:col-span-2"
                  />
                  <label className="flex items-center gap-2 text-[14px] font-medium">
                    <input
                      type="checkbox"
                      checked={editingPkg.inStock}
                      onChange={(e) => setEditingPkg({ ...editingPkg, inStock: e.target.checked })}
                      className="accent-[#0A7B5C]"
                    />
                    <span>{lang === 'bn' ? 'স্টকে আছে (বিক্রয়ের জন্য চালু)' : 'In Stock'}</span>
                  </label>
                </div>
                <div className="mt-4 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingPkg(null)}
                    className="rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold"
                  >
                    {lang === 'bn' ? 'বাতিল' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={savingPkg}
                    className="rounded-[6px] bg-[#0A7B5C] px-5 py-2 text-[13px] font-semibold text-white"
                  >
                    {savingPkg ? '...' : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save'}
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {packages.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white"
                >
                  {p.coverUrl && (
                    <img
                      src={p.coverUrl}
                      alt={p.titleBn}
                      referrerPolicy="no-referrer"
                      className="aspect-[16/9] w-full object-cover"
                    />
                  )}
                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <p className="text-[12px] font-medium text-[#0A7B5C]">
                        {formatNum(p.bookCount, lang)}টি বই · {p.inStock ? 'স্টকে আছে' : 'স্টক শেষ'}
                      </p>
                      <h3 className="mt-1 text-[15px] font-bold text-[#0B2239]">{p.titleBn}</h3>
                      <p className="tabular-nums mt-1 text-[14px] font-semibold text-slate-700">
                        {formatTaka(p.bundlePrice, lang)}{' '}
                        <span className="text-[12px] text-slate-400 line-through">
                          {formatTaka(p.regularPrice, lang)}
                        </span>
                      </p>
                    </div>
                    <div className="mt-3 flex justify-end gap-3 border-t border-slate-100 pt-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPkg({
                            ...p,
                            includedTextBn: (p.includedTitlesBn || []).join('\n'),
                          })
                        }
                        className="text-[13px] font-semibold text-[#0A7B5C]"
                      >
                        সম্পাদনা
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePackage(p.id, p.titleBn)}
                        className="text-[13px] font-semibold text-red-600"
                      >
                        মুছুন
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Orders & Manual Sales Tab */}
        {tab === 'orders' && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[18px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'অর্ডার ও ম্যানুয়াল বিক্রয় তালিকা' : 'Orders & Manual Sales'}
              </h2>
              <button
                type="button"
                onClick={() => setShowManualOrder((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#E67E22] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#CF6D17]"
              >
                <Plus className="h-4 w-4" />
                <span>{lang === 'bn' ? 'নতুন ম্যানুয়াল বিক্রয়' : 'Add Manual Sale'}</span>
              </button>
            </div>

            {showManualOrder && (
              <form
                onSubmit={handleCreateManualOrder}
                className="rounded-[8px] border border-[#E67E22]/40 bg-white p-5"
              >
                <h3 className="mb-3 text-[15px] font-bold text-[#0B2239]">
                  {lang === 'bn'
                    ? 'ফোন / হোয়াটসঅ্যাপ / সরাসরি দোকান বিক্রয় এন্ট্রি'
                    : 'Record Walk-in / Phone Sale'}
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <input
                    required
                    placeholder="ক্রেতার নাম *"
                    value={manualSale.customerName}
                    onChange={(e) => setManualSale({ ...manualSale, customerName: e.target.value })}
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <input
                    placeholder="মোবাইল নম্বর"
                    value={manualSale.customerPhone}
                    onChange={(e) =>
                      setManualSale({ ...manualSale, customerPhone: e.target.value })
                    }
                    className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <input
                    type="date"
                    value={manualSale.saleDate}
                    onChange={(e) => setManualSale({ ...manualSale, saleDate: e.target.value })}
                    className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <input
                    required
                    placeholder="বই / প্যাকেজের নাম *"
                    value={manualSale.itemTitle}
                    onChange={(e) => setManualSale({ ...manualSale, itemTitle: e.target.value })}
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] sm:col-span-2"
                  />
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={1}
                      placeholder="কপি"
                      value={manualSale.qty}
                      onChange={(e) =>
                        setManualSale({ ...manualSale, qty: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 w-20 rounded-[6px] border border-[#E2E8F0] px-2 text-[14px]"
                    />
                    <input
                      type="number"
                      min={0}
                      placeholder="একক দাম (৳)"
                      value={manualSale.unitPrice}
                      onChange={(e) =>
                        setManualSale({ ...manualSale, unitPrice: Number(e.target.value) })
                      }
                      className="tabular-nums h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                    />
                  </div>
                  <input
                    type="number"
                    min={0}
                    placeholder="ছাড় / ডিসকাউন্ট (৳)"
                    value={manualSale.discount}
                    onChange={(e) =>
                      setManualSale({ ...manualSale, discount: Number(e.target.value) })
                    }
                    className="tabular-nums h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  />
                  <select
                    value={manualSale.paymentMethod}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        paymentMethod: e.target.value as PaymentMethod,
                      })
                    }
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  >
                    <option value="cash">নগদ (Cash)</option>
                    <option value="bkash">বিকাশ</option>
                    <option value="nagad">নগদ (Nagad)</option>
                    <option value="cod">ক্যাশ অন ডেলিভারি</option>
                  </select>
                  <select
                    value={manualSale.paymentStatus}
                    onChange={(e) =>
                      setManualSale({
                        ...manualSale,
                        paymentStatus: e.target.value as PaymentStatus,
                      })
                    }
                    className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                  >
                    <option value="paid">পরিশোধিত (Paid)</option>
                    <option value="due">বকেয়া (Due)</option>
                    <option value="partial">আংশিক পরিশোধ</option>
                  </select>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="tabular-nums text-[15px] font-bold text-[#0A7B5C]">
                    মোট বিল: ৳{' '}
                    {Math.max(
                      0,
                      manualSale.qty * manualSale.unitPrice +
                        manualSale.deliveryFee -
                        manualSale.discount
                    )}
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowManualOrder(false)}
                      className="rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={savingManual}
                      className="rounded-[6px] bg-[#0A7B5C] px-5 py-2 text-[13px] font-semibold text-white"
                    >
                      {savingManual ? '...' : 'বিক্রয় সংরক্ষণ করুন'}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* Search & Status Filters */}
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  placeholder="অর্ডার নং, নাম বা মোবাইল দিয়ে খুঁজুন..."
                  className="h-10 w-full rounded-[6px] border border-[#E2E8F0] bg-white pl-9 pr-3 text-[14px]"
                />
              </div>
              <select
                value={orderStatusFilter}
                onChange={(e) => setOrderStatusFilter(e.target.value)}
                className="h-10 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px]"
              >
                <option value="all">সকল স্ট্যাটাস</option>
                {Object.keys(ORDER_STATUS_LABELS).map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_LABELS[st][lang]}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3">
              {loadingOrders ? (
                <p className="rounded-[8px] border border-[#E2E8F0] bg-white py-10 text-center text-[14px] text-slate-500">
                  অর্ডার লোড হচ্ছে...
                </p>
              ) : filteredOrders.length === 0 ? (
                <p className="rounded-[8px] border border-[#E2E8F0] bg-white py-12 text-center text-[14px] text-slate-500">
                  কোনো অর্ডার পাওয়া যায়নি।
                </p>
              ) : (
                filteredOrders.map((order) => {
                  const cleanPhone = order.customerPhone.replace(/[^\d]/g, '');
                  const waLink = `https://wa.me/${cleanPhone.startsWith('88') ? cleanPhone : `88${cleanPhone}`}?text=${encodeURIComponent(
                    `আসসালামু আলাইকুম ${order.customerName}, মমমা প্রকাশনী থেকে আপনার অর্ডার #${order.orderNumber} বিষয়ে জানাচ্ছি।`
                  )}`;
                  const isPaid =
                    order.paymentStatus === 'paid' || order.status === 'Delivered';

                  return (
                    <div
                      key={order.id}
                      className="rounded-[8px] border border-[#E2E8F0] bg-white p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                        <div>
                          <span className="font-latin font-bold text-[#0B2239]">
                            #{order.orderNumber}
                          </span>
                          <span className="mx-2 text-slate-300">·</span>
                          <span className="font-semibold text-[#0F172A]">{order.customerName}</span>
                          <span className="font-latin ml-2 text-[13px] text-slate-600">
                            {order.customerPhone}
                          </span>
                          {order.source === 'manual' && (
                            <span className="ml-2 text-[11px] font-semibold text-[#E67E22]">
                              · ম্যানুয়াল
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleUpdateOrder(order.id, {
                                status: e.target.value as OrderStatus,
                              })
                            }
                            className="h-8.5 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 text-[12px] font-semibold"
                          >
                            {Object.keys(ORDER_STATUS_LABELS).map((st) => (
                              <option key={st} value={st}>
                                {ORDER_STATUS_LABELS[st][lang]}
                              </option>
                            ))}
                          </select>

                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateOrder(order.id, {
                                paymentStatus: isPaid ? 'due' : 'paid',
                                paidAmount: isPaid ? 0 : order.total,
                              })
                            }
                            className={`h-8.5 rounded-[6px] px-2.5 text-[12px] font-semibold ${
                              isPaid
                                ? 'bg-[#0A7B5C]/10 text-[#0A7B5C]'
                                : 'bg-amber-50 text-[#C26510]'
                            }`}
                          >
                            {isPaid ? 'পরিশোধিত' : 'বকেয়া → Paid'}
                          </button>

                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex h-8.5 items-center gap-1 rounded-[6px] border border-[#E2E8F0] px-2.5 text-[12px] font-semibold text-[#0B2239] hover:bg-slate-50"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>মেমো</span>
                          </button>

                          <a
                            href={waLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8.5 items-center gap-1 rounded-[6px] bg-[#25D366] px-2.5 text-[12px] font-semibold text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>

                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(order)}
                            className="inline-flex h-8.5 items-center justify-center rounded-[6px] border border-red-100 px-2 text-red-600 hover:bg-red-50"
                            aria-label="Delete order"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3 text-[13px] text-slate-700">
                        <div>
                          <p>
                            {order.items
                              .map((it) => `${it.titleBn} × ${it.qty}`)
                              .join(', ')}
                          </p>
                          <p className="mt-0.5 text-[12px] text-slate-500">
                            {order.address} · {order.paymentMethod.toUpperCase()}
                            {order.trxId ? ` · TrxID: ${order.trxId}` : ''}
                          </p>
                        </div>
                        <span className="tabular-nums text-[16px] font-bold text-[#0A7B5C]">
                          {formatTaka(order.total, lang)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Media Gallery Tab */}
        {tab === 'media' && (
          <MediaTab
            lang={lang}
            onSetHeroImage={async (url) => {
              const updated = { ...settingsForm, heroImageUrl: url };
              setSettingsForm(updated);
              await setDoc(doc(db, 'settings', 'storefront'), {
                ...updated,
                updatedAt: serverTimestamp(),
              });
              await refreshCatalog();
              showToast('হিরো ব্যানার ছবি আপডেট হয়েছে!', 'success');
            }}
            onToast={showToast}
          />
        )}

        {/* Portal Settings Tab */}
        {tab === 'settings' && (
          <form
            onSubmit={handleSaveSettings}
            className="max-w-3xl space-y-5 rounded-[8px] border border-[#E2E8F0] bg-white p-6"
          >
            <h2 className="text-[18px] font-bold text-[#0B2239]">
              {lang === 'bn'
                ? 'হিরো ব্যানার, নোটিশ ও যোগাযোগ সেটিংস'
                : 'Storefront Content & Settings'}
            </h2>

            {/* Hero Image Upload & Preview */}
            <div className="space-y-2 rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <label className="block text-[13px] font-semibold text-[#0B2239]">
                হিরো ব্যানার ছবি
              </label>
              {settingsForm.heroImageUrl && (
                <img
                  src={settingsForm.heroImageUrl}
                  alt="Hero preview"
                  referrerPolicy="no-referrer"
                  className="h-36 w-full rounded-[6px] object-cover"
                />
              )}
              <div className="flex flex-wrap gap-2">
                <input
                  value={settingsForm.heroImageUrl}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroImageUrl: e.target.value })
                  }
                  placeholder="হিরো ব্যানার ছবির URL"
                  className="font-latin h-10 flex-1 rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[13px]"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#0B2239] px-3.5 text-[13px] font-semibold text-white">
                  <Upload className="h-4 w-4" />
                  <span>{uploading ? '...' : 'আপলোড'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleFileUpload(file, 'hero', (url) =>
                          setSettingsForm((prev) => ({ ...prev, heroImageUrl: url }))
                        );
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  হিরো শিরোনাম (বাংলা)
                </label>
                <input
                  value={settingsForm.heroTitleBn}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroTitleBn: e.target.value })}
                  className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  Hero Title (English)
                </label>
                <input
                  value={settingsForm.heroTitleEn}
                  onChange={(e) => setSettingsForm({ ...settingsForm, heroTitleEn: e.target.value })}
                  className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  হিরো উপ-শিরোনাম (বাংলা)
                </label>
                <textarea
                  rows={2}
                  value={settingsForm.heroSubtitleBn}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, heroSubtitleBn: e.target.value })
                  }
                  className="w-full rounded-[6px] border border-[#E2E8F0] p-3 text-[14px]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 flex items-center gap-2 text-[12px] font-semibold text-slate-600">
                  <input
                    type="checkbox"
                    checked={settingsForm.noticeBarEnabled}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, noticeBarEnabled: e.target.checked })
                    }
                    className="accent-[#0A7B5C]"
                  />
                  <span>শীর্ষ নোটিশ বার চালু রাখুন</span>
                </label>
                <input
                  value={settingsForm.noticeBarBn}
                  onChange={(e) => setSettingsForm({ ...settingsForm, noticeBarBn: e.target.value })}
                  className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  নওগাঁ জেলার ভেতরে ডেলিভারি (৳)
                </label>
                <input
                  type="number"
                  value={settingsForm.deliveryFeeNaogaon}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, deliveryFeeNaogaon: Number(e.target.value) })
                  }
                  className="tabular-nums h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  নওগাঁর বাইরে ডেলিভারি (৳)
                </label>
                <input
                  type="number"
                  value={settingsForm.deliveryFeeOutside}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, deliveryFeeOutside: Number(e.target.value) })
                  }
                  className="tabular-nums h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  বিকাশ নম্বর
                </label>
                <input
                  value={settingsForm.bkashNumber}
                  onChange={(e) => setSettingsForm({ ...settingsForm, bkashNumber: e.target.value })}
                  className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  নগদ নম্বর
                </label>
                <input
                  value={settingsForm.nagadNumber}
                  onChange={(e) => setSettingsForm({ ...settingsForm, nagadNumber: e.target.value })}
                  className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  ঠিকানা (বাংলা)
                </label>
                <input
                  placeholder="বদলগাছী, নওগাঁ"
                  value={settingsForm.addressBn || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, addressBn: e.target.value })}
                  className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-slate-600">
                  মোবাইল ও হোয়াটসঅ্যাপ নম্বর
                </label>
                <input
                  placeholder="01795-635872"
                  value={settingsForm.phoneNumber || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, phoneNumber: e.target.value })}
                  className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingSettings}
              className="rounded-[6px] bg-[#0A7B5C] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A]"
            >
              {savingSettings ? '...' : lang === 'bn' ? 'সকল সেটিংস সংরক্ষণ করুন' : 'Save Settings'}
            </button>
          </form>
        )}
      </div>

      {/* Printable Invoice Modal */}
      <InvoiceModal order={invoiceOrder} lang={lang} onClose={() => setInvoiceOrder(null)} />
    </main>
  );
}
