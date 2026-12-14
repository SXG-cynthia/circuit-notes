<script setup>
defineProps({ name: String })
</script>

<template>
  <svg class="icon" aria-hidden="true"><use :href="`#i-${name}`" /></svg>
</template>
