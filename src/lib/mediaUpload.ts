import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';

export type MediaFolder = 'covers' | 'packages' | 'hero';

export interface UploadedMediaResult {
  id: string;
  url: string;
  name: string;
  folder: MediaFolder;
  sizeBytes: number;
}

/**
 * Resizes and compresses an image file into a lightweight JPEG data URL
 * so it loads fast and persists reliably without requiring a separate Storage bucket.
 */
export async function compressImageToDataUrl(
  file: File,
  folder: MediaFolder
): Promise<string> {
  const maxWidth = folder === 'hero' ? 1280 : 720;
  const maxBytes = 220_000;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Invalid image file'));
      el.src = objectUrl;
    });

    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');

    // Fill white background for transparent PNGs converted to JPEG
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const qualities = [0.82, 0.72, 0.62, 0.5];
    let dataUrl = canvas.toDataURL('image/jpeg', qualities[0]);
    for (let i = 1; i < qualities.length && dataUrl.length > maxBytes; i++) {
      dataUrl = canvas.toDataURL('image/jpeg', qualities[i]);
    }

    if (dataUrl.length > 320_000) {
      // Final downscale fallback for extremely dense images
      const smallCanvas = document.createElement('canvas');
      smallCanvas.width = Math.max(1, Math.round(targetW * 0.65));
      smallCanvas.height = Math.max(1, Math.round(targetH * 0.65));
      const sCtx = smallCanvas.getContext('2d');
      if (sCtx) {
        sCtx.fillStyle = '#FFFFFF';
        sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
        sCtx.drawImage(img, 0, 0, smallCanvas.width, smallCanvas.height);
        dataUrl = smallCanvas.toDataURL('image/jpeg', 0.6);
      }
    }

    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

/**
 * Uploads an optimized image into the Firestore `media` collection (instant, CORS-free,
 * and works out of the box even when Firebase Storage bucket is not provisioned).
 */
export async function uploadPortalImage(
  file: File,
  folder: MediaFolder
): Promise<UploadedMediaResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported');
  }

  const dataUrl = await compressImageToDataUrl(file, folder);
  const id = `img-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || `${id}.jpg`;

  try {
    await setDoc(doc(db, 'media', id), {
      name: safeName,
      folder,
      dataUrl,
      sizeBytes: dataUrl.length,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `media/${id}`);
  }

  return {
    id,
    url: dataUrl,
    name: safeName,
    folder,
    sizeBytes: dataUrl.length,
  };
}

/**
 * Attempts PDF upload to Firebase Storage when enabled; gracefully throws a friendly
 * message without noisy storage/unknown console errors if Storage is unavailable.
 */
export async function uploadPdfToStorage(file: File): Promise<string> {
  if (file.type !== 'application/pdf') {
    throw new Error('INVALID_PDF');
  }
  const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
  const storageRef = ref(storage, `ebooks/${safeName}`);
  try {
    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  } catch {
    console.warn('Firebase Storage bucket is not active for PDF uploads; use a direct PDF URL.');
    throw new Error('STORAGE_UNAVAILABLE');
  }
}
