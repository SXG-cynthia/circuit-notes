<script setup>
import { computed, ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useData, withBase, onContentUpdated } from 'vitepress'
import { data as notes } from './notes.data.js'
import Header from './Header.vue'
import Sidebar from './Sidebar.vue'
import ReaderPanel from './ReaderPanel.vue'
import FindBar from './FindBar.vue'
import Symbols from './Symbols.vue'
import Icon from './Icon.vue'

const { page } = useData()
const current = computed(() => notes.find(n => n.file === page.value.relativePath || (page.value.relativePath === 'index.md' && n.url === '/')))
const position = computed(() => notes.indexOf(current.value))
const outgoing = computed(() => notes.filter(n => current.value?.links.includes(n.url)))
const incoming = computed(() => notes.filter(n => n.links.includes(current.value?.url)))
const mode = ref('night')
const drawer = ref(false)
const panel = ref(null)
const saved = ref([])
const recent = ref([])
const bookmarked = computed(() => saved.value.includes(current.value?.file))
const message = ref('')
let timer

function remember(key, value) {
  try { localStorage.setItem('circuit-notes:' + key, value) } catch {}
}
function restore(key) {
  try {
    const names = JSON.parse(localStorage.getItem('circuit-notes:' + key) || '[]')
    return names.filter(file => notes.some(n => n.file === file))
  } catch { return [] }
}
function changeMode(next) {
  mode.value = next
  document.documentElement.dataset.theme = next
  remember('mode', next)
}
function notify(text) {
  message.value = text
  clearTimeout(timer)
  timer = setTimeout(() => { message.value = '' }, 1800)
}
function bookmark() {
  const file = current.value.file
  saved.value = bookmarked.value ? saved.value.filter(id => id !== file) : [file, ...saved.value]
  remember('saved', JSON.stringify(saved.value))
  notify(bookmarked.value ? '已加入我的收藏' : '已取消收藏')
}
async function copyLink() {
  const url = new URL(withBase(current.value.url), location.origin).href
  try { await navigator.clipboard.writeText(url); notify('已复制笔记链接') }
  catch { panel.value.show('copy', url) }
}
function open(kind, option) {
  drawer.value = false
  if (kind === 'notes') window.scrollTo(0,0)
  else panel.value.show(kind, option)
}
function zoom(event) {
  const image = event.target.closest('img')
  if (!image || image.closest('a')) return
  open('zoom', { src: image.currentSrc, alt: image.alt })
}
function keyboard(e) {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    open('search')
  }
  if (e.key === 'Escape') drawer.value = false
}

const article = ref(null)
const finder = ref(null)
async function locate(file, term) {
  await nextTick()
  if (current.value?.file === file) finder.value?.show(article.value, term)
}
const headings = ref([])
const active = ref('')
const scrolled = ref(false)
function scrollState() {
  scrolled.value = window.scrollY > 380
  let target = headings.value[0]
  for (const h of headings.value) {
    if (h.el.getBoundingClientRect().top > 120) break
    target = h
  }
  if (window.scrollY && window.scrollY + innerHeight >= document.documentElement.scrollHeight - 2) target = headings.value.at(-1)
  active.value = target?.id
}
async function updateOutline() {
  await nextTick()
  const elements = article.value?.querySelectorAll('h2[id],h3[id],h4[id]') || []
  const mainLevel = Math.min(...Array.from(elements, el => Number(el.tagName[1])))
  headings.value = Array.from(elements, el => ({
    el, id: el.id, title: el.textContent.replace(/\u200b/g, '').trim(), child: Number(el.tagName[1]) > mainLevel
  }))
  scrollState()
}
function record() {
  drawer.value = false
  if (!current.value) return
  const file = current.value.file
  recent.value = [file, ...recent.value.filter(id => id !== file)].slice(0, 30)
  remember('recent', JSON.stringify(recent.value))
}
function resize() {
  if (innerWidth > 930) drawer.value = false
  scrollState()
}
watch(current, record)
onContentUpdated(updateOutline)
onMounted(() => {
  mode.value = document.documentElement.dataset.theme || 'night'
  saved.value = restore('saved')
  recent.value = restore('recent')
  record()
  updateOutline()
  window.addEventListener('scroll', scrollState, { passive: true })
  window.addEventListener('resize', resize)
  document.addEventListener('keydown', keyboard)
})
onUnmounted(() => {
  window.removeEventListener('scroll', scrollState)
  window.removeEventListener('resize', resize)
  document.removeEventListener('keydown', keyboard)
  clearTimeout(timer)
})
</script>

<template>
  <div class="site" :class="{ open: drawer }">
    <Symbols />
    <Header :mode="mode" :drawer="drawer" @open="open" @toggle="drawer = !drawer" @theme="changeMode" />
    <div id="shade" @click="drawer = false"></div>
    <Sidebar :current="current" :saved-count="saved.length" @open="open" @close="drawer = false" />
    <div class="layout" v-if="current">
      <main>
        <div class="title-row">
          <h1>{{ current.title }}</h1>
          <div class="actions">
            <button class="action" :class="{ saved: bookmarked }" :title="bookmarked ? '取消收藏' : '收藏这篇笔记'" :aria-pressed="bookmarked" @click="bookmark"><Icon name="save" /></button>
            <button class="action" title="复制笔记链接" @click="copyLink"><Icon name="link" /></button>
          </div>
        </div>
        <div class="meta">
          <time :datetime="current.date"><Icon name="date" />{{ current.date }}</time>
          <span><Icon name="folder" />{{ current.group }}</span>
          <button v-for="tag in current.tags" :key="tag" class="tag" @click="open('tags',tag)"><span>#</span>{{ tag }}</button>
        </div>
        <article ref="article" @click="zoom"><Content class="vp-doc" /></article>
        <div class="small-links">
          <div v-for="n in [...outgoing, ...incoming]" :key="n.file"><a :href="withBase(n.url)">{{ outgoing.includes(n) ? '关联笔记' : '引用本文' }} · {{ n.title }}</a></div>
        </div>
        <nav class="next" aria-label="相邻笔记">
          <a v-if="position > 0" :href="withBase(notes[position-1].url)"><small>← 上一篇</small>{{ notes[position-1].title }}</a>
          <a v-if="position + 1 < notes.length" :href="withBase(notes[position+1].url)"><small>下一篇 →</small>{{ notes[position+1].title }}</a>
        </nav>
      </main>
      <aside class="toc" aria-label="本页导航">
        <template v-if="headings.length">
          <h3><Icon name="list" />本页目录</h3>
          <nav class="toc-nav">
            <a v-for="h in headings" :key="h.id" :href="'#' + encodeURIComponent(h.id)" :title="h.title" :class="{ selected: h.id === active, child: h.child }">{{ h.title }}</a>
          </nav>
        </template>
        <template v-for="[label, items] in [['关联笔记',outgoing],['引用本文',incoming]]" :key="label">
          <div class="related" v-if="items.length">
            <h3><Icon name="link" />{{ label }}</h3>
            <a v-for="n in items" :key="n.file" :href="withBase(n.url)"><Icon name="arrow" /><span>{{ n.title }}</span></a>
          </div>
        </template>
      </aside>
    </div>
    <main class="layout" v-else><div><h1>找不到这篇笔记</h1><a :href="withBase('/')">返回笔记首页 →</a></div></main>
    <button class="action" id="top" title="返回顶部" :hidden="!scrolled" @click="open('notes')"><Icon name="up" /></button>
    <div id="toast" role="status" :hidden="!message">{{ message }}</div>
    <FindBar v-if="current" :key="current.file" ref="finder" />
    <ReaderPanel ref="panel" :recent="recent" :saved="saved" @find="locate" />
  </div>
</template>
