<template>
  <div class="auth-container">
    <div class="auth-card">
      <h2 class="auth-title">登录</h2>
      <p class="auth-subtitle">登录你的账号以管理作品集</p>
      
      <div v-if="error" class="auth-error">{{ error }}</div>
      
      <div class="form-group">
        <label class="form-label">用户名</label>
        <input class="form-input" v-model="form.username" placeholder="请输入用户名" />
      </div>
      
      <div class="form-group">
        <label class="form-label">密码</label>
        <input class="form-input" type="password" v-model="form.password" placeholder="请输入密码" @keyup.enter="submit" />
      </div>
      
      <button class="btn btn-primary" style="width:100%" @click="submit" :disabled="loading">
        {{ loading ? '登录中...' : '登录' }}
      </button>
      
      <p class="auth-footer">
        还没有账号？<router-link to="/register">立即注册</router-link>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { authApi } from '../api'
import { setCurrentUser } from '../auth'

const router = useRouter()
const form = reactive({ username: '', password: '' })
const error = ref('')
const loading = ref(false)

async function submit() {
  if (!form.username.trim() || !form.password) {
    error.value = '请输入用户名和密码'
    return
  }
  
  error.value = ''
  loading.value = true
  try {
    const { token, user } = await authApi.login(form)
    localStorage.setItem('portfolio-token', token)
    setCurrentUser(user)
    if (user.theme) {
      localStorage.setItem('portfolio-theme', user.theme)
      document.documentElement.setAttribute('data-theme', user.theme)
    }
    router.push('/admin')
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>
