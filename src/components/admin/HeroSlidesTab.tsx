import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { uploadPortalImage } from '../../lib/mediaUpload';
import { DEFAULT_HERO_SLIDES } from '../../data/seedData';
import type { HeroSlide, Lang } from '../../types';

interface HeroSlidesTabProps {
  lang: Lang;
  slides: HeroSlide[];
  onRefresh: () => Promise<void>;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const EMPTY_SLIDE: HeroSlide = {
  id: '',
  titleBn: '',
  titleEn: '',
  subtitleBn: '',
  subtitleEn: '',
  imageUrl: '',
  ctaLabelBn: 'বই সম্ভার দেখুন',
  ctaLabelEn: 'Explore Books',
  ctaHref: '#categories',
  secondaryLabelBn: 'স্পেশাল প্যাকেজ',
  secondaryLabelEn: 'Special Bundles',
  secondaryHref: '#packages',
  order: 0,
  active: true,
};

export function HeroSlidesTab({
  lang,
  slides,
  onRefresh,
  onToast,
}: HeroSlidesTabProps) {
  const [editing, setEditing] = useState<HeroSlide | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const sortedSlides = [...slides].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadPortalImage(file, 'hero');
      setEditing((prev) => (prev ? { ...prev, imageUrl: uploaded.url } : null));
      onToast(
        lang === 'bn'
          ? 'স্লাইড ব্যানার ছবি অপ্টিমাইজ করে আপলোড হয়েছে!'
          : 'Banner image uploaded!',
        'success'
      );
    } catch {
      onToast(
        lang === 'bn' ? 'সঠিক ছবি ফাইল (JPG/PNG/WebP) দিন' : 'Please select a valid image',
        'error'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleSeedDefaults = async () => {
    setSeeding(true);
    try {
      for (const s of DEFAULT_HERO_SLIDES) {
        const { id, ...rest } = s;
        await setDoc(doc(db, 'heroSlides', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await onRefresh();
      onToast(
        lang === 'bn' ? 'ডিফল্ট ৩টি স্লাইড যোগ হয়েছে!' : 'Added 3 default slides!',
        'success'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'heroSlides');
    } finally {
      setSeeding(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.titleBn.trim()) return;
    setSaving(true);
    try {
      const safeId = (
        editing.id.trim() || `slide-${Date.now().toString(36)}`
      ).replace(/[^a-zA-Z0-9_-]/g, '-');

      const payload = {
        titleBn: editing.titleBn.trim().slice(0, 180),
        titleEn: (editing.titleEn || editing.titleBn).trim().slice(0, 180),
        subtitleBn: (editing.subtitleBn || '').trim().slice(0, 400),
        subtitleEn: (editing.subtitleEn || '').trim().slice(0, 400),
        imageUrl: (editing.imageUrl || '').trim().slice(0, 350000),
        ctaLabelBn: (editing.ctaLabelBn || 'বই দেখুন').trim().slice(0, 60),
        ctaLabelEn: (editing.ctaLabelEn || 'Explore Books').trim().slice(0, 60),
        ctaHref: (editing.ctaHref || '#categories').trim().slice(0, 300),
        secondaryLabelBn: (editing.secondaryLabelBn || '').trim().slice(0, 60),
        secondaryLabelEn: (editing.secondaryLabelEn || '').trim().slice(0, 60),
        secondaryHref: (editing.secondaryHref || '#packages').trim().slice(0, 300),
        order: Number.isFinite(Number(editing.order)) ? Number(editing.order) : sortedSlides.length,
        active: Boolean(editing.active),
        updatedAt: serverTimestamp(),
      };

      const slideRef = doc(db, 'heroSlides', safeId);
      const snap = await getDoc(slideRef);
      if (snap.exists()) {
        await updateDoc(slideRef, payload);
      } else {
        await setDoc(slideRef, {
          ...payload,
          createdAt: serverTimestamp(),
        });
      }

      await onRefresh();
      setEditing(null);
      onToast(lang === 'bn' ? 'স্লাইড সংরক্ষিত হয়েছে!' : 'Slide saved!', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `heroSlides/${editing.id || 'new'}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (slide: HeroSlide) => {
    if (
      !window.confirm(
        lang === 'bn'
          ? `"${slide.titleBn}" স্লাইডটি কি মুছে ফেলতে চান?`
          : `Delete slide "${slide.titleBn}"?`
      )
    ) {
      return;
    }
    try {
      await deleteDoc(doc(db, 'heroSlides', slide.id));
      await onRefresh();
      onToast(lang === 'bn' ? 'স্লাইড মুছে ফেলা হয়েছে' : 'Slide deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `heroSlides/${slide.id}`);
    }
  };

  const persistSlide = async (slide: HeroSlide, patch: Partial<HeroSlide>) => {
    const refDoc = doc(db, 'heroSlides', slide.id);
    const snap = await getDoc(refDoc);
    const nextPayload = {
      titleBn: slide.titleBn.slice(0, 180),
      titleEn: (slide.titleEn || slide.titleBn).slice(0, 180),
      subtitleBn: (slide.subtitleBn || '').slice(0, 400),
      subtitleEn: (slide.subtitleEn || '').slice(0, 400),
      imageUrl: (slide.imageUrl || '').slice(0, 350000),
      ctaLabelBn: (slide.ctaLabelBn || 'বই দেখুন').slice(0, 60),
      ctaLabelEn: (slide.ctaLabelEn || 'Explore Books').slice(0, 60),
      ctaHref: (slide.ctaHref || '#categories').slice(0, 300),
      secondaryLabelBn: (slide.secondaryLabelBn || '').slice(0, 60),
      secondaryLabelEn: (slide.secondaryLabelEn || '').slice(0, 60),
      secondaryHref: (slide.secondaryHref || '#packages').slice(0, 300),
      order: patch.order ?? slide.order,
      active: patch.active ?? slide.active,
      updatedAt: serverTimestamp(),
    };
    if (snap.exists()) {
      await updateDoc(refDoc, nextPayload);
    } else {
      await setDoc(refDoc, { ...nextPayload, createdAt: serverTimestamp() });
    }
  };

  const handleToggleActive = async (slide: HeroSlide) => {
    try {
      await persistSlide(slide, { active: !slide.active });
      await onRefresh();
      onToast(
        slide.active
          ? lang === 'bn'
            ? 'স্লাইডটি লুকানো হয়েছে'
            : 'Slide hidden'
          : lang === 'bn'
            ? 'স্লাইডটি চালু করা হয়েছে'
            : 'Slide visible',
        'info'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `heroSlides/${slide.id}`);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedSlides.length) return;
    const current = sortedSlides[index];
    const swap = sortedSlides[targetIdx];
    try {
      await Promise.all([
        persistSlide(current, { order: targetIdx }),
        persistSlide(swap, { order: index }),
      ]);
      await onRefresh();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'heroSlides');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[#0B2239]">
            {lang === 'bn'
              ? 'হোমপেজ স্লাইডশো ব্যবস্থাপনা'
              : 'Hero Slideshow Manager'}
          </h2>
          <p className="text-[13px] text-slate-500">
            {lang === 'bn'
              ? '“বইয়ের জগতে নতুন ভুবন” অংশে নতুন স্লাইড যোগ, ছবি আপলোড, ক্রম পরিবর্তন ও মুছে ফেলুন'
              : 'Add, edit, upload banners, reorder, toggle, or delete hero carousel slides'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleSeedDefaults}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E2E8F0] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#0B2239] hover:border-[#0A7B5C] disabled:opacity-60"
          >
            <Database className="h-4 w-4 text-[#E67E22]" />
            <span>{seeding ? '...' : lang === 'bn' ? 'ডিফল্ট স্লাইড লোড' : 'Load Defaults'}</span>
          </button>
          <button
            type="button"
            onClick={() => setEditing({ ...EMPTY_SLIDE, order: sortedSlides.length })}
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
          >
            <Plus className="h-4 w-4" />
            <span>{lang === 'bn' ? 'নতুন স্লাইড যোগ করুন' : 'Add Slide'}</span>
          </button>
        </div>
      </div>

      {/* Add / Edit Slide Form */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-[8px] border border-[#0A7B5C]/35 bg-white p-5 sm:p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-[16px] font-bold text-[#0B2239]">
              {editing.id
                ? lang === 'bn'
                  ? 'স্লাইড সম্পাদনা করুন'
                  : 'Edit Slide'
                : lang === 'bn'
                  ? 'নতুন স্লাইড তৈরি করুন'
                  : 'Create New Slide'}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Live Banner Preview */}
          <div className="relative mb-5 h-44 w-full overflow-hidden rounded-[8px] bg-[#0B2239] sm:h-52">
            {editing.imageUrl && (
              <img
                src={editing.imageUrl}
                alt="Preview"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover opacity-60"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B2239]/90 via-[#0B2239]/70 to-transparent" />
            <div className="relative z-10 flex h-full max-w-lg flex-col justify-center p-5 text-white">
              <p className="text-[20px] font-bold leading-snug sm:text-[24px]">
                {editing.titleBn || 'স্লাইডের শিরোনাম এখানে দেখাবে'}
              </p>
              <p className="mt-1.5 line-clamp-2 text-[13px] text-slate-200">
                {editing.subtitleBn || 'সংক্ষিপ্ত বিবরণ বা অফারের তথ্য...'}
              </p>
              <div className="mt-3 flex gap-2">
                <span className="rounded-[4px] bg-[#0A7B5C] px-3 py-1 text-[12px] font-semibold">
                  {editing.ctaLabelBn || 'বই দেখুন'}
                </span>
                {editing.secondaryLabelBn && (
                  <span className="rounded-[4px] border border-white/40 px-3 py-1 text-[12px]">
                    {editing.secondaryLabelBn}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              placeholder="স্লাইড শিরোনাম (বাংলা) *"
              value={editing.titleBn}
              onChange={(e) => setEditing({ ...editing, titleBn: e.target.value })}
              className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
            />
            <input
              placeholder="Slide Title (English)"
              value={editing.titleEn || ''}
              onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
              className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
            />
            <textarea
              rows={2}
              placeholder="স্লাইড বিবরণ (বাংলা)"
              value={editing.subtitleBn || ''}
              onChange={(e) => setEditing({ ...editing, subtitleBn: e.target.value })}
              className="rounded-[6px] border border-[#E2E8F0] p-3 text-[14px]"
            />
            <textarea
              rows={2}
              placeholder="Slide Subtitle (English)"
              value={editing.subtitleEn || ''}
              onChange={(e) => setEditing({ ...editing, subtitleEn: e.target.value })}
              className="font-latin rounded-[6px] border border-[#E2E8F0] p-3 text-[14px]"
            />

            {/* Image Upload / URL */}
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <input
                placeholder="ব্যানার ছবির URL (অথবা আপলোড করুন)"
                value={editing.imageUrl || ''}
                onChange={(e) => setEditing({ ...editing, imageUrl: e.target.value })}
                className="font-latin h-10 flex-1 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
              />
              <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] bg-[#0B2239] px-4 text-[13px] font-semibold text-white hover:bg-[#133252] whitespace-nowrap">
                <Upload className="h-4 w-4" />
                <span>{uploading ? '...' : lang === 'bn' ? 'ছবি আপলোড' : 'Upload Banner'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                    e.target.value = '';
                  }}
                />
              </label>
              {editing.imageUrl && (
                <button
                  type="button"
                  onClick={() => setEditing({ ...editing, imageUrl: '' })}
                  className="h-10 rounded-[6px] border border-red-200 px-3 text-[12px] font-semibold text-red-600"
                >
                  ছবি সরান
                </button>
              )}
            </div>

            <input
              placeholder="প্রথম বাটনের লেখা (বাংলা)"
              value={editing.ctaLabelBn || ''}
              onChange={(e) => setEditing({ ...editing, ctaLabelBn: e.target.value })}
              className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
            />
            <input
              placeholder="প্রথম বাটনের লিংক (যেমন: #categories বা #packages)"
              value={editing.ctaHref || ''}
              onChange={(e) => setEditing({ ...editing, ctaHref: e.target.value })}
              className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
            />
            <input
              placeholder="দ্বিতীয় বাটনের লেখা (ঐচ্ছিক)"
              value={editing.secondaryLabelBn || ''}
              onChange={(e) => setEditing({ ...editing, secondaryLabelBn: e.target.value })}
              className="h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[14px]"
            />
            <input
              placeholder="দ্বিতীয় বাটনের লিংক (যেমন: #packages)"
              value={editing.secondaryHref || ''}
              onChange={(e) => setEditing({ ...editing, secondaryHref: e.target.value })}
              className="font-latin h-10 rounded-[6px] border border-[#E2E8F0] px-3 text-[13px]"
            />

            <label className="flex items-center gap-2 text-[14px] font-medium">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
                className="accent-[#0A7B5C]"
              />
              <span>{lang === 'bn' ? 'হোমপেজে প্রদর্শন চালু রাখুন' : 'Active on storefront'}</span>
            </label>
          </div>

          <div className="mt-5 flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-[6px] border border-[#E2E8F0] px-4 py-2 text-[13px] font-semibold"
            >
              {lang === 'bn' ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-[6px] bg-[#0A7B5C] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]"
            >
              {saving ? '...' : lang === 'bn' ? 'স্লাইড সংরক্ষণ করুন' : 'Save Slide'}
            </button>
          </div>
        </form>
      )}

      {/* Existing Slides List */}
      <div className="space-y-3">
        {sortedSlides.map((slide, idx) => (
          <div
            key={slide.id}
            className={`flex flex-col gap-4 rounded-[8px] border bg-white p-4 sm:flex-row sm:items-center ${
              slide.active ? 'border-[#E2E8F0]' : 'border-dashed border-slate-300 opacity-75'
            }`}
          >
            <div className="h-24 w-full shrink-0 overflow-hidden rounded-[6px] bg-[#0B2239] sm:w-44">
              {slide.imageUrl && (
                <img
                  src={slide.imageUrl}
                  alt={slide.titleBn}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-medium">
                <span className="tabular-nums text-[#E67E22]">#{idx + 1}</span>
                <span className={slide.active ? 'text-[#0A7B5C]' : 'text-slate-500'}>
                  {slide.active
                    ? lang === 'bn'
                      ? 'প্রদর্শিত হচ্ছে'
                      : 'Active'
                    : lang === 'bn'
                      ? 'লুকানো'
                      : 'Hidden'}
                </span>
              </div>
              <h3 className="mt-0.5 truncate text-[16px] font-bold text-[#0B2239]">
                {slide.titleBn}
              </h3>
              <p className="mt-0.5 line-clamp-1 text-[13px] text-slate-500">
                {slide.subtitleBn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => handleMove(idx, -1)}
                className="flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                title="Move up"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={idx === sortedSlides.length - 1}
                onClick={() => handleMove(idx, 1)}
                className="flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] text-slate-600 hover:bg-slate-50 disabled:opacity-35"
                title="Move down"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleToggleActive(slide)}
                className="flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] text-slate-600 hover:bg-slate-50"
                title={slide.active ? 'Hide' : 'Show'}
              >
                {slide.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setEditing({ ...slide })}
                className="flex h-8 w-8 items-center justify-center rounded border border-[#E2E8F0] text-[#0A7B5C] hover:bg-[#0A7B5C]/10"
                title="Edit"
              >
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(slide)}
                className="flex h-8 w-8 items-center justify-center rounded border border-red-100 text-red-600 hover:bg-red-50"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
