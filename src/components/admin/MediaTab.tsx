import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { uploadPortalImage, type MediaFolder } from '../../lib/mediaUpload';
import type { Lang } from '../../types';

interface MediaItem {
  id: string;
  name: string;
  folder: MediaFolder;
  dataUrl: string;
  sizeBytes: number;
}

interface MediaTabProps {
  lang: Lang;
  onSetHeroImage: (url: string) => void;
  onToast: (msg: string, tone?: 'success' | 'info' | 'error') => void;
}

const FOLDERS: { id: MediaFolder; bn: string; en: string }[] = [
  { id: 'covers', bn: 'বইয়ের কভার', en: 'Book Covers' },
  { id: 'packages', bn: 'প্যাকেজের ছবি', en: 'Package Images' },
  { id: 'hero', bn: 'হিরো ব্যানার', en: 'Hero Banners' },
];

export function MediaTab({ lang, onSetHeroImage, onToast }: MediaTabProps) {
  const [folder, setFolder] = useState<MediaFolder>('covers');
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadFolder = useCallback(async (target: MediaFolder) => {
    setLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'media'), where('folder', '==', target), limit(40))
      );
      const list: MediaItem[] = snap.docs.map((d) => ({
        id: d.id,
        name: String(d.data().name || d.id),
        folder: target,
        dataUrl: String(d.data().dataUrl || ''),
        sizeBytes: Number(d.data().sizeBytes || 0),
      }));
      list.sort((a, b) => b.id.localeCompare(a.id));
      setItems(list);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'media');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFolder(folder);
  }, [folder, loadFolder]);

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      await uploadPortalImage(file, folder);
      await loadFolder(folder);
      onToast(
        lang === 'bn'
          ? 'ছবি অপ্টিমাইজ করে সফলভাবে আপলোড হয়েছে!'
          : 'Image optimized and uploaded successfully!',
        'success'
      );
    } catch (err) {
      console.warn('Image upload failed:', err);
      onToast(
        lang === 'bn'
          ? 'সঠিক ছবি ফাইল (JPG/PNG/WebP) নির্বাচন করুন।'
          : 'Please choose a valid image file (JPG/PNG/WebP).',
        'error'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (item: MediaItem) => {
    try {
      await deleteDoc(doc(db, 'media', item.id));
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      onToast(lang === 'bn' ? 'ছবি মুছে ফেলা হয়েছে' : 'Image deleted', 'info');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `media/${item.id}`);
    }
  };

  const handleCopy = async (item: MediaItem) => {
    try {
      await navigator.clipboard.writeText(item.dataUrl);
      setCopiedId(item.id);
      setTimeout(() => setCopiedId(null), 2000);
      onToast(lang === 'bn' ? 'ছবির ডেটা URL কপি হয়েছে' : 'Image URL copied', 'success');
    } catch {
      onToast(lang === 'bn' ? 'কপি করা যায়নি' : 'Copy failed', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[18px] font-bold text-[#0B2239]">
            {lang === 'bn' ? 'ছবি ও মিডিয়া গ্যালারি' : 'Media Library'}
          </h2>
          <p className="text-[13px] text-slate-500">
            {lang === 'bn'
              ? 'কভার, প্যাকেজ ও হিরো ব্যানারের ছবি সরাসরি অপ্টিমাইজ করে আপলোড, কপি ও ডিলিট করুন'
              : 'Upload optimized images, preview, copy, assign hero banner, or delete'}
          </p>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-2 rounded-[6px] bg-[#0A7B5C] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#08634A]">
          <Upload className="h-4 w-4" />
          <span>
            {uploading
              ? lang === 'bn'
                ? 'আপলোড হচ্ছে...'
                : 'Uploading...'
              : lang === 'bn'
                ? 'নতুন ছবি আপলোড'
                : 'Upload Image'}
          </span>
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
      </div>

      {/* Folder Filter */}
      <div className="flex flex-wrap gap-2">
        {FOLDERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFolder(f.id)}
            className={`rounded-[6px] px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              folder === f.id
                ? 'bg-[#0B2239] text-white'
                : 'border border-[#E2E8F0] bg-white text-slate-700 hover:border-[#0A7B5C]'
            }`}
          >
            {f[lang]}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="rounded-[8px] border border-[#E2E8F0] bg-white py-12 text-center text-[14px] text-slate-500">
          {lang === 'bn' ? 'ছবি লোড হচ্ছে...' : 'Loading images...'}
        </p>
      ) : items.length === 0 ? (
        <div className="rounded-[8px] border border-dashed border-slate-300 bg-white py-14 text-center">
          <ImageIcon className="mx-auto mb-2 h-8 w-8 text-slate-300" />
          <p className="text-[14px] text-slate-600">
            {lang === 'bn'
              ? 'এই ফোল্ডারে এখনো কোনো ছবি আপলোড করা হয়নি।'
              : 'No images uploaded in this folder yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-white"
            >
              <div className="aspect-[4/3] w-full bg-slate-100">
                <img
                  src={item.dataUrl}
                  alt={item.name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                  <p className="font-latin truncate text-[11px] font-medium text-slate-700">
                    {item.name}
                  </p>
                  <p className="tabular-nums text-[10px] text-slate-400">
                    {Math.max(1, Math.round(item.sizeBytes / 1024))} KB
                  </p>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#E2E8F0] px-2 py-1 text-[11px] font-semibold text-[#0B2239] hover:bg-slate-50"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3 w-3 text-[#0A7B5C]" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{lang === 'bn' ? 'কপি' : 'Copy'}</span>
                  </button>
                  {folder === 'hero' && (
                    <button
                      type="button"
                      onClick={() => onSetHeroImage(item.dataUrl)}
                      className="rounded bg-[#0A7B5C]/10 px-2 py-1 text-[11px] font-semibold text-[#0A7B5C] hover:bg-[#0A7B5C]/20"
                    >
                      {lang === 'bn' ? 'হিরো সেট' : 'Set Hero'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    className="rounded border border-red-100 px-2 py-1 text-red-600 hover:bg-red-50"
                    aria-label="Delete image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
