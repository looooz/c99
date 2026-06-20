<template>
  <Teleport to="body">
    <div v-if="visible" class="modal-mask" @click.self="$emit('close')">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">{{ isEdit ? '编辑作品' : (isLocalMode ? '添加本地作品' : '添加作品') }}</h3>
          <button class="modal-close" @click="$emit('close')">&times;</button>
        </div>
        <div class="modal-body">
          <template v-if="isLocalMode">
            <div class="form-group">
              <label class="form-label">选择本地项目文件夹</label>
              <div class="upload-zone" :class="{ uploading: parsing }" @click="triggerUpload('project')">
                <div v-if="parsing">⏳ 正在解析项目...</div>
                <div v-else>📁 点击选择项目文件夹</div>
                <p v-if="!parsing">选择包含 package.json 的项目文件夹，将自动解析项目信息</p>
              </div>
              <input ref="projectInput" type="file" webkitdirectory directory multiple style="display:none" @change="onProjectUpload" />
            </div>
            
            <div v-if="parseProgress" style="background:var(--accent-light);color:var(--accent-primary);padding:10px 14px;border-radius:6px;font-size:13px;margin-bottom:16px">
              {{ parseProgress }}
            </div>
            
            <div v-if="parsedInfo" style="background:var(--bg-tertiary);border-radius:8px;padding:16px;margin-bottom:16px;font-size:13px">
              <div style="font-weight:600;margin-bottom:8px;color:var(--text-primary)">📋 解析结果</div>
              <div v-if="parsedInfo.name" style="color:var(--text-secondary);margin-bottom:4px">项目名: {{ parsedInfo.name }}</div>
              <div v-if="parsedInfo.version" style="color:var(--text-secondary);margin-bottom:4px">版本: {{ parsedInfo.version }}</div>
              <div v-if="parsedInfo.author" style="color:var(--text-secondary);margin-bottom:4px">作者: {{ parsedInfo.author }}</div>
              <div v-if="parsedInfo.tags?.length" style="color:var(--text-secondary)">识别标签: {{ parsedInfo.tags.join(', ') }}</div>
            </div>
          </template>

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
import { uploadFile, uploadFiles, uploadLocalProject, categoriesApi } from '../api'

const props = defineProps({
  visible: Boolean,
  work: Object,
  mode: { type: String, default: 'normal' }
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
const isLocalMode = computed(() => props.mode === 'local' && !props.work?.id)
const parsing = ref(false)
const parseProgress = ref('')
const parsedInfo = ref(null)

const coverInput = ref(null)
const imagesInput = ref(null)
const projectInput = ref(null)
let dragIdx = -1

watch(() => props.visible, (v) => {
  if (v) {
    parsing.value = false
    parseProgress.value = ''
    parsedInfo.value = null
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
  if (type === 'project') {
    projectInput.value?.click()
  } else if (type === 'cover') {
    coverInput.value?.click()
  } else {
    imagesInput.value?.click()
  }
}

async function onProjectUpload(e) {
  const allFiles = Array.from(e.target.files || [])
  if (!allFiles.length) {
    e.target.value = ''
    return
  }

  const IGNORE_DIRS = /(^|[\\/])node_modules([\\/]|$)|(^|[\\/])\.git([\\/]|$)|(^|[\\/])dist([\\/]|$)|(^|[\\/])build([\\/]|$)|(^|[\\/])\.next([\\/]|$)|(^|[\\/])\.cache([\\/]|$)|(^|[\\/])coverage([\\/]|$)|__pycache__/i

  const filtered = allFiles.filter(f => {
    const relPath = f.webkitRelativePath || f.name
    return !IGNORE_DIRS.test(relPath)
  })

  if (!filtered.length) {
    alert('所选文件夹中没有可解析的有效文件（可能全是 node_modules 等忽略目录）')
    e.target.value = ''
    return
  }

  const hasKeyFile = filtered.some(f => /package\.json$/i.test(f.name) || /readme/i.test(f.name))
  if (!hasKeyFile) {
    alert('未找到 package.json 或 README 文件，请选择有效的项目根目录文件夹')
    e.target.value = ''
    return
  }

  parsing.value = true
  parseProgress.value = `正在上传并解析项目文件（共 ${filtered.length} 个文件）...`

  try {
    const parsed = await uploadLocalProject(filtered)
    parsedInfo.value = parsed

    form.title = parsed.name || form.title
    form.description = parsed.description || form.description
    form.github_url = parsed.github_url || form.github_url
    form.cover = parsed.cover || form.cover
    form.images = (parsed.images || []).map(i => i.url || i)
    form.tags = parsed.tags || []
    form.category = '开发项目'

    parseProgress.value = '解析完成！请检查并完善信息后保存。'
  } catch (err) {
    parseProgress.value = ''
    alert('解析失败: ' + err.message)
  } finally {
    parsing.value = false
    e.target.value = ''
  }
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
