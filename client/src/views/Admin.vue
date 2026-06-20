<template>
  <div class="admin-layout">
    <aside class="admin-sidebar">
      <div
        class="admin-menu-item"
        :class="{ active: currentTab === 'works' }"
        @click="currentTab = 'works'"
      >作品管理</div>
      <div
        class="admin-menu-item"
        :class="{ active: currentTab === 'profile' }"
        @click="currentTab = 'profile'"
      >个人资料</div>
      <div
        class="admin-menu-item"
        :class="{ active: currentTab === 'export' }"
        @click="currentTab = 'export'"
      >数据导出</div>
    </aside>

    <section class="admin-content">
      <template v-if="currentTab === 'works'">
        <div class="admin-header">
          <h2 class="admin-title">作品管理</h2>
          <div class="admin-header-actions">
            <button class="btn btn-secondary" @click="openModal('local')">+ 添加本地作品</button>
            <button class="btn btn-primary" @click="openModal()">+ 添加作品</button>
          </div>
        </div>
        <p style="color:#6b7280;font-size:13px;margin-bottom:16px">提示：拖拽表格行可调整排序</p>
        <table class="data-table">
          <thead>
            <tr>
              <th style="width:80px">封面</th>
              <th>作品名称</th>
              <th style="width:100px">分类</th>
              <th style="width:120px">创作日期</th>
              <th style="width:140px">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(w, idx) in works"
              :key="w.id"
              draggable="true"
              :class="{ dragging: dragIdx === idx, 'drag-over': dragOver === idx }"
              @dragstart="onDragStart(idx)"
              @dragover.prevent="dragOver = idx"
              @dragleave="dragOver = -1"
              @drop="onDrop(idx)"
              @dragend="onDragEnd"
            >
              <td>
                <img v-if="getCover(w)" :src="getCover(w)" />
              </td>
              <td>{{ w.title }}</td>
              <td>{{ w.category || '-' }}</td>
              <td>{{ w.create_date || '-' }}</td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-secondary btn-sm" @click="openModal(w)">编辑</button>
                  <button class="btn btn-danger btn-sm" @click="removeWork(w)">删除</button>
                </div>
              </td>
            </tr>
            <tr v-if="!works.length">
              <td colspan="5" class="empty">暂无作品</td>
            </tr>
          </tbody>
        </table>
      </template>

      <template v-else-if="currentTab === 'profile'">
        <div class="admin-header">
          <h2 class="admin-title">个人资料</h2>
        </div>
        <div style="background:#fff;border-radius:12px;padding:24px;box-shadow:0 1px 3px rgba(0,0,0,0.05)">
          <ProfileEditor :profile="profile" @saved="loadProfile" />
        </div>
      </template>

      <template v-else-if="currentTab === 'export'">
        <div class="admin-header">
          <h2 class="admin-title">数据导出</h2>
        </div>
        <div style="background:#fff;border-radius:12px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,0.05);text-align:center">
          <p style="color:#6b7280;margin-bottom:24px">将所有作品及个人资料导出为 JSON 格式</p>
          <button class="btn btn-primary" @click="doExport" :disabled="exporting">
            {{ exporting ? '导出中...' : '导出数据' }}
          </button>
        </div>
      </template>
    </section>

    <WorkModal
      :visible="modalVisible"
      :work="editingWork"
      :mode="modalMode"
      @close="modalVisible = false"
      @saved="onSaved"
    />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { worksApi, profileApi, exportApi } from '../api'
import WorkModal from '../components/WorkModal.vue'
import ProfileEditor from '../components/ProfileEditor.vue'

const currentTab = ref('works')
const works = ref([])
const profile = ref(null)
const modalVisible = ref(false)
const editingWork = ref(null)
const modalMode = ref('normal')
const exporting = ref(false)

const dragIdx = ref(-1)
const dragOver = ref(-1)

function getCover(w) {
  if (w.cover) return w.cover
  if (w.images?.length) {
    const first = w.images[0]
    return typeof first === 'string' ? first : first.image_url
  }
  return ''
}

function openModal(w = null) {
  if (typeof w === 'string' && w === 'local') {
    modalMode.value = 'local'
    editingWork.value = null
  } else {
    modalMode.value = 'normal'
    editingWork.value = w
  }
  modalVisible.value = true
}

async function onSaved(data) {
  try {
    if (editingWork.value?.id) {
      await worksApi.update(editingWork.value.id, data)
    } else {
      await worksApi.create(data)
    }
    modalVisible.value = false
    await loadWorks()
  } catch (e) {
    alert('保存失败')
  }
}

async function removeWork(w) {
  if (!confirm(`确认删除作品"${w.title}"吗？`)) return
  try {
    await worksApi.remove(w.id)
    await loadWorks()
  } catch (e) {
    alert('删除失败')
  }
}

async function loadWorks() {
  works.value = await worksApi.list()
}
async function loadProfile() {
  profile.value = await profileApi.get()
}

function onDragStart(idx) { dragIdx.value = idx }
function onDrop(idx) {
  if (dragIdx.value < 0 || dragIdx.value === idx) return
  const arr = [...works.value]
  const [item] = arr.splice(dragIdx.value, 1)
  arr.splice(idx, 0, item)
  works.value = arr
  const orders = arr.map((w, i) => ({ id: w.id, order: i }))
  worksApi.sort(orders).catch(() => {})
}
function onDragEnd() {
  dragIdx.value = -1
  dragOver.value = -1
}

async function doExport() {
  exporting.value = true
  try {
    const data = await exportApi.export()
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `portfolio-export-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  } catch (e) {
    alert('导出失败')
  }
  exporting.value = false
}

onMounted(() => {
  loadWorks()
  loadProfile()
})
</script>
