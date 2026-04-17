/**
 * app.js — Main application controller for WebP2JPG Converter
 * Orchestrates validation, conversion, and download workflows.
 */

const App = (() => {
  // ── State ─────────────────────────────────────────────────
  let state = {
    items: [],      // { file, thumbnail, status, result, error }
    quality: 90,
    isConverting: false
  };

  // ── DOM References ────────────────────────────────────────
  let els = {};

  // ── Initialize ────────────────────────────────────────────
  async function init() {
    // Cache DOM elements
    els = {
      uploadZone: document.getElementById('upload-zone'),
      fileInput: document.getElementById('file-input'),
      qualitySlider: document.getElementById('quality-slider'),
      btnConvert: document.getElementById('btn-convert'),
      btnClear: document.getElementById('btn-clear'),
      btnDownloadAll: document.getElementById('btn-download-all')
    };

    // Check browser support
    const supported = await Validator.checkBrowserSupport();
    if (!supported) {
      UI.showToast(
        'Your browser does not support WebP conversion. Please use Chrome, Firefox, or Edge.',
        'warning'
      );
    }

    // Set up drag & drop
    UI.setupDragDrop(els.uploadZone, handleFilesReceived);

    // Click to upload
    els.uploadZone.addEventListener('click', () => {
      els.fileInput.click();
    });

    // Keyboard accessibility for upload zone
    els.uploadZone.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        els.fileInput.click();
      }
    });

    els.fileInput.addEventListener('change', (e) => {
      if (e.target.files.length > 0) {
        handleFilesReceived(e.target.files);
        e.target.value = ''; // Reset so same file can be re-uploaded
      }
    });

    // Quality slider
    UI.setupQualitySlider();
    els.qualitySlider.addEventListener('input', () => {
      state.quality = parseInt(els.qualitySlider.value);
    });

    // Convert button
    els.btnConvert.addEventListener('click', handleConvertAll);

    // Clear button
    els.btnClear.addEventListener('click', handleClearAll);

    // Download All button
    els.btnDownloadAll.addEventListener('click', handleDownloadAll);

    // Initial render
    render();
  }

  // ── File Handling ─────────────────────────────────────────
  async function handleFilesReceived(fileList) {
    const { accepted, errors } = Validator.validateBatch(fileList, state.items.length);

    // Show validation errors
    if (errors.length > 0) {
      UI.showErrors(errors);
    }

    if (accepted.length === 0) return;

    // Add accepted files to state
    for (const file of accepted) {
      const item = {
        file,
        thumbnail: null,
        status: 'pending',
        result: null,
        error: null
      };

      state.items.push(item);

      // Generate thumbnail async
      Converter.generateThumbnail(file).then(thumbUrl => {
        item.thumbnail = thumbUrl;
        render();
      }).catch(() => {
        // Silently fail thumbnail — file might still convert fine
      });
    }

    if (accepted.length > 0) {
      UI.showToast(
        `${accepted.length} file${accepted.length > 1 ? 's' : ''} added successfully.`,
        'success'
      );
    }

    render();
  }

  // ── Conversion ────────────────────────────────────────────
  async function handleConvertAll() {
    const pendingItems = state.items.filter(i => i.status === 'pending' || i.status === 'error');

    if (pendingItems.length === 0) {
      UI.showToast('No files to convert. Please upload WebP files first.', 'info');
      return;
    }

    state.isConverting = true;
    const quality = state.quality / 100;

    // Process sequentially to prevent UI freeze
    for (const item of pendingItems) {
      item.status = 'converting';
      item.error = null;
      render();

      try {
        const result = await Converter.convertWebPToJPG(item.file, quality);
        item.status = 'done';
        item.result = result;
      } catch (err) {
        item.status = 'error';
        item.error = err.message;
      }

      render();
    }

    state.isConverting = false;
    render();

    const doneCount = state.items.filter(i => i.status === 'done').length;
    const errorCount = state.items.filter(i => i.status === 'error').length;

    if (doneCount > 0) {
      UI.showToast(
        `${doneCount} file${doneCount > 1 ? 's' : ''} converted successfully!` +
        (errorCount > 0 ? ` ${errorCount} failed.` : ''),
        errorCount > 0 ? 'warning' : 'success'
      );
    }
  }

  // ── Download ──────────────────────────────────────────────
  function handleDownloadSingle(index) {
    const item = state.items[index];
    if (!item || item.status !== 'done' || !item.result) return;
    Downloader.downloadSingle(item.result.blob, item.file.name);
  }

  async function handleDownloadAll() {
    const doneItems = state.items
      .filter(i => i.status === 'done' && i.result)
      .map(i => ({ blob: i.result.blob, originalName: i.file.name }));

    if (doneItems.length === 0) {
      UI.showToast('No converted files to download.', 'info');
      return;
    }

    try {
      els.btnDownloadAll.disabled = true;
      els.btnDownloadAll.textContent = 'Packaging ZIP…';
      await Downloader.downloadAllAsZip(doneItems);
      UI.showToast('ZIP download started!', 'success');
    } catch (err) {
      UI.showToast('Failed to create ZIP. Please try downloading individually.', 'error');
    } finally {
      els.btnDownloadAll.disabled = false;
      els.btnDownloadAll.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Download All as ZIP
      `;
    }
  }

  // ── Queue Management ──────────────────────────────────────
  function handleRemoveItem(index) {
    state.items.splice(index, 1);
    render();
  }

  function handleClearAll() {
    if (state.isConverting) {
      UI.showToast('Please wait for conversion to complete.', 'warning');
      return;
    }
    state.items = [];
    render();
    UI.showToast('All files cleared.', 'info');
  }

  // ── Render ────────────────────────────────────────────────
  function render() {
    const pendingCount = state.items.filter(i => i.status === 'pending').length;
    const doneCount = state.items.filter(i => i.status === 'done').length;
    const totalCount = state.items.length;

    UI.renderImageGrid(state.items, {
      onRemove: handleRemoveItem,
      onDownload: handleDownloadSingle
    });

    UI.updateControls(totalCount, state.isConverting);
    UI.updateCounter(pendingCount, doneCount, totalCount);
  }

  // ── Public API ────────────────────────────────────────────
  return { init };
})();

// Boot when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  App.init();
});
