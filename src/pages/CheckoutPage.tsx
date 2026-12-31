import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useStore } from '../context/StoreContext';
import { CONTACT, formatNum, formatTaka } from '../lib/i18n';
import type { DeliveryZone, PaymentMethod } from '../types';

export function CheckoutPage() {
  const {
    lang,
    cart,
    cartSubtotal,
    updateCartQty,
    removeFromCart,
    clearCart,
    settings,
    user,
    signInWithGoogle,
    showToast,
  } = useStore();

  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState('');
  const [district, setDistrict] = useState(lang === 'bn' ? 'নওগাঁ' : 'Naogaon');
  const [address, setAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<DeliveryZone>('naogaon');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cod');
  const [trxId, setTrxId] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    orderNumber: string;
    total: number;
    whatsappUrl: string;
    savedToDb: boolean;
  } | null>(null);

  const deliveryFee =
    deliveryZone === 'naogaon'
      ? settings.deliveryFeeNaogaon
      : settings.deliveryFeeOutside;
  const grandTotal = cartSubtotal + deliveryFee;

  const buildWhatsappUrl = (orderNumber: string) => {
    const itemsList = cart
      .map(
        (i) =>
          `• ${i.titleBn} × ${i.qty} = ৳ ${i.price * i.qty}`
      )
      .join('\n');
    const payLabel =
      paymentMethod === 'cod'
        ? 'ক্যাশ অন ডেলিভারি'
        : paymentMethod === 'bkash'
          ? `বিকাশ (TrxID: ${trxId || 'N/A'})`
          : `নগদ (TrxID: ${trxId || 'N/A'})`;
    const message = [
      `আসসালামু আলাইকুম, মমমা প্রকাশনীতে নতুন অর্ডার:`,
      `অর্ডার নং: ${orderNumber}`,
      `নাম: ${customerName}`,
      `মোবাইল: ${customerPhone}`,
      `জেলা: ${district}`,
      `ঠিকানা: ${address}`,
      `পেমেন্ট: ${payLabel}`,
      '',
      `অর্ডারকৃত বইসমূহ:`,
      itemsList,
      '',
      `ডেলিভারি চার্জ: ৳ ${deliveryFee}`,
      `সর্বমোট: ৳ ${grandTotal}`,
      notes ? `মন্তব্য: ${notes}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    return `${CONTACT.whatsappHref}?text=${encodeURIComponent(message)}`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) return;

    if (!customerName.trim() || customerName.trim().length < 2) {
      showToast(
        lang === 'bn' ? 'দয়া করে আপনার নাম লিখুন' : 'Please enter your name',
        'error'
      );
      return;
    }

    if (!customerPhone.trim() || customerPhone.trim().length < 8) {
      showToast(
        lang === 'bn' ? 'সঠিক মোবাইল নম্বর দিন' : 'Please enter a valid mobile number',
        'error'
      );
      return;
    }

    if (!address.trim() || address.trim().length < 4) {
      showToast(
        lang === 'bn' ? 'বিস্তারিত ঠিকানা লিখুন' : 'Please enter your full address',
        'error'
      );
      return;
    }

    if ((paymentMethod === 'bkash' || paymentMethod === 'nagad') && !trxId.trim()) {
      showToast(
        lang === 'bn'
          ? 'পেমেন্টের ট্রানজেকশন আইডি (TrxID) লিখুন'
          : 'Please enter your payment TrxID',
        'error'
      );
      return;
    }

    setSubmitting(true);
    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const orderNumber = `MP-${new Date().getFullYear().toString().slice(-2)}${String(
      new Date().getMonth() + 1
    ).padStart(2, '0')}-${suffix}`;
    const whatsappUrl = buildWhatsappUrl(orderNumber);

    try {
      let savedToDb = false;
      if (user) {
        const orderId = orderNumber.replace(/[^A-Za-z0-9_-]/g, '-');
        const payload = {
          orderNumber,
          userId: user.uid,
          customerName: customerName.trim().slice(0, 120),
          customerPhone: customerPhone.trim().slice(0, 30),
          customerEmail: (user.email || '').slice(0, 160),
          district: district.trim().slice(0, 80),
          address: address.trim().slice(0, 500),
          deliveryZone,
          deliveryFee,
          discount: 0,
          subtotal: cartSubtotal,
          total: grandTotal,
          paymentMethod,
          paymentStatus: 'due',
          paidAmount: 0,
          source: 'online',
          trxId: trxId.trim().slice(0, 80),
          notes: notes.trim().slice(0, 500),
          saleDate: new Date().toISOString().slice(0, 10),
          status: 'Pending',
          items: cart.map((i) => ({
            itemId: i.id,
            kind: i.kind,
            titleBn: i.titleBn.slice(0, 200),
            titleEn: i.titleEn.slice(0, 200),
            price: i.price,
            qty: i.qty,
          })),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(doc(db, 'orders', orderId), payload);
          savedToDb = true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `orders/${orderId}`);
        }
      }

      setConfirmedOrder({
        orderNumber,
        total: grandTotal,
        whatsappUrl,
        savedToDb,
      });
      clearCart();
      showToast(
        lang === 'bn'
          ? 'অর্ডার সফলভাবে গৃহীত হয়েছে!'
          : 'Order received successfully!',
        'success'
      );
    } catch (err) {
      console.error('Order submit error:', err);
      showToast(
        lang === 'bn'
          ? 'অর্ডার সংরক্ষণে সমস্যা হয়েছে। হোয়াটসঅ্যাপে কনফার্ম করুন।'
          : 'Could not save order. Please confirm via WhatsApp.',
        'error'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <main className="min-h-[75vh] bg-[#F8FAFC] px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-lg rounded-[10px] border border-[#E2E8F0] bg-white p-7 text-center sm:p-10">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#0A7B5C]/10 text-[#0A7B5C]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-[24px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'অর্ডার সফল হয়েছে!' : 'Order Confirmed!'}
          </h1>
          <p className="mt-2 text-[14px] text-slate-600">
            {lang === 'bn'
              ? `আপনার অর্ডার নম্বর: ${confirmedOrder.orderNumber}`
              : `Order Number: ${confirmedOrder.orderNumber}`}
          </p>
          <p className="tabular-nums mt-1 text-[18px] font-bold text-[#0A7B5C]">
            {lang === 'bn' ? 'সর্বমোট:' : 'Total:'} {formatTaka(confirmedOrder.total, lang)}
          </p>

          {!confirmedOrder.savedToDb && (
            <p className="mt-3 rounded-[6px] bg-amber-50 px-3 py-2 text-[12px] text-amber-800">
              {lang === 'bn'
                ? 'লগইন ছাড়া অর্ডার করায় দ্রুত নিশ্চিতকরণের জন্য নিচের বাটনে ক্লিক করে হোয়াটসঅ্যাপে অর্ডার সামারি পাঠান।'
                : 'You checked out as a guest. Please tap below to confirm your order summary via WhatsApp.'}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-3">
            <a
              href={confirmedOrder.whatsappUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-[6px] bg-[#25D366] px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#1EBE5D]"
            >
              <MessageCircle className="h-5 w-5" />
              <span>
                {lang === 'bn'
                  ? 'হোয়াটসঅ্যাপে অর্ডার কনফার্ম করুন'
                  : 'Confirm Order on WhatsApp'}
              </span>
            </a>

            <div className="flex gap-3">
              {confirmedOrder.savedToDb && (
                <Link
                  to="/account"
                  className="flex-1 rounded-[6px] border border-[#E2E8F0] px-4 py-2.5 text-[14px] font-semibold text-[#0B2239] hover:bg-slate-50"
                >
                  {lang === 'bn' ? 'অর্ডার স্ট্যাটাস দেখুন' : 'View Orders'}
                </Link>
              )}
              <Link
                to="/"
                className="flex-1 rounded-[6px] bg-[#0A7B5C] px-4 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A]"
              >
                {lang === 'bn' ? 'আরও বই দেখুন' : 'Continue Shopping'}
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="min-h-[70vh] bg-[#F8FAFC] px-4 py-16 text-center">
        <ShoppingBag className="mx-auto mb-3 h-12 w-12 text-slate-300" />
        <h1 className="text-[22px] font-bold text-[#0B2239]">
          {lang === 'bn' ? 'আপনার কার্টটি খালি' : 'Your cart is empty'}
        </h1>
        <p className="mt-2 text-[14px] text-slate-600">
          {lang === 'bn'
            ? 'চেকআউট করতে প্রথমে পছন্দের বই বা প্যাকেজ যোগ করুন।'
            : 'Add books or bundles before checking out.'}
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex items-center rounded-[6px] bg-[#0A7B5C] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#08634A]"
        >
          {lang === 'bn' ? 'বই দেখুন' : 'Browse Books'}
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F8FAFC] py-8 sm:py-12">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <h1 className="mb-6 text-[24px] font-bold text-[#0B2239] sm:text-[28px]">
          {lang === 'bn' ? 'অর্ডার সম্পন্ন করুন' : 'Checkout'}
        </h1>

        {!user && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#0A7B5C]/25 bg-[#0A7B5C]/5 px-4 py-3 text-[13px] text-[#0B2239]">
            <span>
              {lang === 'bn'
                ? 'অর্ডার হিস্ট্রি ও লাইভ স্ট্যাটাস দেখতে গুগল অ্যাকাউন্ট দিয়ে লগইন করুন (অথবা সরাসরি হোয়াটসঅ্যাপে কনফার্ম করুন)।'
                : 'Sign in with Google to save orders & track live status, or confirm directly on WhatsApp.'}
            </span>
            <button
              type="button"
              onClick={signInWithGoogle}
              className="rounded-[6px] bg-[#0A7B5C] px-3.5 py-1.5 text-[13px] font-semibold text-white hover:bg-[#08634A] whitespace-nowrap"
            >
              {lang === 'bn' ? 'গুগল দিয়ে লগইন' : 'Sign in with Google'}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Customer Details & Delivery */}
          <div className="space-y-6 lg:col-span-7">
            <section className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <h2 className="mb-4 text-[17px] font-bold text-[#0B2239]">
                {lang === 'bn' ? '১. ডেলিভারির তথ্য' : '1. Shipping Details'}
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-slate-700">
                    {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'bn' ? 'যেমন: মো: রফিকুল ইসলাম' : 'e.g., Rafiqul Islam'}
                    className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-slate-700">
                    {lang === 'bn' ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[13px] font-medium text-slate-700">
                    {lang === 'bn' ? 'জেলা' : 'District'}
                  </label>
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={lang === 'bn' ? 'নওগাঁ / ঢাকা / রাজশাহী' : 'Naogaon / Dhaka'}
                    className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-[13px] font-medium text-slate-700">
                    {lang === 'bn' ? 'সম্পূর্ণ ঠিকানা *' : 'Full Address *'}
                  </label>
                  <textarea
                    required
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={
                      lang === 'bn'
                        ? 'বাসা/গ্রাম, ডাকঘর, উপজেলা...'
                        : 'House/Village, Post office, Upazila...'
                    }
                    className="w-full rounded-[6px] border border-[#E2E8F0] p-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                  />
                </div>
              </div>

              {/* Delivery Zone */}
              <div className="mt-5">
                <p className="mb-2 text-[13px] font-semibold text-slate-700">
                  {lang === 'bn' ? 'ডেলিভারি এলাকা নির্বাচন করুন' : 'Select Delivery Zone'}
                </p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-[6px] border p-3.5 text-[14px] ${
                      deliveryZone === 'naogaon'
                        ? 'border-[#0A7B5C] bg-[#0A7B5C]/5 font-semibold text-[#0B2239]'
                        : 'border-[#E2E8F0] text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="deliveryZone"
                        checked={deliveryZone === 'naogaon'}
                        onChange={() => setDeliveryZone('naogaon')}
                        className="accent-[#0A7B5C]"
                      />
                      <span>{lang === 'bn' ? 'নওগাঁ জেলার ভেতরে' : 'Inside Naogaon'}</span>
                    </span>
                    <span className="tabular-nums font-bold text-[#0A7B5C]">
                      {formatTaka(settings.deliveryFeeNaogaon, lang)}
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center justify-between rounded-[6px] border p-3.5 text-[14px] ${
                      deliveryZone === 'outside'
                        ? 'border-[#0A7B5C] bg-[#0A7B5C]/5 font-semibold text-[#0B2239]'
                        : 'border-[#E2E8F0] text-slate-700'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="deliveryZone"
                        checked={deliveryZone === 'outside'}
                        onChange={() => setDeliveryZone('outside')}
                        className="accent-[#0A7B5C]"
                      />
                      <span>{lang === 'bn' ? 'সারাদেশে' : 'Outside Naogaon'}</span>
                    </span>
                    <span className="tabular-nums font-bold text-[#0A7B5C]">
                      {formatTaka(settings.deliveryFeeOutside, lang)}
                    </span>
                  </label>
                </div>
              </div>
            </section>

            {/* Payment Method */}
            <section className="rounded-[8px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <h2 className="mb-4 text-[17px] font-bold text-[#0B2239]">
                {lang === 'bn' ? '২. পেমেন্ট পদ্ধতি' : '2. Payment Method'}
              </h2>
              <div className="space-y-3">
                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-[6px] border p-3.5 text-[14px] ${
                    paymentMethod === 'cod'
                      ? 'border-[#0A7B5C] bg-[#0A7B5C]/5 font-semibold text-[#0B2239]'
                      : 'border-[#E2E8F0] text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="accent-[#0A7B5C]"
                  />
                  <span>
                    {lang === 'bn'
                      ? 'ক্যাশ অন ডেলিভারি (বই হাতে পেয়ে টাকা দিন)'
                      : 'Cash on Delivery (Pay upon arrival)'}
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-[6px] border p-3.5 text-[14px] ${
                    paymentMethod === 'bkash'
                      ? 'border-[#0A7B5C] bg-[#0A7B5C]/5 font-semibold text-[#0B2239]'
                      : 'border-[#E2E8F0] text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'bkash'}
                    onChange={() => setPaymentMethod('bkash')}
                    className="accent-[#0A7B5C]"
                  />
                  <span>
                    {lang === 'bn'
                      ? `বিকাশ ম্যানুয়াল পেমেন্ট (${settings.bkashNumber})`
                      : `bKash Manual Payment (${settings.bkashNumber})`}
                  </span>
                </label>

                <label
                  className={`flex cursor-pointer items-center gap-3 rounded-[6px] border p-3.5 text-[14px] ${
                    paymentMethod === 'nagad'
                      ? 'border-[#0A7B5C] bg-[#0A7B5C]/5 font-semibold text-[#0B2239]'
                      : 'border-[#E2E8F0] text-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="payment"
                    checked={paymentMethod === 'nagad'}
                    onChange={() => setPaymentMethod('nagad')}
                    className="accent-[#0A7B5C]"
                  />
                  <span>
                    {lang === 'bn'
                      ? `নগদ ম্যানুয়াল পেমেন্ট (${settings.nagadNumber})`
                      : `Nagad Manual Payment (${settings.nagadNumber})`}
                  </span>
                </label>

                {(paymentMethod === 'bkash' || paymentMethod === 'nagad') && (
                  <div className="rounded-[6px] bg-[#F8FAFC] p-4">
                    <p className="mb-2 text-[13px] text-slate-600">
                      {lang === 'bn'
                        ? `উপরের নম্বরে মোট ৳ ${formatNum(grandTotal, 'bn')} সেন্ড মানি করে নিচে TrxID লিখুন।`
                        : `Send Money ৳ ${grandTotal} to the number above and enter your TrxID below.`}
                    </p>
                    <input
                      type="text"
                      required
                      value={trxId}
                      onChange={(e) => setTrxId(e.target.value)}
                      placeholder="e.g., BJL8X29K10"
                      className="font-latin h-10 w-full rounded-[6px] border border-[#E2E8F0] bg-white px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="mt-4">
                <label className="mb-1 block text-[13px] font-medium text-slate-700">
                  {lang === 'bn' ? 'অতিরিক্ত নির্দেশনা (ঐচ্ছিক)' : 'Order Note (Optional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={lang === 'bn' ? 'যেমন: উপহারের জন্য ভালোভাবে প্যাক করবেন' : 'Any delivery note'}
                  className="h-10 w-full rounded-[6px] border border-[#E2E8F0] px-3 text-[14px] focus:border-[#0A7B5C] focus:outline-none"
                />
              </div>
            </section>
          </div>

          {/* Order Summary Sidebar */}
          <aside className="lg:col-span-5">
            <div className="sticky top-24 rounded-[8px] border border-[#E2E8F0] bg-white p-5 sm:p-6">
              <h2 className="mb-4 text-[17px] font-bold text-[#0B2239]">
                {lang === 'bn' ? 'অর্ডার সারাংশ' : 'Order Summary'}
              </h2>

              <ul className="divide-y divide-slate-100">
                {cart.map((item) => (
                  <li key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold text-[#0F172A]">
                        {lang === 'bn' ? item.titleBn : item.titleEn}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, item.kind, item.qty - 1)}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="tabular-nums text-[12px] font-semibold">
                          {formatNum(item.qty, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(item.id, item.kind, item.qty + 1)}
                          className="flex h-6 w-6 items-center justify-center rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id, item.kind)}
                          className="ml-1 text-slate-400 hover:text-red-600"
                          aria-label="Remove"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <span className="tabular-nums shrink-0 text-[14px] font-bold text-[#0A7B5C]">
                      {formatTaka(item.price * item.qty, lang)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-[14px]">
                <div className="flex justify-between">
                  <dt className="text-slate-600">{lang === 'bn' ? 'বইয়ের মূল্য' : 'Subtotal'}</dt>
                  <dd className="tabular-nums font-semibold text-[#0F172A]">
                    {formatTaka(cartSubtotal, lang)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-600">{lang === 'bn' ? 'ডেলিভারি চার্জ' : 'Delivery Fee'}</dt>
                  <dd className="tabular-nums font-semibold text-[#0F172A]">
                    {formatTaka(deliveryFee, lang)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-[17px] font-bold text-[#0B2239]">
                  <dt>{lang === 'bn' ? 'সর্বমোট' : 'Total'}</dt>
                  <dd className="tabular-nums text-[#0A7B5C]">{formatTaka(grandTotal, lang)}</dd>
                </div>
              </dl>

              <button
                type="submit"
                disabled={submitting}
                className="mt-5 flex w-full items-center justify-center rounded-[6px] bg-[#0A7B5C] px-5 py-3 text-[15px] font-semibold text-white transition-colors hover:bg-[#08634A] disabled:opacity-60"
              >
                {submitting
                  ? lang === 'bn'
                    ? 'অর্ডার জমা হচ্ছে...'
                    : 'Placing Order...'
                  : lang === 'bn'
                    ? 'অর্ডার নিশ্চিত করুন'
                    : 'Confirm Order'}
              </button>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}
