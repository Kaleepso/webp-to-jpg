/**
 * validator.js — File validation for WebP2JPG converter
 * Handles type checking, size limits, and batch constraints.
 */

const Validator = (() => {
  const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB
  const MAX_BATCH_SIZE = 20;
  const ACCEPTED_MIME = 'image/webp';
  const ACCEPTED_EXT = '.webp';

  /**
   * Validate a single file.
   * @param {File} file
   * @returns {{ valid: boolean, error: string|null }}
   */
  function validateFile(file) {
    // Check MIME type and extension
    const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    if (file.type !== ACCEPTED_MIME && ext !== ACCEPTED_EXT) {
      return {
        valid: false,
        error: `"${file.name}" is not a WebP file. Only .webp files are supported.`
      };
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      return {
        valid: false,
        error: `"${file.name}" (${sizeMB}MB) exceeds the 20MB size limit.`
      };
    }

    return { valid: true, error: null };
  }

  /**
   * Validate a batch of files. Returns accepted files and errors.
   * @param {FileList|File[]} files
   * @param {number} currentQueueSize — how many files are already in the queue
   * @returns {{ accepted: File[], errors: string[] }}
   */
  function validateBatch(files, currentQueueSize = 0) {
    const accepted = [];
    const errors = [];
    const fileArray = Array.from(files);

    // Check batch limit
    const totalAfter = currentQueueSize + fileArray.length;
    if (totalAfter > MAX_BATCH_SIZE) {
      const available = MAX_BATCH_SIZE - currentQueueSize;
      if (available <= 0) {
        errors.push(`Batch limit reached. Maximum ${MAX_BATCH_SIZE} images at one time.`);
        return { accepted, errors };
      }
      errors.push(
        `Only ${available} more file(s) can be added (limit: ${MAX_BATCH_SIZE}). Extra files were skipped.`
      );
      // Only process files up to the limit
      fileArray.splice(available);
    }

    for (const file of fileArray) {
      const result = validateFile(file);
      if (result.valid) {
        accepted.push(file);
      } else {
        errors.push(result.error);
      }
    }

    return { accepted, errors };
  }

  /**
   * Check if the browser supports WebP rendering.
   * @returns {Promise<boolean>}
   */
  function checkBrowserSupport() {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.width > 0 && img.height > 0);
      img.onerror = () => resolve(false);
      img.src = 'data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiTjt7REA';
    });
  }

  return { validateFile, validateBatch, checkBrowserSupport, MAX_FILE_SIZE, MAX_BATCH_SIZE };
})();
