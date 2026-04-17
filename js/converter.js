/**
 * converter.js — WebP to JPG conversion using Canvas API
 * All processing happens client-side, no data leaves the browser.
 */

const Converter = (() => {
  /**
   * Convert a WebP file to JPG.
   * @param {File} file — The source WebP file
   * @param {number} quality — JPG quality 0.01–1.0
   * @returns {Promise<{ blob: Blob, dataUrl: string, width: number, height: number, originalSize: number, convertedSize: number }>}
   */
  function convertWebPToJPG(file, quality = 0.9) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();

      reader.onload = (e) => {
        const img = new Image();

        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;

            const ctx = canvas.getContext('2d');
            // Fill with white background (JPG doesn't support transparency)
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            // Draw the image on top
            ctx.drawImage(img, 0, 0);

            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error(`Failed to convert "${file.name}". The file may be corrupt.`));
                  return;
                }

                // Create a data URL for preview
                const previewReader = new FileReader();
                previewReader.onload = () => {
                  resolve({
                    blob,
                    dataUrl: previewReader.result,
                    width: img.naturalWidth,
                    height: img.naturalHeight,
                    originalSize: file.size,
                    convertedSize: blob.size
                  });
                };
                previewReader.readAsDataURL(blob);
              },
              'image/jpeg',
              quality
            );
          } catch (err) {
            reject(new Error(`Failed to convert "${file.name}". ${err.message}`));
          }
        };

        img.onerror = () => {
          reject(new Error(`Failed to load "${file.name}". The file may be corrupt or not a valid image.`));
        };

        img.src = e.target.result;
      };

      reader.onerror = () => {
        reject(new Error(`Failed to read "${file.name}". Please try again.`));
      };

      reader.readAsDataURL(file);
    });
  }

  /**
   * Generate a thumbnail data URL from a File.
   * @param {File} file
   * @param {number} maxSize — max width/height for the thumbnail
   * @returns {Promise<string>} data URL
   */
  function generateThumbnail(file, maxSize = 200) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let w = img.naturalWidth;
          let h = img.naturalHeight;

          if (w > h) {
            if (w > maxSize) { h = h * (maxSize / w); w = maxSize; }
          } else {
            if (h > maxSize) { w = w * (maxSize / h); h = maxSize; }
          }

          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.7));
        };
        img.onerror = () => reject(new Error('Failed to generate thumbnail'));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error('Failed to read file for thumbnail'));
      reader.readAsDataURL(file);
    });
  }

  /**
   * Format bytes to human-readable string.
   * @param {number} bytes
   * @returns {string}
   */
  function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(i > 0 ? 1 : 0) + ' ' + units[i];
  }

  return { convertWebPToJPG, generateThumbnail, formatFileSize };
})();
