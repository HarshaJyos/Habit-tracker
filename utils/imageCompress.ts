/**
 * Compresses an image file by resizing it to a maximum width of 1200px
 * and returning it as a compressed base64 string.
 * Enforces a 5MB maximum file size check and strives to output under 500KB.
 */
export async function compressImage(file: File): Promise<string> {
  const MAX_SIZE_MB = 5;
  const MAX_WIDTH = 1200;
  const TARGET_SIZE_KB = 500;

  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    throw new Error('Image size must be less than 5MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Resize down if width exceeds 1200px
        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context could not be created.'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        // Quality tuning
        let quality = 0.8;
        let base64 = canvas.toDataURL('image/jpeg', quality);

        // Loop to scale down quality if size exceeds target (500KB)
        // Approximate base64 character count to bytes: characters * 0.75
        while (base64.length * 0.75 > TARGET_SIZE_KB * 1024 && quality > 0.1) {
          quality -= 0.1;
          base64 = canvas.toDataURL('image/jpeg', quality);
        }

        resolve(base64);
      };
      img.onerror = () => reject(new Error('Failed to load image.'));
      img.src = event.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}
export default compressImage;
