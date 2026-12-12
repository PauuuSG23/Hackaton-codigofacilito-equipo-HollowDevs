export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg'];
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

export interface PreparedImage {
  file: File;
  name: string;
  size: number;
  width: number;
  height: number;
  dataUrl: string; // imagen completa, solo en memoria
  thumb: string; // miniatura comprimida, apta para LocalStorage
}

export const validateImage = (file: File): string | null => {
  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return 'Ese archivo no es una imagen PNG o JPEG. Elige una captura en formato PNG o JPG.';
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'La imagen pesa más de 10 MB. Prueba con una captura más pequeña.';
  }
  return null;
};

const readAsDataUrl = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No pudimos leer la imagen.'));
    reader.readAsDataURL(file);
  });

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('La imagen parece estar dañada.'));
    img.src = src;
  });

export const makeThumb = (img: HTMLImageElement, max = 360): string => {
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.72);
};

export const prepareImage = async (file: File): Promise<PreparedImage> => {
  const dataUrl = await readAsDataUrl(file);
  const img = await loadImage(dataUrl);
  return {
    file,
    name: file.name,
    size: file.size,
    width: img.naturalWidth,
    height: img.naturalHeight,
    dataUrl,
    thumb: makeThumb(img),
  };
};

/** Captura de pantalla con permiso explícito del usuario (getDisplayMedia). */
export const canCaptureScreen = () =>
  typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getDisplayMedia;

export const captureScreen = async (): Promise<File> => {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
  try {
    const video = document.createElement('video');
    video.srcObject = stream;
    video.muted = true;
    await video.play();
    await new Promise((r) => setTimeout(r, 350));
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('No se pudo crear la captura.');
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    return new File([blob], `captura-${stamp}.png`, { type: 'image/png' });
  } finally {
    stream.getTracks().forEach((t) => t.stop());
  }
};
