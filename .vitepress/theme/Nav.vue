<script setup>
import Icon from './Icon.vue'

defineEmits(['open'])
</script>

<template>
  <nav>
    <button class="nav-item active" @click="$emit('open','notes')"><Icon name="book" />笔记</button>
    <button class="nav-item" @click="$emit('open','tags')"><Icon name="tags" />标签</button>
    <button class="nav-item" @click="$emit('open','archive')"><Icon name="archive" />归档</button>
  </nav>
</template>
