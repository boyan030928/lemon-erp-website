<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
const route = useRoute()
const viewer = ref<HTMLDialogElement>()
const src = ref(''), caption = ref(''), original = ref(false)
const selector = '.vp-doc img, .shot-hero img, .module .pic img'
async function enhance() {
  await nextTick()
  document.querySelectorAll<HTMLImageElement>(selector).forEach(img => {
    if (img.closest('a, button')) return
    img.tabIndex = 0
    img.setAttribute('role', 'button')
    img.setAttribute('aria-label', '放大图片 · ' + img.alt)
  })
}
async function open(event: Event) {
  const el = event.target
  if (!(el instanceof HTMLImageElement) || !el.matches(selector) || el.closest('a,button')) return
  if (event instanceof KeyboardEvent && !['Enter',' '].includes(event.key)) return
  event.preventDefault()
  src.value = el.currentSrc || el.src
  caption.value = el.alt
  original.value = false
  await nextTick()
  viewer.value?.showModal()
}
onMounted(() => {
  enhance()
  document.addEventListener('click',open)
  document.addEventListener('keydown',open)
})
watch(() => route.path, () => {viewer.value?.close(); enhance()},{flush:'post'})
onUnmounted(() => {document.removeEventListener('click',open); document.removeEventListener('keydown',open)})
</script>
<template>
  <dialog ref="viewer" class="screenshot-viewer" aria-label="查看截图" @click.self="viewer?.close()">
    <header><span>{{ caption }}</span><button @click="original = !original">{{ original ? '适应屏幕' : '查看原图' }}</button><button aria-label="关闭截图" @click="viewer?.close()">×</button></header>
    <div :class="{ original }" @click.self="viewer?.close()"><img v-if="src" :src="src" :alt="caption" @click="original = !original" /></div>
  </dialog>
</template>
