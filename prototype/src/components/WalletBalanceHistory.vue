<script setup>
import { computed, ref, watch } from 'vue';
import { formatBalance } from '../sepolia.js';
import { BALANCE_HISTORY_RANGES, fetchSepoliaBalanceHistory } from '../sepoliaBalanceHistory.js';
import BalancePlot from './BalancePlot.vue';

const props = defineProps({
  account: { type: String, required: true },
  balanceWei: { type: BigInt, default: null },
});

const days = ref(BALANCE_HISTORY_RANGES[0]);
const retry = ref(0);
const historical = ref([]);
const current = ref(null);
const loading = ref(false);
const error = ref(false);
const cached = new Map();
const dateFormat = new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium' });
const rows = computed(() => current.value ? [...historical.value, current.value] : historical.value);

watch([() => props.account, () => props.balanceWei], ([account, balance], previous) => {
  if (account !== previous?.[0]) current.value = null;
  if (balance !== null) current.value = { timestamp: Date.now(), balance, latest: true };
}, { immediate: true });

watch([() => props.account, days, retry], async ([account, range], _, onCleanup) => {
  const key = `${account.toLowerCase()}:${range}:${new Date().toDateString()}`;
  error.value = false;
  historical.value = cached.get(key) ?? [];
  loading.value = historical.value.length === 0;
  if (!loading.value) return;

  const controller = new AbortController();
  onCleanup(() => controller.abort());
  try {
    const points = await fetchSepoliaBalanceHistory(account, range, controller.signal);
    if (controller.signal.aborted) return;
    cached.set(key, points);
    historical.value = points;
  } catch {
    if (!controller.signal.aborted) error.value = true;
  } finally {
    if (!controller.signal.aborted) loading.value = false;
  }
}, { immediate: true });
</script>

<template>
  <section class="border-top" aria-labelledby="balance-history-title">
    <div class="p-3 p-sm-4 px-lg-5">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-1">
        <h2 id="balance-history-title" class="h5 fw-semibold mb-0">Saldo kroz vrijeme</h2>
        <fieldset class="m-0">
          <legend class="visually-hidden">Raspon grafa salda</legend>
          <div class="btn-group btn-group-sm">
            <template v-for="range in BALANCE_HISTORY_RANGES" :key="range">
              <input :id="`balance-range-${range}`" v-model="days" type="radio" name="balance-range" class="btn-check" :value="range" />
              <label :for="`balance-range-${range}`" class="btn btn-outline-secondary text-nowrap px-1 px-sm-2">
                {{ range }} dana
              </label>
            </template>
          </div>
        </fieldset>
      </div>

      <div v-if="loading" class="plot-state small d-flex align-items-center justify-content-center" role="status">Učitavam arhivski saldo…</div>
      <div v-else-if="error" class="plot-state alert alert-warning d-flex flex-column justify-content-center align-items-center mb-0" role="alert">
        <p class="mb-2">Povijest salda trenutačno nije dostupna.</p>
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="retry++">Pokušaj ponovno</button>
      </div>
      <template v-else>
        <figure class="mb-2">
          <BalancePlot :key="`${account}:${days}`" :points="rows" />
        </figure>
        <details class="small">
          <summary class="text-body-secondary">Prikaži vrijednosti</summary>
          <table class="table table-sm mb-0 mt-2">
            <caption class="visually-hidden">Arhivska stanja novčanika na Sepoliji</caption>
            <thead>
              <tr><th scope="col">Datum</th><th scope="col" class="text-end">Testni ETH</th></tr>
            </thead>
            <tbody>
              <tr v-for="point in rows" :key="point.timestamp">
                <th scope="row" class="fw-normal">
                  <time :datetime="new Date(point.timestamp).toISOString()">
                    {{ point.latest ? 'Sada' : dateFormat.format(point.timestamp) }}
                  </time>
                </th>
                <td class="text-end text-break">{{ formatBalance(point.balance) }}</td>
              </tr>
            </tbody>
          </table>
        </details>
      </template>
    </div>
  </section>
</template>

<style scoped>
.plot-state { min-height: calc(clamp(10rem, 26vw, 13rem) + 5rem); }
</style>
