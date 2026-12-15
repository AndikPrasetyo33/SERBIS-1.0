// ====================================================================
// SERBIS - SUPABASE STORAGE UTILITIES
// ====================================================================
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { MAX_FILE_SIZE_BYTES, ALLOWED_EXTENSIONS } from '../lib/constants';
import { getFileExtension } from './formatters';

/**
 * Sanitize a filename to avoid problematic characters in storage keys
 */
export function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

/**
 * Validate a file before upload
 * @param {File} file
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateFile(file) {
  if (!file) {
    return { valid: false, error: 'File tidak ditemukan.' };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `Ukuran file "${file.name}" melebihi batas maksimal 10MB.`,
    };
  }

  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return {
      valid: false,
      error: `Format file .${ext} tidak didukung. Format yang diizinkan: ${ALLOWED_EXTENSIONS.join(', ')}`,
    };
  }

  return { valid: true };
}

/**
 * Upload single order input file by consumer
 */
export async function uploadOrderInputFile(orderId, userId, file) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const validation = validateFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const cleanName = sanitizeFileName(file.name);
  const filePath = `${userId}/${orderId}/${Date.now()}_${cleanName}`;

  const { error: uploadError } = await supabase.storage
    .from('order-files')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah file ${file.name}: ${uploadError.message}`);
  }

  return {
    fileName: file.name,
    filePath,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
  };
}

/**
 * Upload payment proof image or PDF by consumer
 */
export async function uploadPaymentProofFile(orderId, userId, file) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('Ukuran bukti pembayaran maksimal 10MB.');
  }

  const cleanName = sanitizeFileName(file.name);
  const filePath = `${userId}/${orderId}/proof_${Date.now()}_${cleanName}`;

  const { error: uploadError } = await supabase.storage
    .from('payment-proofs')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah bukti pembayaran: ${uploadError.message}`);
  }

  return filePath;
}

/**
 * Upload result/deliverable file by admin
 */
export async function uploadResultDeliverableFile(orderId, file) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const cleanName = sanitizeFileName(file.name);
  const filePath = `results/${orderId}/${Date.now()}_${cleanName}`;

  const { error: uploadError } = await supabase.storage
    .from('result-files')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Gagal mengunggah hasil pekerjaan: ${uploadError.message}`);
  }

  return {
    fileName: file.name,
    filePath,
    fileSize: file.size,
    mimeType: file.type || 'application/octet-stream',
  };
}

/**
 * Generate a temporary signed URL for private bucket downloads
 * @param {'order-files' | 'result-files' | 'payment-proofs'} bucket
 * @param {string} filePath
 * @param {number} expiresInSeconds
 * @returns {Promise<string>}
 */
export async function getPrivateSignedUrl(bucket, filePath, expiresInSeconds = 3600) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, expiresInSeconds);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Gagal membuat signed URL untuk file.');
  }

  return data.signedUrl;
}

const ALLOWED_AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_AVATAR_INPUT_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Validate an image file before opening cropper/upload
 * @param {File} file
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateAvatarFile(file) {
  if (!file) {
    return { valid: false, error: 'File gambar tidak ditemukan.' };
  }
  if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
    return { valid: false, error: 'Format foto harus JPG, PNG, atau WEBP.' };
  }
  if (file.size > MAX_AVATAR_INPUT_BYTES) {
    return { valid: false, error: 'Ukuran foto maksimal 5MB.' };
  }
  return { valid: true };
}

/**
 * Upload an already-cropped avatar Blob to Supabase Storage ('avatars' bucket) with data URL fallback
 * @param {string} userId
 * @param {Blob} blob
 * @param {string} dataUrl
 * @returns {Promise<string>}
 */
export async function uploadCroppedAvatar(userId, blob, dataUrl) {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase belum dikonfigurasi.');
  }

  const filePath = `${userId}/avatar_${Date.now()}.jpg`;

  try {
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, blob, {
        contentType: 'image/jpeg',
        cacheControl: '3600',
        upsert: true,
      });

    if (!uploadError) {
      const { data: urlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      if (urlData?.publicUrl) {
        return urlData.publicUrl;
      }
    }
  } catch (err) {
    // Fallback to compressed data URL if avatars bucket is not yet created
    console.warn('Avatars bucket upload unavailable, using compressed data URL:', err?.message);
  }

  return dataUrl;
}

/**
 * Center-crop and compress an image file into a square JPEG avatar
 * @param {File} file
 * @param {number} targetSize
 * @returns {Promise<{ blob: Blob, dataUrl: string }>}
 */
export function compressAvatarImage(file, targetSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('File gambar tidak ditemukan.'));
      return;
    }

    if (!ALLOWED_AVATAR_TYPES.includes(file.type)) {
      reject(new Error('Format foto harus JPG, PNG, atau WEBP.'));
      return;
    }

    if (file.size > MAX_AVATAR_INPUT_BYTES) {
      reject(new Error('Ukuran foto maksimal 5MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('File gambar tidak valid atau rusak.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Browser tidak mendukung pemrosesan gambar.'));
          return;
        }

        // Center-crop square from source image
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, targetSize, targetSize);

        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('Gagal memproses foto profil.'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          0.85
        );
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Upload profile avatar to Supabase Storage ('avatars' bucket) with compact data URL fallback
 * @param {string} userId
 * @param {File} file
 * @returns {Promise<string>}
 */
export async function uploadProfileAvatar(userId, file) {
  const { blob, dataUrl } = await compressAvatarImage(file, 256);
  return uploadCroppedAvatar(userId, blob, dataUrl);
}

