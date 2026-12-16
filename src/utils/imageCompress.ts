import { MENU_FIELD_LIMITS } from '../data/defaultMenu';

export interface CompressedImageResult {
  dataUrl: string;
  mimeType: string;
}

export async function compressImageFile(
  file: File,
  kind: 'logo' | 'background'
): Promise<CompressedImageResult> {
  const maxWidth = kind === 'logo' ? 420 : 1280;
  const maxHeight = kind === 'logo' ? 420 : 1800;

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذر قراءة ملف الصورة.'));
      }
    };
    reader.onerror = () => reject(new Error('حدث خطأ أثناء تحميل الصورة.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
    image.src = dataUrl;
  });

  let { width, height } = img;
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر معالجة الصورة في المتصفح.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Preserve transparency for logos via WebP/PNG; use JPEG/WebP for backgrounds
  const mimeCandidates =
    kind === 'logo' ? ['image/webp', 'image/png', 'image/jpeg'] : ['image/jpeg', 'image/webp'];

  for (const mimeType of mimeCandidates) {
    for (const quality of [0.86, 0.72, 0.56, 0.42]) {
      const candidate =
        mimeType === 'image/png'
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL(mimeType, quality);
      if (candidate.length <= MENU_FIELD_LIMITS.mediaDataUrlMax) {
        return { dataUrl: candidate, mimeType };
      }
    }
  }

  // Fallback: downscale further if still large
  canvas.width = Math.max(1, Math.round(width * 0.6));
  canvas.height = Math.max(1, Math.round(height * 0.6));
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const finalData = canvas.toDataURL('image/jpeg', 0.6);
  if (finalData.length > MENU_FIELD_LIMITS.mediaDataUrlMax) {
    throw new Error('حجم الصورة كبير جداً بعد الضغط، يرجى اختيار صورة أصغر.');
  }
  return { dataUrl: finalData, mimeType: 'image/jpeg' };
}
