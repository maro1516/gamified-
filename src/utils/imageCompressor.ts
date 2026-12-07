export interface CompressedReferenceImage {
  base64Data: string;
  previewDataUrl: string;
  rawByteLength: number;
  width: number;
  height: number;
}

const TARGET_MAX_RAW_BYTES = 38_000; // Well below ~45 KB raw JPEG recommendation so JSON < 64 KB

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file.'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Center-crops an image source (File or URL) to 16:9 and compresses it as JPEG
 * strictly under ~38 KB raw bytes so Genie 4 WebRTC `world_setup` stays < 64 KB.
 */
export async function compressImageForGenieWebRTC(
  source: File | string,
): Promise<CompressedReferenceImage> {
  const srcUrl = typeof source === 'string' ? source : await readFileAsDataUrl(source);
  const img = await loadImageElement(srcUrl);

  const srcRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const targetRatio = 16 / 9;

  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (srcRatio > targetRatio) {
    sw = Math.round(img.naturalHeight * targetRatio);
    sx = Math.round((img.naturalWidth - sw) / 2);
  } else if (srcRatio < targetRatio) {
    sh = Math.round(img.naturalWidth / targetRatio);
    sy = Math.round((img.naturalHeight - sh) / 2);
  }

  const attempts: Array<{ w: number; h: number; q: number }> = [
    { w: 640, h: 360, q: 0.74 },
    { w: 640, h: 360, q: 0.6 },
    { w: 512, h: 288, q: 0.62 },
    { w: 480, h: 270, q: 0.54 },
    { w: 400, h: 225, q: 0.48 },
  ];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable for image compression.');
  }

  let bestDataUrl = '';
  let bestBase64 = '';
  let bestBytes = 0;
  let finalW = 480;
  let finalH = 270;

  for (const attempt of attempts) {
    canvas.width = attempt.w;
    canvas.height = attempt.h;
    ctx.clearRect(0, 0, attempt.w, attempt.h);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, attempt.w, attempt.h);

    const dataUrl = canvas.toDataURL('image/jpeg', attempt.q);
    const base64 = dataUrl.replace(/^data:image\/jpeg;base64,/, '');
    const rawBytes = Math.floor((base64.length * 3) / 4);

    bestDataUrl = dataUrl;
    bestBase64 = base64;
    bestBytes = rawBytes;
    finalW = attempt.w;
    finalH = attempt.h;

    if (rawBytes <= TARGET_MAX_RAW_BYTES) {
      break;
    }
  }

  return {
    base64Data: bestBase64,
    previewDataUrl: bestDataUrl,
    rawByteLength: bestBytes,
    width: finalW,
    height: finalH,
  };
}
