export async function GET(request) {
  const token = request.headers.get('x-calendly-token')
  if (!token) {
    return Response.json({ error: 'Missing token' }, { status: 401 })
  }

  const { searchParams } = new URL(request.url)
  const path = searchParams.get('path')
  if (!path) {
    return Response.json({ error: 'Missing path' }, { status: 400 })
  }

  const query = searchParams.get('query') || ''
  const url = `https://api.calendly.com${path}${query ? '?' + query : ''}`

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  })

  const data = await res.json()
  return Response.json(data, { status: res.status })
}
