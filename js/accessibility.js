// Shared modal focus management, keyboard dismissal, and connection feedback.
(() => {
  const focusable = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');
  let activeDialog = null;
  let returnFocus = null;
  let inertNodes = [];

  function clearInert() {
    inertNodes.forEach((node) => {
      node.inert = false;
      node.removeAttribute('aria-hidden');
    });
    inertNodes = [];
  }

  function syncDialog() {
    const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
    if (dialog === activeDialog) return;
    clearInert();
    if (activeDialog && !dialog && returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    activeDialog = dialog;
    if (!dialog) return;
    returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!dialog.hasAttribute('tabindex')) dialog.tabIndex = -1;
    const root = dialog.closest('.mod, .pv, .lt, .lt-confirm') || dialog;
    const host = root.parentElement;
    if (host) {
      inertNodes = [...host.children].filter((node) => node !== root && !node.contains(root));
      inertNodes.forEach((node) => {
        node.inert = true;
        node.setAttribute('aria-hidden', 'true');
      });
    }
    requestAnimationFrame(() => {
      if (dialog.isConnected) (dialog.querySelector(focusable) || dialog).focus({ preventScroll: true });
    });
  }

  document.addEventListener('keydown', (event) => {
    if (!activeDialog) return;
    if (event.key === 'Escape') {
      const root = activeDialog.closest('.mod, .pv, .lt, .lt-confirm');
      const close = activeDialog.querySelector('[data-a$="Close"], [data-a$="close"], [data-a="close"], [data-a="pclose"], [data-a="sclose"], [data-a="lclose"], [data-a="pvClose"]');
      (close || root)?.click();
      event.preventDefault();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...activeDialog.querySelectorAll(focusable)].filter((node) => node.offsetParent !== null);
    if (!items.length) return event.preventDefault();
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      last.focus();
      event.preventDefault();
    } else if (!event.shiftKey && document.activeElement === last) {
      first.focus();
      event.preventDefault();
    }
  });

  const status = document.getElementById('app-status');
  let statusTimer = 0;
  function announceConnection() {
    if (!status) return;
    const online = navigator.onLine;
    status.textContent = document.documentElement.lang === 'vi'
      ? online ? 'Đã kết nối lại' : 'Bạn đang ngoại tuyến. Thay đổi sẽ đồng bộ khi có mạng.'
      : online ? 'Back online' : 'You are offline. Changes will sync when your connection returns.';
    status.classList.toggle('is-offline', !online);
    status.hidden = false;
    clearTimeout(statusTimer);
    if (online) statusTimer = setTimeout(() => { status.hidden = true; }, 3500);
  }

  addEventListener('offline', announceConnection);
  addEventListener('online', announceConnection);
  addEventListener('error', () => {
    if (!status) return;
    status.textContent = document.documentElement.lang === 'vi'
      ? 'Có lỗi xảy ra. Vui lòng thử lại.'
      : 'Something went wrong. Please try again.';
    status.hidden = false;
  });
  addEventListener('unhandledrejection', (event) => {
    console.error('[LoveSync] Unhandled async error', event.reason);
    if (!status) return;
    status.textContent = document.documentElement.lang === 'vi'
      ? 'Không thể hoàn tất thao tác. Vui lòng thử lại.'
      : 'The action could not be completed. Please try again.';
    status.hidden = false;
  });
  new MutationObserver(syncDialog).observe(document.body, { childList: true, subtree: true });
  syncDialog();
  if (!navigator.onLine) announceConnection();
})();
