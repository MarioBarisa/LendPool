<script setup>
import { computed, ref, watch } from 'vue';
import { formatBalance } from '../sepolia.js';
import { fetchSepoliaMonthlyStart } from '../sepoliaBalanceHistory.js';

const props = defineProps({
  account: { type: String, required: true },
  balanceWei: { type: BigInt, default: null },
});

const start = ref(null);
const error = ref(false);
const retry = ref(0);
const dateFormat = new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium' });
const change = computed(() => {
  if (props.balanceWei === null || !start.value) return null;

  const difference = props.balanceWei - start.value.balance;
  const amount = difference < 0n ? -difference : difference;
  const sign = difference < 0n ? '−' : difference > 0n ? '+' : '';
  return {
    label: `${sign}${formatBalance(amount)} ETH`,
    tone: difference < 0n ? 'text-danger-emphasis bg-danger-subtle'
      : difference > 0n ? 'text-success-emphasis bg-success-subtle'
      : 'text-body-secondary bg-body-tertiary',
  };
});

watch([() => props.account, retry], async ([account], _, onCleanup) => {
  start.value = null;
  error.value = false;
  const controller = new AbortController();
  onCleanup(() => controller.abort());

  try {
    const balance = await fetchSepoliaMonthlyStart(account, controller.signal);
    if (!controller.signal.aborted) start.value = balance;
  } catch {
    if (!controller.signal.aborted) error.value = true;
  }
}, { immediate: true });
</script>

<template>
  <div class="small text-body-secondary" role="status">
    <div v-if="change" class="d-flex flex-wrap align-items-center gap-2">
      <span class="rounded-2 py-1 px-2 fw-semibold text-break text-wrap" :class="change.tone">{{ change.label }}</span>
      <span :title="`Saldo na dan ${dateFormat.format(start.timestamp)}: ${formatBalance(start.balance)} ETH`">u 30 dana</span>
    </div>
    <template v-else-if="error">
      Promjena za 30 dana nije dostupna.
      <button type="button" class="btn btn-link btn-sm p-0" @click="retry++">Pokušaj ponovno</button>
    </template>
    <span v-else-if="!start">Učitavam promjenu za 30 dana…</span>
  </div>
</template>
