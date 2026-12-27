"use client";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_IMAGE_DIMENSION = 1600;
const DEFAULT_QUALITY = 0.85;
const FALLBACK_QUALITIES = [0.75, 0.65];

function replaceExtension(filename: string, ext: string): string {
  const base = filename.replace(/\.[^.]+$/, "") || "product-photo";
  return `${base}${ext}`;
}

function loadBitmapOrImage(file: File): Promise<{
  width: number;
  height: number;
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file).then((bmp) => ({
      width: bmp.width,
      height: bmp.height,
      draw: (ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h),
      cleanup: () => bmp.close(),
    }));
  }

  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      resolve({
        width: img.naturalWidth,
        height: img.naturalHeight,
        draw: (ctx, w, h) => ctx.drawImage(img, 0, 0, w, h),
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error(`"${file.name}" could not be read as an image.`));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mimeType, quality));
}

/**
 * Compresses and resizes a photo on the client for fast, reliable mobile uploads.
 * - Max dimension: 1600px (preserves aspect ratio, never upscales)
 * - Format: WebP (preferred) or JPEG at 85% quality
 * - Enforces <= 5 MB final size with clear error messages
 */
export async function compressImageForUpload(
  file: File,
  options: { maxDimension?: number; quality?: number; maxBytes?: number } = {}
): Promise<File> {
  if (!file.type.startsWith("image/")) {
    throw new Error(`"${file.name}" is not a supported image file. Choose JPG, PNG, WebP, or AVIF.`);
  }

  const maxDimension = options.maxDimension ?? MAX_IMAGE_DIMENSION;
  const maxBytes = options.maxBytes ?? MAX_UPLOAD_BYTES;
  const initialQuality = options.quality ?? DEFAULT_QUALITY;

  const decoded = await loadBitmapOrImage(file);
  try {
    const longest = Math.max(decoded.width, decoded.height);
    const scale = longest > maxDimension ? maxDimension / longest : 1;
    const targetW = Math.max(1, Math.round(decoded.width * scale));
    const targetH = Math.max(1, Math.round(decoded.height * scale));

    // Skip re-encoding if already small, supported, and within dimensions
    const alreadyOptimal =
      scale === 1 &&
      file.size <= 900 * 1024 &&
      ["image/webp", "image/jpeg", "image/jpg", "image/avif"].includes(file.type);
    if (alreadyOptimal) return file;

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Your browser could not process this image for compression.");
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    decoded.draw(ctx, targetW, targetH);

    // Prefer WebP; fall back to JPEG if browser cannot encode WebP
    let mime = "image/webp";
    let ext = ".webp";
    let blob = await canvasToBlob(canvas, mime, initialQuality);
    if (!blob || blob.type !== "image/webp") {
      mime = "image/jpeg";
      ext = ".jpg";
      blob = await canvasToBlob(canvas, mime, initialQuality);
    }

    if (!blob) {
      throw new Error(`Failed to compress "${file.name}". Please try another photo.`);
    }

    // Step quality down gently only if still above 5 MB
    for (const q of FALLBACK_QUALITIES) {
      if (blob.size <= maxBytes) break;
      const retry = await canvasToBlob(canvas, mime, q);
      if (retry && retry.size < blob.size) blob = retry;
    }

    if (blob.size > maxBytes) {
      throw new Error(
        `"${file.name}" is still larger than 5 MB after compression. Please pick a smaller image.`
      );
    }

    return new File([blob], replaceExtension(file.name, ext), {
      type: mime,
      lastModified: Date.now(),
    });
  } finally {
    decoded.cleanup();
  }
}
