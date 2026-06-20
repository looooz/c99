<template>
  <div class="app">
    <header class="header">
      <div class="header-inner">
        <router-link to="/" class="logo">我的作品集</router-link>
        <nav class="nav-links">
          <router-link to="/">首页</router-link>
          <router-link to="/admin">管理后台</router-link>
        </nav>
      </div>
    </header>
    <main>
      <router-view />
    </main>
  </div>
</template>

<script setup>
</script>
