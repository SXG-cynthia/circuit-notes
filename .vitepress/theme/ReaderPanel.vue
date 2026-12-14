<script setup>
import { computed, nextTick, ref } from 'vue'
import { useData, useRouter, withBase } from 'vitepress'
import { data as notes } from './notes.data.js'
import Icon from './Icon.vue'
import { MatchedText, keywordsOf, keywordPattern } from './search.js'

const emit = defineEmits(['find'])
const props = defineProps(['saved', 'recent'])
const { theme } = useData()
const router = useRouter()
const dialog = ref(null)
const input = ref(null)
const kind = ref('')
const option = ref('')
const query = ref('')
const selection = ref(0)
const labels = { search: '搜索笔记', tags: '标签', archive: '笔记归档', saved: '我的收藏', recent: '最近阅读', zoom: '查看原图', about: '关于电路笔记', copy: '复制笔记链接' }
const tags = computed(() => [...new Set(notes.flatMap(n => n.tags))])
const keywords = computed(() => keywordsOf(query.value))
const pattern = computed(() => keywordPattern(keywords.value))
const results = computed(() => {
  if (kind.value === 'saved' || kind.value === 'recent') {
    return props[kind.value].map(file => notes.find(n => n.file === file)).filter(Boolean)
  }
  if (kind.value === 'archive') return [...notes].sort((a,b) => b.date.localeCompare(a.date))
  if (kind.value === 'tags') return notes.filter(n => !option.value || n.tags.includes(option.value))
  if (kind.value !== 'search') return []
  const matches = notes.filter(n => {
    const text = [n.title, n.file, n.group, ...n.tags, n.text].join(' ').toLowerCase()
    return keywords.value.every(word => text.includes(word))
  })
  const rank = n => keywords.value.filter(word => n.title.toLowerCase().includes(word)).length
  return matches.sort((a,b) => rank(b) - rank(a))
})
function snippet(note) {
  const text = note.text.toLowerCase()
  const word = keywords.value.find(w => text.includes(w))
  if (!word) return ''
  const start = Math.max(0, text.indexOf(word) - 18)
  return (start ? '…' : '') + note.text.slice(start, start + 70) + (text.length > start + 70 ? '…' : '')
}
async function show(name, value = '') {
  kind.value = name
  option.value = value
  query.value = ''
  selection.value = 0
  await nextTick()
  if (!dialog.value.open) dialog.value.showModal()
  input.value?.focus()
  if (name === 'copy') input.value.select()
  dialog.value.querySelector('.panel-body').scrollTop = 0
}
async function choose(event, note) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  event.preventDefault()
  const term = kind.value === 'search' ? query.value.trim() : ''
  dialog.value.close()
  await router.go(withBase(note.url))
  emit('find', note.file, term)
}
async function keydown(event) {
  const count = results.value.length
  if (event.isComposing || !count) return
  if (event.key === 'Enter') {
    choose(event, results.value[selection.value])
  } else if (['ArrowDown','ArrowUp'].includes(event.key)) {
    event.preventDefault()
    selection.value = (selection.value + count + (event.key === 'ArrowDown' ? 1 : -1)) % count
    await nextTick()
    dialog.value.querySelector('.pick')?.scrollIntoView({ block: 'nearest' })
  }
}
defineExpose({ show })
</script>

<template>
  <dialog ref="dialog" :class="{ big: kind === 'zoom' }" :aria-label="labels[kind]" @click.self="dialog.close()" @close="kind = ''">
    <div class="panel-head">
      <template v-if="kind === 'search'">
        <Icon name="search" />
        <input ref="input" v-model="query" type="search" class="query" aria-label="搜索笔记" placeholder="搜索标题、正文或标签…" autocomplete="off" @input="selection = 0" @keydown="keydown">
      </template>
      <strong v-else>{{ labels[kind] }}</strong>
      <button class="action close" aria-label="关闭" @click="dialog.close()"><Icon name="close" /></button>
    </div>
    <div class="panel-body">
      <img v-if="kind === 'zoom'" :src="option.src" :alt="option.alt" class="full-image">
      <input v-else-if="kind === 'copy'" ref="input" readonly class="copy-field" aria-label="笔记链接" :value="option">
      <p v-else-if="kind === 'about'" class="about">
        电路笔记 blog · {{ notes.length }} 篇笔记<br>
        按 <kbd>Ctrl</kbd> + <kbd>K</kbd> 搜索正文。收藏、最近阅读和阅读模式只保存在当前浏览器中。
        <a v-if="theme.repository" :href="theme.repository" target="_blank" rel="noopener">查看 GitHub 仓库 ↗</a>
      </p>
      <template v-else>
        <div v-if="kind === 'tags'" class="tag-cloud">
          <button v-for="tag in ['', ...tags]" :key="tag" :class="{active: option === tag}" @click="option = tag">{{ tag ? '# ' + tag : '全部' }}</button>
        </div>
        <h4 v-if="kind === 'search'">{{ query ? `匹配到 ${results.length} 篇笔记` : '全部笔记' }}</h4>
        <p v-if="!results.length" class="empty">{{ kind === 'saved' ? '还没有收藏。点击文章标题旁的书签即可收藏。' : '没有匹配的笔记' }}</p>
        <template v-for="(note,i) in results" :key="note.file">
          <h4 v-if="kind === 'archive' && results[i-1]?.date !== note.date">{{ note.date }}</h4>
          <!-- vp-raw 避免内置路由抢先处理，鼠标与回车都等待同一次导航。 -->
          <a class="result vp-raw" :class="{pick: kind === 'search' && selection === i}" :href="withBase(note.url)" @click="choose($event, note)">
            <Icon name="file" />
            <div>
              <strong><MatchedText :text="note.title" :pattern="pattern" /></strong>
              <small><MatchedText :text="[note.group, ...note.tags.map(t => '#' + t)].join('　')" :pattern="pattern" /></small>
              <small v-if="query"><MatchedText :text="snippet(note)" :pattern="pattern" /></small>
            </div>
          </a>
        </template>
      </template>
    </div>
  </dialog>
</template>
