import { reactive } from 'vue'
import { authApi } from './api'

export const authState = reactive({
  user: null
})

export async function fetchCurrentUser() {
  const token = localStorage.getItem('portfolio-token')
  if (!token) {
    authState.user = null
    return null
  }
  try {
    const { user } = await authApi.me()
    authState.user = user
    return user
  } catch (e) {
    localStorage.removeItem('portfolio-token')
    authState.user = null
    return null
  }
}

export function setCurrentUser(user) {
  authState.user = user
}

export function clearCurrentUser() {
  localStorage.removeItem('portfolio-token')
  authState.user = null
}
