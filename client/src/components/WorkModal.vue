<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-mask" @click.self="$emit('close')">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEdit ? '编辑作品' : '添加作品' }}</h3>
          <button class="modal-close" @click="$emit('close')">&times;</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">作品名称 *</label>
            <input class="form-input" v-model="form.title" placeholder="请输入作品名称" />
          </div>

          <div class="form-group">
            <label class="form-label">作品封面图</label>
            <div class="upload-zone" @click="triggerUpload('cover')">
              <div>点击上传封面图</div>
              <p>支持 JPG / PNG / GIF</p>
            </div>
            <input ref="coverInput" type="file" accept="image/*" style="display:none" @change="onCoverUpload" />
            <div v-if="form.cover" class="preview-list">
              <div class="preview-item">
                <img :src="form.cover" />
                <span class="preview-remove" @click="form.cover = ''">&times;</span>
              </div>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">作品图片（多张轮播）</label>
            <div class="upload-zone" @click="triggerUpload('images')">
              <div>点击上传多张图片</div>
              <p>可多选，支持拖拽排序</p>
            </div>
            <input ref="imagesInput" type="file" accept="image/*" multiple style="display:none" @change="onImagesUpload" />
            <div class="preview-list" v-if="form.images.length">
              <div
                v-for="(img, idx) in form.images"
                :key="idx"
                class="preview-item"
                draggable="true"
                @dragstart="dragStart(idx)"
                @dragover.prevent
                @drop="drop(idx)"
              >
                <img :src="img" />
                <span class="preview-remove" @click="removeImage(idx)">&times;</span>
              </div>
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">作品分类</label>
              <select class="form-select" v-model="form.category">
                <option value="">请选择分类</option>
                <option v-for="c in categories" :key="c" :value="c">{{ c }}</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">创作日期</label>
              <input class="form-input" type="date" v-model="form.create_date" />
            </div>
          </div>

          <div class="form-row">
            <div class="form-group">
              <label class="form-label">GitHub 链接</label>
              <input class="form-input" v-model="form.github_url" placeholder="https://github.com/..." />
            </div>
            <div class="form-group">
              <label class="form-label">在线预览链接</label>
              <input class="form-input" v-model="form.preview_url" placeholder="https://..." />
            </div>
          </div>

          <div class="form-group">
            <label class="form-label">标签</label>
            <TagInput v-model="form.tags" />
          </div>

          <div class="form-group">
            <label class="form-label">作品简介</label>
            <textarea class="form-textarea" v-model="form.description" placeholder="请输入作品简介"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" @click="$emit('close')">取消</button>
          <button class="btn btn-primary" @click="submit">保存</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import TagInput from './TagInput.vue'
import { uploadFile, uploadFiles, categoriesApi } from '../api'

const props = defineProps({
  visible: Boolean,
  work: Object
})
const emit = defineEmits(['close', 'saved'])

const categories = ref(['UI设计', '插画', '摄影', '开发项目', '写作'])
categoriesApi.list().then(r => categories.value = r)

const emptyForm = () => ({
  title: '', cover: '', description: '', category: '',
  github_url: '', preview_url: '', create_date: '',
  images: [], tags: []
})
const form = reactive(emptyForm())
const isEdit = computed(() => !!props.work?.id)

const coverInput = ref(null)
const imagesInput = ref(null)
let dragIdx = -1

watch(() => props.visible, (v) => {
  if (v) {
    if (props.work) {
      Object.assign(form, emptyForm(), {
        ...props.work,
        images: (props.work.images || []).map(i => typeof i === 'string' ? i : i.image_url)
      })
    } else {
      Object.assign(form, emptyForm())
    }
  }
})

function triggerUpload(type) {
  type === 'cover' ? coverInput.value?.click() : imagesInput.value?.click()
}

async function onCoverUpload(e) {
  const file = e.target.files?.[0]
  if (!file) return
  try {
    const { url } = await uploadFile(file)
    form.cover = url
  } catch (e) { alert('上传失败') }
  e.target.value = ''
}

async function onImagesUpload(e) {
  const files = e.target.files
  if (!files?.length) return
  try {
    const { urls } = await uploadFiles(files)
    form.images.push(...urls)
  } catch (e) { alert('上传失败') }
  e.target.value = ''
}

function removeImage(idx) {
  form.images.splice(idx, 1)
}
function dragStart(idx) { dragIdx = idx }
function drop(idx) {
  if (dragIdx === idx || dragIdx < 0) return
  const arr = form.images
  const [item] = arr.splice(dragIdx, 1)
  arr.splice(idx, 0, item)
  dragIdx = -1
}

async function submit() {
  if (!form.title.trim()) { alert('请输入作品名称'); return }
  const data = { ...form }
  emit('saved', data)
}
</script>
