<template>
  <div class="tag-input-wrap" @click="$refs.input.focus()">
    <span v-for="(tag, idx) in modelValue" :key="idx" class="tag-item">
      {{ tag }}
      <span class="tag-remove" @click.stop="remove(idx)">×</span>
    </span>
    <input
      ref="input"
      class="tag-input"
      :placeholder="modelValue.length ? '' : '输入标签后回车添加'"
      v-model="inputVal"
      @keydown.enter.prevent="add"
      @keydown.backspace="onBackspace"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({ modelValue: { type: Array, default: () => [] } })
const emit = defineEmits(['update:modelValue'])

const inputVal = ref('')

function add() {
  const v = inputVal.value.trim()
  if (v && !props.modelValue.includes(v)) {
    emit('update:modelValue', [...props.modelValue, v])
  }
  inputVal.value = ''
}

function remove(idx) {
  const arr = [...props.modelValue]
  arr.splice(idx, 1)
  emit('update:modelValue', arr)
}

function onBackspace(e) {
  if (!inputVal.value && props.modelValue.length) {
    remove(props.modelValue.length - 1)
  }
}
</script>
