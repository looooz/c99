const API_BASE = ''

function getAuthHeaders() {
  const token = localStorage.getItem('portfolio-token')
  return token ? { 'Authorization': `Bearer ${token}` } : {}
}

async function request(url, options = {}) {
  const res = await fetch(API_BASE + url, {
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers
    },
    ...options
  })
  if (res.status === 401) {
    localStorage.removeItem('portfolio-token')
  }
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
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

export const authApi = {
  register: (data) => request('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data) => request('/api/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => request('/api/auth/me'),
  setTheme: (theme) => request('/api/auth/theme', { method: 'PUT', body: JSON.stringify({ theme }) })
}

export async function uploadFile(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(API_BASE + '/api/upload', { 
    method: 'POST', 
    body: form,
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}

export async function uploadFiles(files) {
  const form = new FormData()
  Array.from(files).forEach(f => form.append('files', f))
  const res = await fetch(API_BASE + '/api/upload/multiple', { 
    method: 'POST', 
    body: form,
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}

export async function uploadLocalProject(files) {
  const form = new FormData()
  const MAX_FILES = 500
  const MAX_SIZE = 50 * 1024 * 1024
  let totalSize = 0
  
  const IGNORE_DIRS = /(^|[\\/])node_modules([\\/]|$)|(^|[\\/])\.git([\\/]|$)|(^|[\\/])dist([\\/]|$)|(^|[\\/])build([\\/]|$)|(^|[\\/])\.next([\\/]|$)|(^|[\\/])\.cache([\\/]|$)|(^|[\\/])coverage([\\/]|$)|__pycache__|\.pyc$|\.pyo$/i
  const IGNORE_FILES = /\.(log|tmp|bak|swp|swo)$/i
  
  let addedCount = 0
  Array.from(files).forEach(f => {
    if (addedCount >= MAX_FILES) return
    const relPath = f.webkitRelativePath || f.name
    if (IGNORE_DIRS.test(relPath)) return
    if (IGNORE_FILES.test(relPath)) return
    if (f.size > 5 * 1024 * 1024) return
    totalSize += f.size
    if (totalSize > MAX_SIZE) return
    form.append('files', f, relPath)
    addedCount++
  })
  
  if (addedCount === 0) {
    throw new Error('没有可上传的有效文件')
  }

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 60000)
  
  try {
    const res = await fetch(API_BASE + '/api/works/parse-local', {
      method: 'POST',
      body: form,
      headers: getAuthHeaders(),
      signal: controller.signal
    })
    clearTimeout(timeoutId)
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || `请求失败 (HTTP ${res.status})`)
    }
    return res.json()
  } catch (e) {
    clearTimeout(timeoutId)
    if (e.name === 'AbortError') {
      throw new Error('请求超时，请重试')
    }
    throw e
  }
}
