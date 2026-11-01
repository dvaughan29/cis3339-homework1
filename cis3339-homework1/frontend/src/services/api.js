export async function apiRequest(path, options = {}) {
  let response

  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
  } catch {
    throw new Error(
      'Unable to reach the server. Check that the backend is running.',
    )
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      data?.error || `Request failed with status ${response.status}.`,
    )
  }

  if (data === null) {
    throw new Error('The server returned an invalid response.')
  }

  return data
}