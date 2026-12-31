import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { StoreProvider, useStore } from './context/StoreContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { EbookReaderModal } from './components/EbookReaderModal';
import { HomePage } from './pages/HomePage';
import { BookDetailPage } from './pages/BookDetailPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { AccountPage } from './pages/AccountPage';
import { AdminPage } from './pages/AdminPage';
import { InfoPage } from './pages/InfoPage';

function ToastBanner() {
  const { toast } = useStore();
  if (!toast) return null;

  const toneClass =
    toast.tone === 'error'
      ? 'bg-red-700 text-white'
      : toast.tone === 'info'
        ? 'bg-[#0B2239] text-white'
        : 'bg-[#0A7B5C] text-white';

  return (
    <div
      role="status"
      className={`fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-[6px] px-4 py-2.5 text-[13px] font-semibold shadow-lg transition-all sm:bottom-6 ${toneClass}`}
    >
      {toast.message}
    </div>
  );
}

function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-[#0F172A]">
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/info/:slug" element={<InfoPage />} />
          <Route path="*" element={<HomePage />} />
        </Routes>
      </div>
      <Footer />
      <CartDrawer />
      <EbookReaderModal />
      <ToastBanner />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}
