<template>
  <div class="profile-editor">
    <div class="form-group" style="text-align:center">
      <div class="avatar-preview" @click="triggerUpload">
        <img v-if="form.avatar" :src="form.avatar" />
        <span v-else>{{ form.name?.[0] || '?' }}</span>
      </div>
      <input ref="avatarInput" type="file" accept="image/*" style="display:none" @change="onAvatarUpload" />
    </div>

    <div class="form-group">
      <label class="form-label">姓名</label>
      <input class="form-input" v-model="form.name" />
    </div>

    <div class="form-group">
      <label class="form-label">个人简介</label>
      <textarea class="form-textarea" v-model="form.bio"></textarea>
    </div>

    <div class="form-group">
      <label class="form-label">技能标签</label>
      <TagInput v-model="skillList" />
    </div>

    <div class="form-group">
      <label class="form-label">社交链接</label>
      <div v-for="(item, idx) in form.social_links" :key="idx" class="form-row" style="margin-bottom:8px">
        <input class="form-input" v-model="item.name" placeholder="平台名称" />
        <input class="form-input" v-model="item.url" placeholder="链接地址" />
        <button class="btn btn-danger btn-sm" @click="removeSocial(idx)" style="align-self:center">删除</button>
      </div>
      <button class="btn btn-secondary btn-sm" @click="addSocial" style="margin-top:8px">+ 添加链接</button>
    </div>

    <div style="margin-top:24px">
      <button class="btn btn-primary" @click="save">保存设置</button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import TagInput from './TagInput.vue'
import { uploadFile, profileApi } from '../api'

const props = defineProps({ profile: Object })
const emit = defineEmits(['saved'])

const avatarInput = ref(null)
const form = reactive({ name: '', avatar: '', bio: '', social_links: [], skills: [] })
const skillList = ref([])

watch(() => props.profile, (p) => {
  if (p) {
    form.name = p.name || ''
    form.avatar = p.avatar || ''
    form.bio = p.bio || ''
    form.social_links = p.social_links ? p.social_links.map(s => ({ ...s })) : []
    skillList.value = (p.skills || []).map(s => typeof s === 'string' ? s : s.name)
  }
}, { immediate: true, deep: true })

function triggerUpload() { avatarInput.value?.click() }

async function onAvatarUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const { url } = await uploadFile(file)
    form.avatar = url
  } catch (e) { alert('上传失败') }
  e.target.value = ''
}

function addSocial() {
  form.social_links.push({ name: '', url: '' })
}
function removeSocial(idx) {
  form.social_links.splice(idx, 1)
}

async function save() {
  try {
    await profileApi.update({
      name: form.name,
      avatar: form.avatar,
      bio: form.bio,
      skills: skillList.value,
      social_links: form.social_links.filter(s => s.name && s.url)
    })
    alert('保存成功')
    emit('saved')
  } catch (e) {
    alert('保存失败')
  }
}
</script>
