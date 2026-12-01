import { getStoredToken } from '../services/api.js';

/** Downloads a protected file (PDF/CSV) using fetch + Bearer token, then triggers a normal browser save. */
export async function downloadFile(url, filename) {
  const token = getStoredToken();
  const res = await fetch(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    let message = 'Could not generate the file. Please try again.';
    try { message = (await res.json()).message || message; } catch { /* ignore */ }
    throw new Error(message);
  }
  const blob = await res.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(link.href);
}
