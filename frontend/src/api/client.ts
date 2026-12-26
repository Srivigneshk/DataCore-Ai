const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getToken(): string | null {
  return localStorage.getItem('datacore_token');
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem('datacore_token', token);
  else localStorage.removeItem('datacore_token');
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      errMsg = data.error || errMsg;
    } catch {
      // ignore json parse error
    }
    throw new Error(errMsg);
  }

  return res.json() as Promise<T>;
}

export function getPdfDownloadUrl(recommendationId: number): string {
  return `${API_BASE}/api/recommendations/${recommendationId}/pdf`;
}

export function formatCurrency(usd: number, currency: 'USD' | 'INR' = 'USD', rate = 85): string {
  if (currency === 'INR') {
    const inr = Math.round(usd * rate);
    if (inr >= 10_000_000) {
      return `₹${(inr / 10_000_000).toFixed(2)} Cr`;
    }
    if (inr >= 100_000) {
      return `₹${(inr / 100_000).toFixed(2)} L`;
    }
    return `₹${inr.toLocaleString('en-IN')}`;
  }
  return `$${Math.round(usd).toLocaleString('en-US')}`;
}
