// The only file that calls fetch. Every API function goes through request().
// URLs are relative (/api/...): Vite (development) or nginx (production) forwards them.

export default async function request(path, { method = 'GET', body, signal } = {}) {
  const options = { method, signal };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`/api${path}`, options);
  if (response.status === 204) return null; // a successful delete has no body

  // If the API is down, the proxy may answer with something that is not JSON
  const data = await response.json().catch(() => null);

  // fetch does not fail on a 4xx or 5xx status, so it is checked here
  if (!response.ok) {
    const error = new Error(
      data?.error?.message ?? `The server is not available (status ${response.status})`,
    );
    error.status = response.status;
    error.details = data?.error?.details ?? []; // which fields were wrong, and why
    throw error;
  }

  return data;
}
