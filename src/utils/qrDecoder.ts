import jsQR from 'jsqr';

interface NativeBarcodeResult {
  rawValue?: string;
}

interface NativeBarcodeDetector {
  detect: (source: ImageBitmap | HTMLCanvasElement | HTMLVideoElement) => Promise<NativeBarcodeResult[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats?: string[] }) => NativeBarcodeDetector;
  }
}

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
];

export const SUPPORTED_IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'];

export function isSupportedImageFile(file: File): boolean {
  const mimeOk = SUPPORTED_IMAGE_MIME_TYPES.includes(file.type.toLowerCase());
  const name = file.name.toLowerCase();
  const extOk = SUPPORTED_IMAGE_EXTENSIONS.some((ext) => name.endsWith(ext));
  return mimeOk || extOk;
}

export function getNativeBarcodeDetector(): NativeBarcodeDetector | null {
  if (typeof window === 'undefined' || !window.BarcodeDetector) return null;
  try {
    return new window.BarcodeDetector({ formats: ['qr_code'] });
  } catch {
    return null;
  }
}

function drawResized(
  source: ImageBitmap | HTMLImageElement,
  naturalW: number,
  naturalH: number,
  maxDimension: number,
): HTMLCanvasElement {
  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Unable to create image processing canvas.');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(source, 0, 0, width, height);
  return canvas;
}

function applyContrastAndThreshold(imageData: ImageData, threshold: number | null): ImageData {
  const copy = new Uint8ClampedArray(imageData.data);
  for (let i = 0; i < copy.length; i += 4) {
    const lum = 0.299 * copy[i] + 0.587 * copy[i + 1] + 0.114 * copy[i + 2];
    const v = threshold === null
      ? Math.max(0, Math.min(255, (lum - 128) * 1.65 + 128))
      : lum >= threshold
        ? 255
        : 0;
    copy[i] = v;
    copy[i + 1] = v;
    copy[i + 2] = v;
    copy[i + 3] = 255;
  }
  return new ImageData(copy, imageData.width, imageData.height);
}

function runJsQrWithFallbacks(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const raw = ctx.getImageData(0, 0, canvas.width, canvas.height);

  // Pass 1: standard + inverted
  const first = jsQR(raw.data, raw.width, raw.height, { inversionAttempts: 'attemptBoth' });
  if (first?.data) return first.data;

  // Pass 2: high contrast grayscale
  const contrasted = applyContrastAndThreshold(raw, null);
  const second = jsQR(contrasted.data, contrasted.width, contrasted.height, {
    inversionAttempts: 'attemptBoth',
  });
  if (second?.data) return second.data;

  // Pass 3: crisp binary threshold
  const thresholded = applyContrastAndThreshold(raw, 138);
  const third = jsQR(thresholded.data, thresholded.width, thresholded.height, {
    inversionAttempts: 'attemptBoth',
  });
  if (third?.data) return third.data;

  return null;
}

async function loadImageSource(
  file: File,
): Promise<{ source: ImageBitmap | HTMLImageElement; width: number; height: number; cleanup: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // Fallback to HTMLImageElement if createImageBitmap rejects orientation option
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('This file could not be read as a valid image.'));
      el.src = objectUrl;
    });
    return {
      source: img,
      width: img.naturalWidth || img.width,
      height: img.naturalHeight || img.height,
      cleanup: () => URL.revokeObjectURL(objectUrl),
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export interface DecodeImageOutcome {
  results: string[];
  width: number;
  height: number;
  engine: 'native' | 'jsqr' | 'combined';
}

export async function decodeQRCodesFromFile(file: File): Promise<DecodeImageOutcome> {
  if (!isSupportedImageFile(file)) {
    throw new Error('Unsupported format. Please select a PNG, JPG, JPEG, or WebP image.');
  }
  if (file.size === 0) {
    throw new Error('The selected file appears to be empty.');
  }

  const loaded = await loadImageSource(file);
  const found = new Set<string>();
  let usedNative = false;
  let usedJsQr = false;

  try {
    // 1. Try native BarcodeDetector first (supports multiple QR codes in one image)
    const detector = getNativeBarcodeDetector();
    if (detector) {
      try {
        const nativeCanvas = drawResized(loaded.source, loaded.width, loaded.height, 1800);
        const barcodes = await detector.detect(nativeCanvas);
        for (const barcode of barcodes) {
          if (barcode.rawValue && barcode.rawValue.trim()) {
            found.add(barcode.rawValue.trim());
            usedNative = true;
          }
        }
      } catch {
        // Native detector failed or unavailable for this image; fall through to jsQR
      }
    }

    // 2. Run jsQR multi-resolution passes if nothing found yet
    if (found.size === 0) {
      for (const maxDim of [1400, 900, 600]) {
        const canvas = drawResized(loaded.source, loaded.width, loaded.height, maxDim);
        const value = runJsQrWithFallbacks(canvas);
        if (value) {
          found.add(value.trim());
          usedJsQr = true;
          break;
        }
      }
    }

    return {
      results: Array.from(found),
      width: loaded.width,
      height: loaded.height,
      engine: usedNative && usedJsQr ? 'combined' : usedNative ? 'native' : 'jsqr',
    };
  } finally {
    loaded.cleanup();
  }
}

export function decodeQRCodeFromVideoCanvas(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const hit = jsQR(imgData.data, imgData.width, imgData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return hit?.data ? hit.data.trim() : null;
}
