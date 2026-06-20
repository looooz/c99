<template>
  <div class="app" :data-theme="theme">
    <header class="header">
      <div class="header-inner">
        <router-link to="/" class="logo">我的作品集</router-link>
        <nav class="nav-links">
          <router-link to="/">首页</router-link>
          <template v-if="isLoggedIn">
            <router-link to="/admin">管理后台</router-link>
            <span style="color:var(--text-secondary);font-size:13px">{{ authState.user.username }}</span>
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
import { ref, onMounted, watch, provide, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { authApi } from './api'
import { authState, fetchCurrentUser, clearCurrentUser } from './auth'

const router = useRouter()
const route = useRoute()
const theme = ref('light')

const isLoggedIn = computed(() => !!authState.user)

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
  if (authState.user) {
    try {
      await authApi.setTheme(theme.value)
    } catch (e) {}
  }
}

async function checkAuth() {
  const user = await fetchCurrentUser()
  if (user?.theme && user.theme !== theme.value) {
    theme.value = user.theme
    localStorage.setItem('portfolio-theme', user.theme)
    applyTheme(user.theme)
  }
}

function logout() {
  clearCurrentUser()
  router.push('/')
}

provide('theme', theme)
provide('toggleTheme', toggleTheme)
provide('authState', authState)
provide('isLoggedIn', isLoggedIn)

watch(() => route.fullPath, () => {
  if (localStorage.getItem('portfolio-token') && !authState.user) {
    checkAuth()
  }
}, { immediate: false })

onMounted(() => {
  initTheme()
  checkAuth()
})
</script>
