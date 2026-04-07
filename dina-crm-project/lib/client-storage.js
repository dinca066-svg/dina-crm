// Client-side storage using localStorage + server sync

export async function loadLocal(key) {
  if (typeof window === 'undefined') return null;
  try {
    const data = localStorage.getItem(`crm-${key}`);
    return data ? JSON.parse(data) : null;
  } catch { return null; }
}

export async function saveLocal(key, data) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`crm-${key}`, JSON.stringify(data));
    // Also sync to server for approval links to work
    const body = {};
    body[key] = data;
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).catch(() => {}); // silent fail on sync
  } catch(e) { console.error(e); }
}
