const API_BASE = '/api';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let payload = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json();
  } else {
    const text = await response.text();
    payload = text ? { message: text } : null;
  }

  if (!response.ok) {
    const message =
      payload?.error ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
}

export async function fetchSystemConfig() {
  return request('/config');
}

export async function submitSpeedReading({ speed, vehicleId }) {
  return request('/readings', {
    method: 'POST',
    body: JSON.stringify({
      speed,
      ...(vehicleId ? { vehicleId } : {}),
    }),
  });
}

export async function fetchReadings({ status, limit } = {}) {
  const params = new URLSearchParams();
  if (status && status !== 'All') {
    params.set('status', status);
  }
  if (limit) {
    params.set('limit', String(limit));
  }
  const query = params.toString();
  return request(`/readings${query ? `?${query}` : ''}`);
}

export async function fetchReadingStats() {
  return request('/readings/stats');
}

export async function fetchReviewQueue(status = 'All') {
  const params = new URLSearchParams();
  if (status && status !== 'All') {
    params.set('status', status);
  }
  const query = params.toString();
  return request(`/review-queue${query ? `?${query}` : ''}`);
}

export async function submitReviewDecision(id, { decision, notes }) {
  return request(`/review-queue/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ decision, notes }),
  });
}

export async function clearAllReadings() {
  return request('/readings', {
    method: 'DELETE',
  });
}
