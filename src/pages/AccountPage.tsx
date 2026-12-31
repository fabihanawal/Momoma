import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { LogOut, Package, ShieldCheck, User } from 'lucide-react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { ORDER_STATUS_LABELS, formatTaka } from '../lib/i18n';
import type { Order } from '../types';

export function AccountPage() {
  const { lang, user, authReady, isAdmin, signInWithGoogle, signOutUser, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!authReady || !user) {
      setOrders([]);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingOrders(true);
      try {
        const [ordersSnap, userSnap] = await Promise.all([
          getDocs(
            query(
              collection(db, 'orders'),
              where('userId', '==', user.uid),
              limit(30)
            )
          ),
          getDoc(doc(db, 'users', user.uid)),
        ]);

        if (!cancelled) {
          const list = ordersSnap.docs.map((d) => ({
            ...(d.data() as Omit<Order, 'id'>),
            id: d.id,
          }));
          list.sort((a, b) => b.orderNumber.localeCompare(a.orderNumber));
          setOrders(list);

          if (userSnap.exists()) {
            const data = userSnap.data();
            setPhone(String(data.phone || ''));
            setAddress(String(data.address || ''));
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'orders');
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        displayName: (user.displayName || '').slice(0, 120),
        phone: phone.trim().slice(0, 30),
        address: address.trim().slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      showToast(lang === 'bn' ? 'প্রোফাইল সংরক্ষিত হয়েছে' : 'Profile updated', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center bg-[#F8FAFC]">
        <p className="text-[14px] text-slate-500">
          {lang === 'bn' ? 'লোড হচ্ছে...' : 'Loading...'}
        </p>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-[75vh] bg-[#F8FAFC] px-4 py-16">
        <div className="mx-auto max-w-md rounded-[10px] border border-[#E2E8F0] bg-white p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#0A7B5C]/10 text-[#0A7B5C]">
            <User className="h-6 w-6" />
          </div>
          <h1 className="text-[22px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'আপনার অ্যাকাউন্ট' : 'Customer Account'}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-slate-600">
            {lang === 'bn'
              ? 'আপনার পূর্বের অর্ডার ও লাইভ ডেলিভারি স্ট্যাটাস দেখতে গুগল অ্যাকাউন্ট দিয়ে লগইন করুন।'
              : 'Sign in with Google to view your past orders and track delivery status.'}
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#0A7B5C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#08634A]"
          >
            <span>{lang === 'bn' ? 'গুগল দিয়ে লগইন করুন' : 'Continue with Google'}</span>
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[80vh] bg-[#F8FAFC] py-8 sm:py-12">
      <div className="mx-auto max-w-[1040px] px-4 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-[8px] border border-[#E2E8F0] bg-white p-5">
          <div>
            <h1 className="text-[20px] font-bold text-[#0B2239]">
              {user.displayName || (lang === 'bn' ? 'গ্রাহক' : 'Customer')}
            </h1>
            <p className="font-latin text-[13px] text-slate-500">{user.email}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {isAdmin && (
              <Link
                to="/admin"
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0B2239] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#133252]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{lang === 'bn' ? 'অ্যাডমিন প্যানেল' : 'Admin Panel'}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={signOutUser}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              <span>{lang === 'bn' ? 'লগআউট' : 'Sign Out'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Orders History */}
          <section className="lg:col-span-8">
            <div className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <div className="mb-4 flex items-center gap-2">
                <Package className="h-5 w-5 text-[#0A7B5C]" />
                <h2 className="text-[17px] font-bold text-[#0B2239]">
                  {lang === 'bn' ? 'আমার অর্ডারসমূহ' : 'My Orders'}
                </h2>
              </div>

              {loadingOrders ? (
                <p className="py-8 text-center text-[14px] text-slate-500">
                  {lang === 'bn' ? 'অর্ডার লোড হচ্ছে...' : 'Loading orders...'}
                </p>
              ) : orders.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-[14px] text-slate-600">
                    {lang === 'bn'
                      ? 'আপনার এখনো কোনো অর্ডার নেই।'
                      : 'You have not placed any orders yet.'}
                  </p>
                  <Link
                    to="/"
                    className="mt-4 inline-block rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[13px] font-semibold text-white"
                  >
                    {lang === 'bn' ? 'বই দেখুন' : 'Explore Books'}
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => {
                    const statusText = ORDER_STATUS_LABELS[order.status]?.[lang] || order.status;
                    return (
                      <div
                        key={order.id}
                        className="rounded-[6px] border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                          <div>
                            <span className="font-latin text-[14px] font-bold text-[#0B2239]">
                              #{order.orderNumber}
                            </span>
                            <span className="mx-2 text-slate-300">·</span>
                            <span className="text-[13px] font-semibold text-[#0A7B5C]">
                              {statusText}
                            </span>
                          </div>
                          <span className="tabular-nums text-[15px] font-bold text-[#0B2239]">
                            {formatTaka(order.total, lang)}
                          </span>
                        </div>
                        <ul className="mt-2.5 space-y-1 text-[13px] text-slate-700">
                          {order.items.map((item, idx) => (
                            <li key={idx}>
                              {lang === 'bn' ? item.titleBn : item.titleEn} × {item.qty}
                            </li>
                          ))}
                        </ul>
                        <p className="mt-2 text-[12px] text-slate-500">
                          {order.address} · {order.paymentMethod.toUpperCase()}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Saved Delivery Profile */}
          <aside className="lg:col-span-4">
            <form
              onSubmit={handleSaveProfile}
              className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 sm:p-6"
            >
              <h2 className="mb-4 text-[16px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'ডেলিভারি তথ্য সংরক্ষণ' : 'Saved Address'}
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    {lang === 'bn' ? 'মোবাইল নম্বর' : 'Mobile Number'}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    {lang === 'bn' ? 'ঠিকানা' : 'Address'}
                  </label>
                  <textarea
                    rows={3}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full rounded-[6px] border border-[#E2E8F0] p-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full rounded-[6px] bg-[#0A7B5C] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A] disabled:opacity-60"
                >
                  {savingProfile
                    ? lang === 'bn'
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'Saving...'
                    : lang === 'bn'
                      ? 'তথ্য সংরক্ষণ করুন'
                      : 'Save Profile'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
