/**
 * downloader.js — File download and ZIP packaging logic
 * Uses FileSaver.js and JSZip (loaded via CDN in index.html)
 */

const Downloader = (() => {
  /**
   * Transform a filename from .webp to .jpg
   * @param {string} originalName
   * @returns {string}
   */
  function toJpgFilename(originalName) {
    const dotIndex = originalName.lastIndexOf('.');
    const baseName = dotIndex > 0 ? originalName.substring(0, dotIndex) : originalName;
    return baseName + '.jpg';
  }

  /**
   * Download a single converted file.
   * @param {Blob} blob — The converted JPG blob
   * @param {string} originalFilename — Original .webp filename
   */
  function downloadSingle(blob, originalFilename) {
    const jpgName = toJpgFilename(originalFilename);
    saveAs(blob, jpgName);
  }

  /**
   * Download all converted files as a single ZIP archive.
   * @param {Array<{ blob: Blob, originalName: string }>} files
   * @returns {Promise<void>}
   */
  async function downloadAllAsZip(files) {
    if (!files || files.length === 0) return;

    const zip = new JSZip();

    for (const file of files) {
      const jpgName = toJpgFilename(file.originalName);
      zip.file(jpgName, file.blob);
    }

    const zipBlob = await zip.generateAsync({
      type: 'blob',
      compression: 'DEFLATE',
      compressionOptions: { level: 6 }
    });

    const timestamp = new Date().toISOString().slice(0, 10);
    saveAs(zipBlob, `webp2jpg_${timestamp}.zip`);
  }

  return { downloadSingle, downloadAllAsZip, toJpgFilename };
})();
