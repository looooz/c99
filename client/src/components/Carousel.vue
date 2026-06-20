<template>
  <div class="carousel" v-if="images && images.length">
    <div class="carousel-track" :style="{ transform: `translateX(-${currentIndex * 100}%)` }">
      <div class="carousel-slide" v-for="(img, idx) in images" :key="idx">
        <img :src="getImgUrl(img)" />
      </div>
    </div>
    <button v-if="images.length > 1" class="carousel-btn prev" @click="prev">&lsaquo;</button>
    <button v-if="images.length > 1" class="carousel-btn next" @click="next">&rsaquo;</button>
    <div v-if="images.length > 1" class="carousel-dots">
      <span
        v-for="(_, idx) in images"
        :key="idx"
        class="carousel-dot"
        :class="{ active: idx === currentIndex }"
        @click="currentIndex = idx"
      ></span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  images: { type: Array, default: () => [] },
  autoPlay: { type: Boolean, default: false }
})

const currentIndex = ref(0)
let timer = null

function getImgUrl(img) {
  if (!img) return ''
  if (typeof img === 'string') return img
  return img.image_url || img.url || ''
}

function prev() {
  currentIndex.value = currentIndex.value === 0 ? props.images.length - 1 : currentIndex.value - 1
}
function next() {
  currentIndex.value = (currentIndex.value + 1) % props.images.length
}

onMounted(() => {
  if (props.autoPlay && props.images.length > 1) {
    timer = setInterval(next, 4000)
  }
})
onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>
