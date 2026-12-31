import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  setDoc,
  deleteDoc,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  isAdminEmail,
  testConnection,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEMO_BOOKS,
  DEMO_PACKAGES,
  DEFAULT_SETTINGS,
  DEFAULT_HERO_SLIDES,
} from '../data/seedData';
import type { Book, BookPackage, CartItem, HeroSlide, Lang, StoreSettings } from '../types';

interface ToastState {
  message: string;
  tone: 'success' | 'info' | 'error';
}

interface StoreContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  books: Book[];
  packages: BookPackage[];
  heroSlides: HeroSlide[];
  settings: StoreSettings;
  catalogLoading: boolean;
  usingDemoData: boolean;
  refreshCatalog: () => Promise<void>;
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: Omit<CartItem, 'qty'>) => void;
  updateCartQty: (id: string, kind: 'book' | 'package', qty: number) => void;
  removeFromCart: (id: string, kind: 'book' | 'package') => void;
  clearCart: () => void;
  wishlistIds: string[];
  toggleWishlist: (book: Book) => Promise<void>;
  activeEbook: Book | null;
  setActiveEbook: (book: Book | null) => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

const CART_STORAGE_KEY = 'momma_cart_v1';
const LANG_STORAGE_KEY = 'momma_lang_v1';
const WISHLIST_STORAGE_KEY = 'momma_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [books, setBooks] = useState<Book[]>(DEMO_BOOKS);
  const [packages, setPackages] = useState<BookPackage[]>(DEMO_PACKAGES);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(DEFAULT_HERO_SLIDES);
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_SETTINGS);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [usingDemoData, setUsingDemoData] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [activeEbook, setActiveEbook] = useState<Book | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setToast({ message, tone });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'bn' ? 'en' : 'bn');
  }, [lang, setLang]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [booksSnap, pkgsSnap, settingsSnap, slidesSnap] = await Promise.all([
        getDocs(query(collection(db, 'books'), limit(60))),
        getDocs(query(collection(db, 'packages'), limit(20))),
        getDoc(doc(db, 'settings', 'storefront')),
        getDocs(query(collection(db, 'heroSlides'), limit(20))),
      ]);

      const fetchedBooks: Book[] = booksSnap.docs.map((d) => ({
        ...(d.data() as Omit<Book, 'id'>),
        id: d.id,
      }));
      const fetchedPackages: BookPackage[] = pkgsSnap.docs.map((d) => ({
        ...(d.data() as Omit<BookPackage, 'id'>),
        id: d.id,
      }));
      const fetchedSlides: HeroSlide[] = slidesSnap.docs
        .map((d) => ({
          ...(d.data() as Omit<HeroSlide, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

      if (fetchedBooks.length > 0) {
        setBooks(fetchedBooks);
        setUsingDemoData(false);
      } else {
        setBooks(DEMO_BOOKS);
        setUsingDemoData(true);
      }

      if (fetchedPackages.length > 0) {
        setPackages(fetchedPackages);
      } else {
        setPackages(DEMO_PACKAGES);
      }

      if (fetchedSlides.length > 0) {
        setHeroSlides(fetchedSlides);
      } else {
        setHeroSlides(DEFAULT_HERO_SLIDES);
      }

      if (settingsSnap.exists()) {
        setSettings({
          ...DEFAULT_SETTINGS,
          ...(settingsSnap.data() as Partial<StoreSettings>),
        });
      } else {
        setSettings(DEFAULT_SETTINGS);
      }
    } catch (error) {
      console.warn('Using demo catalog fallback:', error);
      setBooks(DEMO_BOOKS);
      setPackages(DEMO_PACKAGES);
      setHeroSlides(DEFAULT_HERO_SLIDES);
      setSettings(DEFAULT_SETTINGS);
      setUsingDemoData(true);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    testConnection();
    refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);

      if (firebaseUser) {
        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || '',
              email: firebaseUser.email || '',
              phone: '',
              address: '',
              role: 'customer',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          // Load wishlist for signed-in user
          const wishSnap = await getDocs(
            query(
              collection(db, 'wishlists'),
              where('userId', '==', firebaseUser.uid),
              limit(50)
            )
          );
          if (!wishSnap.empty) {
            setWishlistIds(wishSnap.docs.map((d) => String(d.data().bookId)));
          }
        } catch (err) {
          console.warn('User profile sync skipped:', err);
        }
      }
    });
    return unsubscribe;
  }, []);

  const isAdmin = isAdminEmail(user?.email, user?.emailVerified);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast(
        lang === 'bn' ? 'সফলভাবে লগইন হয়েছে' : 'Signed in successfully',
        'success'
      );
    } catch (err) {
      console.error('Sign in failed:', err);
      showToast(
        lang === 'bn' ? 'লগইন সম্পন্ন হয়নি, আবার চেষ্টা করুন' : 'Sign-in could not complete',
        'error'
      );
    }
  }, [lang, showToast]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    showToast(lang === 'bn' ? 'লগআউট সম্পন্ন হয়েছে' : 'Signed out', 'info');
  }, [lang, showToast]);

  const addToCart = useCallback(
    (incoming: Omit<CartItem, 'qty'>) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (item) => item.id === incoming.id && item.kind === incoming.kind
        );
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return next;
        }
        return [...prev, { ...incoming, qty: 1 }];
      });
      showToast(
        lang === 'bn'
          ? `“${incoming.titleBn}” কার্টে যোগ করা হয়েছে`
          : `Added “${incoming.titleEn}” to cart`,
        'success'
      );
    },
    [lang, showToast]
  );

  const updateCartQty = useCallback((id: string, kind: 'book' | 'package', qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((item) => !(item.id === id && item.kind === kind)));
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.id === id && item.kind === kind ? { ...item, qty } : item
      )
    );
  }, []);

  const removeFromCart = useCallback((id: string, kind: 'book' | 'package') => {
    setCart((prev) => prev.filter((item) => !(item.id === id && item.kind === kind)));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const toggleWishlist = useCallback(
    async (book: Book) => {
      const exists = wishlistIds.includes(book.id);
      if (exists) {
        setWishlistIds((prev) => prev.filter((id) => id !== book.id));
        if (user) {
          const wishId = `${user.uid}_${book.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
          try {
            await deleteDoc(doc(db, 'wishlists', wishId));
          } catch (err) {
            handleFirestoreError(err, OperationType.DELETE, `wishlists/${wishId}`);
          }
        }
        showToast(
          lang === 'bn' ? 'তালিকা থেকে সরানো হয়েছে' : 'Removed from notify list',
          'info'
        );
      } else {
        setWishlistIds((prev) => [...prev, book.id]);
        if (user) {
          const wishId = `${user.uid}_${book.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
          try {
            await setDoc(doc(db, 'wishlists', wishId), {
              userId: user.uid,
              bookId: book.id,
              bookTitleBn: book.titleBn,
              email: user.email || '',
              createdAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `wishlists/${wishId}`);
          }
        }
        showToast(
          lang === 'bn'
            ? 'বইটি প্রকাশ পেলে আপনাকে জানানো হবে'
            : 'We will notify you when this book releases',
          'success'
        );
      }
    },
    [wishlistIds, user, lang, showToast]
  );

  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);

  return (
    <StoreContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        user,
        authReady,
        isAdmin,
        signInWithGoogle,
        signOutUser,
        books,
        packages,
        heroSlides,
        settings,
        catalogLoading,
        usingDemoData,
        refreshCatalog,
        cart,
        cartCount,
        cartSubtotal,
        cartOpen,
        setCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        wishlistIds,
        toggleWishlist,
        activeEbook,
        setActiveEbook,
        searchQuery,
        setSearchQuery,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
