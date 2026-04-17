/**
 * ui.js — DOM manipulation, drag-drop, animations, and rendering
 */

const UI = (() => {
  // ── Toast Notification System ──────────────────────────────
  let toastTimeout = null;

  function showToast(message, type = 'error') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast--${type}`;
    toast.setAttribute('role', 'alert');

    const iconMap = {
      error: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
      success: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      warning: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
      info: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`
    };

    toast.innerHTML = `
      <span class="toast__icon">${iconMap[type] || iconMap.info}</span>
      <span class="toast__message">${message}</span>
      <button class="toast__close" aria-label="Close notification">&times;</button>
    `;

    toast.querySelector('.toast__close').addEventListener('click', () => {
      toast.classList.add('toast--exit');
      setTimeout(() => toast.remove(), 300);
    });

    container.appendChild(toast);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (toast.parentNode) {
        toast.classList.add('toast--exit');
        setTimeout(() => toast.remove(), 300);
      }
    }, 5000);
  }

  /**
   * Show multiple error messages as toasts.
   */
  function showErrors(errors) {
    errors.forEach((msg, i) => {
      setTimeout(() => showToast(msg, 'error'), i * 200);
    });
  }

  // ── Drag & Drop Setup ─────────────────────────────────────
  function setupDragDrop(dropZone, onFilesReceived) {
    const events = ['dragenter', 'dragover', 'dragleave', 'drop'];
    events.forEach(evt => {
      dropZone.addEventListener(evt, (e) => {
        e.preventDefault();
        e.stopPropagation();
      });
    });

    ['dragenter', 'dragover'].forEach(evt => {
      dropZone.addEventListener(evt, () => {
        dropZone.classList.add('upload-zone--active');
      });
    });

    ['dragleave', 'drop'].forEach(evt => {
      dropZone.addEventListener(evt, () => {
        dropZone.classList.remove('upload-zone--active');
      });
    });

    dropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        onFilesReceived(files);
      }
    });
  }

  // ── Image Card Rendering ──────────────────────────────────
  /**
   * Render the image grid from the app state.
   * @param {Array} items — Array of file state objects
   * @param {Object} callbacks — { onRemove, onDownload }
   */
  function renderImageGrid(items, callbacks) {
    const grid = document.getElementById('image-grid');
    const section = document.getElementById('results-section');
    const downloadAllBtn = document.getElementById('btn-download-all');

    if (items.length === 0) {
      grid.innerHTML = '';
      section.classList.add('hidden');
      return;
    }

    section.classList.remove('hidden');

    // Check if any items are done
    const doneCount = items.filter(i => i.status === 'done').length;
    if (doneCount > 1) {
      downloadAllBtn.classList.remove('hidden');
    } else {
      downloadAllBtn.classList.add('hidden');
    }

    grid.innerHTML = items.map((item, index) => {
      const statusClass = `card--${item.status}`;
      const statusLabel = {
        pending: 'Ready',
        converting: 'Converting…',
        done: 'Completed',
        error: 'Failed'
      }[item.status];

      const statusIcon = {
        pending: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
        converting: `<div class="spinner"></div>`,
        done: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
        error: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`
      }[item.status];

      const thumbnail = item.thumbnail
        ? `<img src="${item.thumbnail}" alt="${item.file.name}" class="card__thumb" loading="lazy" />`
        : `<div class="card__thumb-placeholder"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg></div>`;

      const sizeInfo = item.status === 'done' && item.result
        ? `<div class="card__sizes">
            <span class="card__size-original">${Converter.formatFileSize(item.result.originalSize)}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
            <span class="card__size-converted">${Converter.formatFileSize(item.result.convertedSize)}</span>
           </div>`
        : `<div class="card__sizes"><span>${Converter.formatFileSize(item.file.size)}</span></div>`;

      const dimensions = item.status === 'done' && item.result
        ? `<div class="card__dimensions">${item.result.width} × ${item.result.height}px</div>`
        : '';

      const actions = item.status === 'done'
        ? `<button class="card__btn card__btn--download" data-index="${index}" aria-label="Download ${item.file.name}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            Download
           </button>`
        : '';

      const removeBtn = item.status !== 'converting'
        ? `<button class="card__remove" data-index="${index}" aria-label="Remove ${item.file.name}">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
           </button>`
        : '';

      const errorMsg = item.status === 'error' && item.error
        ? `<div class="card__error">${item.error}</div>`
        : '';

      const progressBar = item.status === 'converting'
        ? `<div class="card__progress"><div class="card__progress-bar"></div></div>`
        : '';

      return `
        <div class="card ${statusClass}" data-index="${index}">
          ${removeBtn}
          <div class="card__thumb-wrapper">
            ${thumbnail}
            <div class="card__status-badge">
              ${statusIcon}
              <span>${statusLabel}</span>
            </div>
          </div>
          <div class="card__info">
            <div class="card__name" title="${item.file.name}">${item.file.name}</div>
            ${sizeInfo}
            ${dimensions}
            ${errorMsg}
            ${progressBar}
            ${actions}
          </div>
        </div>
      `;
    }).join('');

    // Bind event listeners
    grid.querySelectorAll('.card__remove').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.index);
        callbacks.onRemove(idx);
      });
    });

    grid.querySelectorAll('.card__btn--download').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = parseInt(e.currentTarget.dataset.index);
        callbacks.onDownload(idx);
      });
    });
  }

  // ── Quality Slider ────────────────────────────────────────
  function setupQualitySlider() {
    const slider = document.getElementById('quality-slider');
    const valueDisplay = document.getElementById('quality-value');

    function updateSlider() {
      valueDisplay.textContent = `${slider.value}%`;
      // Update CSS custom property for fill
      const pct = ((slider.value - slider.min) / (slider.max - slider.min)) * 100;
      slider.style.setProperty('--slider-fill', `${pct}%`);
    }

    slider.addEventListener('input', updateSlider);
    updateSlider(); // init
  }

  // ── Control Buttons Visibility ────────────────────────────
  function updateControls(itemCount, hasConverting) {
    const controlsSection = document.getElementById('controls-section');
    const convertBtn = document.getElementById('btn-convert');
    const clearBtn = document.getElementById('btn-clear');

    if (itemCount > 0) {
      controlsSection.classList.remove('hidden');
    } else {
      controlsSection.classList.add('hidden');
    }

    convertBtn.disabled = hasConverting;
  }

  // ── Counter Badge ─────────────────────────────────────────
  function updateCounter(pending, done, total) {
    const counter = document.getElementById('file-counter');
    if (total === 0) {
      counter.classList.add('hidden');
      return;
    }
    counter.classList.remove('hidden');
    counter.textContent = done === total
      ? `✓ ${total} file${total > 1 ? 's' : ''} converted`
      : `${total} file${total > 1 ? 's' : ''} selected`;
  }

  return {
    showToast,
    showErrors,
    setupDragDrop,
    renderImageGrid,
    setupQualitySlider,
    updateControls,
    updateCounter
  };
})();
