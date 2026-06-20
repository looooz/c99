<template>
  <div class="container">
    <div class="detail-view" v-if="work">
      <router-link to="/" class="back-link">&larr; 返回作品列表</router-link>
      
      <Carousel :images="workImages" :auto-play="true" />

      <h1 class="detail-title">{{ work.title }}</h1>
      <div class="detail-meta">
        <span v-if="work.category">分类：{{ work.category }}</span>
        <span v-if="work.create_date">创作日期：{{ work.create_date }}</span>
        <span v-if="work.tags?.length">
          标签：
          <span v-for="(t, i) in work.tags" :key="t">{{ t }}{{ i < work.tags.length - 1 ? '、' : '' }}</span>
        </span>
      </div>

      <div class="detail-links" v-if="work.github_url || work.preview_url">
        <a v-if="work.github_url" class="detail-link" :href="work.github_url" target="_blank">GitHub</a>
        <a v-if="work.preview_url" class="detail-link" :href="work.preview_url" target="_blank">在线预览</a>
      </div>

      <div class="detail-desc" v-if="work.description">
        {{ work.description }}
      </div>
      <div class="detail-desc" v-else style="color:var(--text-muted)">
        暂无作品介绍
      </div>
    </div>
    <div class="empty" v-else>加载中...</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { worksApi } from '../api'
import Carousel from '../components/Carousel.vue'

const route = useRoute()
const work = ref(null)

const workImages = computed(() => {
  if (!work.value?.images?.length) {
    return work.value?.cover ? [work.value.cover] : []
  }
  return work.value.images
})

onMounted(async () => {
  try {
    work.value = await worksApi.get(route.params.id)
  } catch (e) {
    alert('作品不存在')
  }
})
</script>
