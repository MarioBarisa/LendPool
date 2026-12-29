<script setup>
defineProps({ label: String, loading: Boolean });
</script>

<template>
  <button type="button" class="btn wallet-icon-button" :title="label" :aria-label="label" :disabled="loading">
    <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
    <svg v-else width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M20 10a8.3 8.3 0 1 0-1 6M20 4v6h-6"/>
    </svg>
  </button>
</template>
