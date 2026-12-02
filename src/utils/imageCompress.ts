export interface CompressOptions {
  maxDimension?: number;
  quality?: number;
  maxSourceBytes?: number;
}

export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  if (width <= 0 || height <= 0) {
    return { width: maxDimension, height: maxDimension };
  }
  const largest = Math.max(width, height);
  if (largest <= maxDimension) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const ratio = maxDimension / largest;
  return {
    width: Math.max(1, Math.round(width * ratio)),
    height: Math.max(1, Math.round(height * ratio)),
  };
}

export async function compressImageToWebpDataUrl(
  file: File,
  options: CompressOptions = {},
): Promise<string> {
  const {
    maxDimension = 480,
    quality = 0.82,
    maxSourceBytes = 8 * 1024 * 1024,
  } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('Оберіть файл зображення (PNG, JPG або WebP).');
  }
  if (file.size > maxSourceBytes) {
    throw new Error('Файл завеликий (максимум 8 МБ).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Не вдалося прочитати зображення.'));
      image.src = objectUrl;
    });

    const target = computeScaledDimensions(img.width, img.height, maxDimension);
    const canvas = document.createElement('canvas');
    canvas.width = target.width;
    canvas.height = target.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas не підтримується у цьому браузері.');
    }
    ctx.drawImage(img, 0, 0, target.width, target.height);

    const webp = canvas.toDataURL('image/webp', quality);
    if (webp.startsWith('data:image/webp')) {
      return webp;
    }
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
