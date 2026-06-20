const API_BASE = ''

async function request(url, options = {}) {
  const res = await fetch(API_BASE + url, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export const worksApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`/api/works${qs ? '?' + qs : ''}`)
  },
  get: id => request(`/api/works/${id}`),
  create: data => request('/api/works', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/api/works/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: id => request(`/api/works/${id}`, { method: 'DELETE' }),
  sort: orders => request('/api/works/sort', { method: 'POST', body: JSON.stringify({ orders }) })
}

export const profileApi = {
  get: () => request('/api/profile'),
  update: data => request('/api/profile', { method: 'PUT', body: JSON.stringify(data) })
}

export const tagsApi = {
  list: () => request('/api/tags')
}

export const categoriesApi = {
  list: () => request('/api/categories')
}

export const exportApi = {
  export: () => request('/api/export')
}

export async function uploadFile(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(API_BASE + '/api/upload', { method: 'POST', body: form })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}

export async function uploadFiles(files) {
  const form = new FormData()
  Array.from(files).forEach(f => form.append('files', f))
  const res = await fetch(API_BASE + '/api/upload/multiple', { method: 'POST', body: form })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}
