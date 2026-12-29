<script setup>
import Dropdown from 'bootstrap/js/dist/dropdown.js';
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';

const themeModes = [
  { value: 'light', label: 'Svijetla' },
  { value: 'dark', label: 'Tamna' },
  { value: 'auto', label: 'Sustav' },
];
const root = document.documentElement;
const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const theme = ref(root.dataset.themePreference ?? 'auto');
const accent = ref(root.dataset.accent ?? 'blue');
const themeButton = ref(null);
const themeLabel = computed(() => themeModes.find((mode) => mode.value === theme.value)?.label ?? 'Sustav');

function applyTheme() {
  root.dataset.bsTheme = theme.value === 'auto' ? (systemTheme.matches ? 'dark' : 'light') : theme.value;
}

function storePreference(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

function selectTheme(value) {
  theme.value = value;
  Dropdown.getInstance(themeButton.value)?.hide();
  themeButton.value.focus();
}

watch(theme, (value) => {
  applyTheme();
  storePreference('lendpool-theme', value);
});
watch(accent, (value) => {
  root.dataset.accent = value;
  storePreference('lendpool-accent', value);
});

onMounted(() => systemTheme.addEventListener('change', applyTheme));
onBeforeUnmount(() => {
  systemTheme.removeEventListener('change', applyTheme);
  if (themeButton.value) Dropdown.getInstance(themeButton.value)?.dispose();
});
</script>

<template>
  <div class="d-flex align-items-center gap-2">
    <div class="dropdown">
      <button
        id="wallet-theme"
        ref="themeButton"
        type="button"
        class="btn wallet-icon-button"
        data-bs-toggle="dropdown"
        aria-expanded="false"
        :aria-label="`Izgled · Tema: ${themeLabel}`"
        :title="`Izgled · Tema: ${themeLabel}`"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" class="align-text-bottom" aria-hidden="true" focusable="false">
          <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" />
          <path d="M8 2a6 6 0 0 1 0 12Z" fill="currentColor" />
        </svg>
      </button>
      <ul class="dropdown-menu dropdown-menu-end shadow-sm rounded-3 p-2" aria-labelledby="wallet-theme">
        <li class="dropdown-header">Tema</li>
        <li v-for="mode in themeModes" :key="mode.value">
          <button
            type="button"
            class="dropdown-item"
            :class="{ active: theme === mode.value }"
            :aria-pressed="theme === mode.value"
            @click="selectTheme(mode.value)"
          >{{ mode.label }}</button>
        </li>
        <li><hr class="dropdown-divider" /></li>
        <li class="px-2 pb-2">
          <label for="wallet-accent" class="form-label small">Boja naglaska</label>
          <select id="wallet-accent" v-model="accent" class="form-select form-select-sm">
            <option value="blue">Plava</option>
            <option value="green">Zelena</option>
            <option value="indigo">Ljubičasta</option>
          </select>
        </li>
      </ul>
    </div>
  </div>
</template>
