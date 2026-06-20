<template>
  <div>
    <section class="profile-section">
      <div class="avatar" v-if="profile">
        <img v-if="profile.avatar" :src="profile.avatar" />
        <span v-else>{{ profile.name?.[0] || '?' }}</span>
      </div>
      <h1 class="profile-name">{{ profile?.name || '我的作品集' }}</h1>
      <p class="profile-bio">{{ profile?.bio || '' }}</p>
      <div class="skills" v-if="profile?.skills?.length">
        <span class="skill-tag" v-for="s in profile.skills" :key="s.id || s">{{ typeof s === 'string' ? s : s.name }}</span>
      </div>
      <div class="socials" v-if="profile?.social_links?.length">
        <a class="social-link" v-for="s in profile.social_links" :key="s.id" :href="s.url" target="_blank">{{ s.name }}</a>
      </div>
    </section>

    <div class="filter-bar">
      <span class="filter-label">分类：</span>
      <div class="filter-chips">
        <span
          class="chip"
          :class="{ active: !filterCategory }"
          @click="filterCategory = ''"
        >全部</span>
        <span
          v-for="c in categories"
          :key="c"
          class="chip"
          :class="{ active: filterCategory === c }"
          @click="filterCategory = c"
        >{{ c }}</span>
      </div>
    </div>

    <div class="filter-bar" v-if="allTags.length">
      <span class="filter-label">标签：</span>
      <div class="filter-chips">
        <span
          class="chip"
          :class="{ active: !filterTag }"
          @click="filterTag = ''"
        >全部</span>
        <span
          v-for="t in allTags"
          :key="t"
          class="chip"
          :class="{ active: filterTag === t }"
          @click="filterTag = t"
        >{{ t }}</span>
      </div>
    </div>

    <div v-if="works.length" class="masonry">
      <div
        class="work-card"
        v-for="w in works"
        :key="w.id"
        @click="$router.push(`/work/${w.id}`)"
      >
        <div class="work-cover">
          <img v-if="getCover(w)" :src="getCover(w)" />
        </div>
        <div class="work-info">
          <span v-if="w.category" class="work-category">{{ w.category }}</span>
          <h3 class="work-title">{{ w.title }}</h3>
          <p class="work-desc">{{ w.description || '暂无简介' }}</p>
          <div class="work-tags" v-if="w.tags?.length">
            <span class="work-tag" v-for="t in w.tags.slice(0, 3)" :key="t">#{{ t }}</span>
          </div>
        </div>
      </div>
    </div>
    <div class="empty" v-else>
      <p>暂无作品，快去管理后台添加吧！</p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { worksApi, profileApi, tagsApi, categoriesApi } from '../api'

const works = ref([])
const profile = ref(null)
const allTags = ref([])
const categories = ref(['UI设计', '插画', '摄影', '开发项目', '写作'])
const filterCategory = ref('')
const filterTag = ref('')

function getCover(w) {
  if (w.cover) return w.cover
  if (w.images?.length) {
    const first = w.images[0]
    return typeof first === 'string' ? first : first.image_url
  }
  return ''
}

async function loadWorks() {
  const params = {}
  if (filterCategory.value) params.category = filterCategory.value
  if (filterTag.value) params.tag = filterTag.value
  works.value = await worksApi.list(params)
}

async function loadTags() {
  allTags.value = await tagsApi.list()
}

async function loadCategories() {
  categories.value = await categoriesApi.list()
}

watch([filterCategory, filterTag], loadWorks)

onMounted(async () => {
  profile.value = await profileApi.get()
  await loadCategories()
  await loadTags()
  await loadWorks()
})
</script>
