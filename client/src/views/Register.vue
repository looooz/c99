<template>
  <div class="auth-container">
    <div class="auth-card">
      <h2 class="auth-title">注册账号</h2>
      <p class="auth-subtitle">创建账号开始管理你的作品集</p>
      
      <div v-if="error" class="auth-error">{{ error }}</div>
      
      <div class="form-group">
        <label class="form-label">用户名</label>
        <input class="form-input" v-model="form.username" placeholder="请输入用户名" />
      </div>
      
      <div class="form-group">
        <label class="form-label">邮箱（选填）</label>
        <input class="form-input" v-model="form.email" placeholder="请输入邮箱" />
      </div>
      
      <div class="form-group">
        <label class="form-label">密码</label>
        <input class="form-input" type="password" v-model="form.password" placeholder="请输入密码（至少6位）" />
      </div>
      
      <div class="form-group">
        <label class="form-label">确认密码</label>
        <input class="form-input" type="password" v-model="form.confirmPassword" placeholder="请再次输入密码" @keyup.enter="submit" />
      </div>
      
      <button class="btn btn-primary" style="width:100%" @click="submit" :disabled="loading">
        {{ loading ? '注册中...' : '注册' }}
      </button>
      
      <p class="auth-footer">
        已有账号？<router-link to="/login">立即登录</router-link>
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
const form = reactive({ username: '', email: '', password: '', confirmPassword: '' })
const error = ref('')
const loading = ref(false)

async function submit() {
  if (!form.username.trim()) {
    error.value = '请输入用户名'
    return
  }
  if (!form.password || form.password.length < 6) {
    error.value = '密码至少6位'
    return
  }
  if (form.password !== form.confirmPassword) {
    error.value = '两次输入的密码不一致'
    return
  }
  
  error.value = ''
  loading.value = true
  try {
    const { token, user } = await authApi.register({
      username: form.username,
      password: form.password,
      email: form.email
    })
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
