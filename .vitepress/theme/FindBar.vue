<script setup>
import { onBeforeUnmount, ref, shallowRef } from 'vue'
import Icon from './Icon.vue'
import { findRanges, keywordPattern, keywordsOf } from './search.js'

const term = ref('')
const hits = shallowRef([])
const index = ref(0)

function clear() {
  document.removeEventListener('keydown', keyboard)
  CSS.highlights?.delete('note-matches')
  CSS.highlights?.delete('note-current')
  if (!CSS.highlights) {
    const selection = window.getSelection()
    if (selection?.rangeCount && hits.value.includes(selection.getRangeAt(0))) selection.removeAllRanges()
  }
  term.value = ''
  hits.value = []
  index.value = 0
}

function move(delta) {
  const count = hits.value.length
  if (!count) return
  index.value = (index.value + count + delta) % count
  const range = hits.value[index.value]
  if (CSS.highlights) {
    const highlight = new Highlight(range)
    highlight.priority = 1
    CSS.highlights.set('note-current', highlight)
  } else {
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
  }
  const rect = range.getClientRects()[0]
  if (!rect) return
  // 表格和字符电路图在手机上可以横向滚动，命中词也要进入可视范围。
  const container = range.startContainer.parentElement.closest('pre, .table-wrap')
  if (container) {
    const box = container.getBoundingClientRect()
    if (rect.left < box.left || rect.right > box.right) {
      container.scrollLeft += rect.left + rect.width / 2 - box.left - box.width / 2
    }
  }
  window.scrollBy({ top: rect.top + rect.height / 2 - innerHeight / 2, behavior: 'instant' })
}

function keyboard(event) {
  if (event.isComposing || document.querySelector('dialog[open], .site.open')) return
  if (event.key === 'Escape') clear()
  if (event.key === 'F3') {
    event.preventDefault()
    move(event.shiftKey ? -1 : 1)
  }
}

function show(article, query) {
  clear()
  const pattern = keywordPattern(keywordsOf(query))
  if (!article || !pattern) return
  term.value = query
  const title = article.closest('main').querySelector('h1')
  hits.value = [...findRanges(title, pattern), ...findRanges(article, pattern)]
  // 使用浏览器的文本范围上色，保留 Markdown 原有的链接、排版和可复制内容。
  if (CSS.highlights) CSS.highlights.set('note-matches', new Highlight(...hits.value))
  document.addEventListener('keydown', keyboard)
  move(0)
}

onBeforeUnmount(clear)
defineExpose({ show })
</script>

<template>
  <div v-if="term" class="find-bar" role="group" aria-label="文内查找">
    <Icon name="search" />
    <span class="find-term" :title="term">{{ term }}</span>
    <span aria-live="polite" class="find-count">{{ hits.length ? `${index + 1} / ${hits.length}` : '正文无匹配' }}</span>
    <button class="find-step" :disabled="!hits.length" title="上一处 (Shift + F3)" @click="move(-1)"><Icon name="up" />上一处</button>
    <button class="find-step" :disabled="!hits.length" title="下一处 (F3)" @click="move(1)"><Icon name="up" class="down" />下一处</button>
    <button class="action" title="关闭查找 (Esc)" aria-label="关闭查找" @click="clear"><Icon name="close" /></button>
  </div>
</template>

<style>
.result mark, ::highlight(note-matches) { background-color: #fff2a0; color: #29240e }
::highlight(note-current) { background-color: #ffcc18; color: #201900; text-decoration: underline }
.find-bar {
  position: fixed; left: 50%; bottom: max(22px, env(safe-area-inset-bottom)); transform: translateX(-50%);
  display: flex; align-items: center; gap: 8px; z-index: 10; max-width: calc(100vw - 24px);
  background: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 12px;
  box-shadow: 0 5px 24px var(--shade); padding: 7px 9px 7px 15px; white-space: nowrap;
}
.find-bar > .icon { color: var(--dim); width: 16px }
.find-term { overflow: hidden; text-overflow: ellipsis; max-width: 15em; font-weight: 600 }
.find-count { color: var(--dim); border-right: 1px solid var(--line); padding: 0 12px 0 4px; font-variant-numeric: tabular-nums }
.find-step { display: flex; align-items: center; gap: 3px; padding: 7px; border-radius: 7px }
.find-step .icon { width: 15px; height: 15px }
.find-step .down { transform: rotate(180deg) }
.find-step:hover:not(:disabled) { background: var(--soft) }
.find-step:disabled { opacity: .45; cursor: default }
@media(max-width: 600px) {
  .find-bar { gap: 5px; font-size: 14px; padding: 6px 5px 6px 10px; width: max-content }
  .find-bar > .icon, .find-step .icon { display: none }
  .find-count { padding: 0 6px 0 0 }
  .find-step { padding: 8px 4px }
  .site:has(.find-bar) #top { display: none }
}
</style>
