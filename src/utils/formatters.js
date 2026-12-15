// ====================================================================
// SERBIS - UTILITY FORMATTERS
// ====================================================================

/**
 * Format number to Indonesian Rupiah representation (e.g., Rp10.000)
 * @param {number|string} amount
 * @returns {string}
 */
export function formatRupiah(amount) {
  if (amount === undefined || amount === null || isNaN(Number(amount))) {
    return 'Rp0';
  }
  const num = Number(amount);
  return 'Rp' + num.toLocaleString('id-ID');
}

/**
 * Format timestamp or ISO date string to localized Indonesian date
 * @param {string|Date} dateInput
 * @param {boolean} includeTime
 * @returns {string}
 */
export function formatDate(dateInput, includeTime = true) {
  if (!dateInput) return '-';
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return '-';

    const dateOptions = {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    };

    if (includeTime) {
      dateOptions.hour = '2-digit';
      dateOptions.minute = '2-digit';
    }

    return new Intl.DateTimeFormat('id-ID', dateOptions).format(date);
  } catch (err) {
    return String(dateInput);
  }
}

/**
 * Format bytes into human readable format (KB, MB, GB)
 * @param {number} bytes
 * @returns {string}
 */
export function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(1024));
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

/**
 * Extract lowercase extension from filename
 * @param {string} filename
 * @returns {string}
 */
export function getFileExtension(filename) {
  if (!filename) return '';
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop().toLowerCase() : '';
}

/**
 * Generate unique human-readable order number (e.g., SRB-20261030-89F1)
 * @returns {string}
 */
export function generateOrderNumber() {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomChars = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `SRB-${dateStr}-${randomChars}`;
}

/**
 * Truncate long string with ellipsis
 * @param {string} text
 * @param {number} max
 * @returns {string}
 */
export function truncate(text, max = 100) {
  if (!text) return '';
  return text.length > max ? text.slice(0, max) + '...' : text;
}

