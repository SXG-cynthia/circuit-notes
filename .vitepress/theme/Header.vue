<script setup>
import { withBase } from 'vitepress'
import Icon from './Icon.vue'
import Nav from './Nav.vue'

defineProps(['mode','drawer'])
defineEmits(['open','toggle','theme'])
const modes = [['night','moon','夜间模式'], ['day','sun','白天模式'], ['leaf','leaf','护眼模式']]
</script>

<template>
 <header>
  <button id="menu" class="action" aria-label="笔记目录" :aria-expanded="drawer" @click="$emit('toggle')"><Icon name="menu" /></button>
  <a class="brand" :href="withBase('/')" aria-label="电路笔记 blog 首页">
  <svg class="logo" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" rx="10" fill="currentColor"/><path fill="none" stroke="var(--bg)" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.8" d="M5 20h6V10h7v16h7V16h6"/></svg>
  <strong>电路笔记</strong><span class="wordmark">blog</span>
 </a>
  <Nav class="topnav" aria-label="主导航" @open="$emit('open',$event)" />
  <button class="search" aria-label="搜索笔记" @click="$emit('open','search')">
   <Icon name="search" /><span>搜索笔记…</span><span class="shortcuts"><kbd>Ctrl</kbd><kbd>K</kbd></span>
  </button>
  <div class="modes" role="group" aria-label="阅读模式">
   <button v-for="[id,icon,label] in modes" :key="id" class="mode" :title="label" :aria-label="label" :aria-pressed="mode===id" @click="$emit('theme',id)">
    <Icon :name="icon" />
   </button>
  </div>
  <button class="cat" @click="$emit('open', 'about')" title="关于电路笔记" aria-label="关于电路笔记">
  <svg viewBox="0 0 74 74" aria-hidden="true"><g fill="currentColor"><path class="paw" d="M44 25C40 21 34 27 30 23S29 15 24 14C22 13 22 15 23 16C26 19 24 23 28 27S38 27 41 32Z"/><g transform="rotate(45 50 22)"><path d="M37 42q-1-10 7-12c-7-2-10-6-8-13l1-2-1-7q5 0 9 3 5-1 10 0 4-3 9-3l-1 7q2 3 2 6c0 6-4 8-9 9q7 2 7 12Z"/></g></g></svg>
 </button>
 </header>
</template>
