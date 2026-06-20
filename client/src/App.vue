<template>
  <div class="app" :data-theme="theme">
    <header class="header">
      <div class="header-inner">
        <router-link to="/" class="logo">我的作品集</router-link>
        <nav class="nav-links">
          <router-link to="/">首页</router-link>
          <template v-if="currentUser">
            <router-link to="/admin">管理后台</router-link>
            <span style="color:var(--text-secondary);font-size:13px">{{ currentUser.username }}</span>
            <button class="btn btn-secondary btn-sm" @click="logout">退出</button>
          </template>
          <template v-else>
            <router-link to="/login">登录</router-link>
          </template>
          <button class="theme-toggle" @click="toggleTheme">
            <span v-if="theme === 'dark'">☀️</span>
            <span v-else>🌙</span>
            <span>{{ theme === 'dark' ? '亮色' : '暗色' }}</span>
          </button>
        </nav>
      </div>
    </header>
    <main>
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { ref, onMounted, provide } from 'vue'
import { authApi } from './api'

const theme = ref('light')
const currentUser = ref(null)

function initTheme() {
  const saved = localStorage.getItem('portfolio-theme')
  if (saved) {
    theme.value = saved
  } else if (window.matchMedia('(prefers-color-scheme: dark)').matches) {
    theme.value = 'dark'
  }
  applyTheme(theme.value)
}

function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t)
}

async function toggleTheme() {
  theme.value = theme.value === 'light' ? 'dark' : 'light'
  localStorage.setItem('portfolio-theme', theme.value)
  applyTheme(theme.value)
  if (currentUser.value) {
    try {
      await authApi.setTheme(theme.value)
    } catch (e) {}
  }
}

async function checkAuth() {
  const token = localStorage.getItem('portfolio-token')
  if (token) {
    try {
      const { user } = await authApi.me()
      currentUser.value = user
      if (user.theme && user.theme !== theme.value) {
        theme.value = user.theme
        localStorage.setItem('portfolio-theme', user.theme)
        applyTheme(user.theme)
      }
    } catch (e) {
      localStorage.removeItem('portfolio-token')
    }
  }
}

function logout() {
  localStorage.removeItem('portfolio-token')
  currentUser.value = null
  window.location.href = '/#/'
}

provide('currentUser', currentUser)
provide('theme', theme)
provide('toggleTheme', toggleTheme)

onMounted(() => {
  initTheme()
  checkAuth()
})
</script>
