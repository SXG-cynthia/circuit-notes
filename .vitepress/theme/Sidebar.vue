<script setup>
import { computed, reactive, watch } from 'vue'
import { withBase } from 'vitepress'
import { data as notes } from './notes.data.js'
import Icon from './Icon.vue'
import Nav from './Nav.vue'

const props = defineProps(['current', 'savedCount'])
defineEmits(['open', 'close'])
const groups = computed(() => {
  const tree = new Map()
  for (const note of notes) {
    if (!tree.has(note.group)) tree.set(note.group, [])
    tree.get(note.group).push(note)
  }
  return tree
})
const folded = reactive(new Set())
const allFolded = computed(() => folded.size === groups.value.size)
const foldLabel = computed(() => allFolded.value ? '全部展开' : '全部折叠')
function toggleAll() {
  if (allFolded.value) folded.clear()
  else groups.value.forEach((_, group) => folded.add(group))
}
watch(() => props.current, note => folded.delete(note?.group))
</script>

<template>
  <aside class="sidebar" aria-label="笔记侧边栏">
    <Nav class="mobile-nav" aria-label="移动导航" @open="$emit('open',$event)" />
    <div class="side-heading">笔记目录
      <button class="action" :aria-label="foldLabel" :title="foldLabel" @click="toggleAll">
        <Icon :name="allFolded ? 'unfold' : 'fold'" />
      </button>
    </div>
    <nav aria-label="文件树">
      <div v-for="[group, members] in groups" :key="group" class="tree-group">
        <button class="folder" :aria-expanded="!folded.has(group)" @click="folded.has(group) ? folded.delete(group) : folded.add(group)">
          <Icon name="folder" class="folder-icon" />{{ group }}<Icon name="right" class="chev" />
        </button>
        <div class="children" :hidden="folded.has(group)">
          <a v-for="note in members" :key="note.file" class="file" :class="{ current: note === current }"
             :href="withBase(note.url)" :aria-current="note === current ? 'page' : undefined" :title="note.title" @click="$emit('close')">
            <Icon name="file" /><span>{{ note.title }}</span>
          </a>
        </div>
      </div>
    </nav>
    <div class="shelf">
      <button @click="$emit('open','saved')"><Icon name="save" />我的收藏<span class="count">{{ savedCount }}</span></button>
      <button @click="$emit('open','recent')"><Icon name="clock" />最近阅读</button>
    </div>
  </aside>
</template>
