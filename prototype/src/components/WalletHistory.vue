<script setup>
import RefreshButton from './RefreshButton.vue';
import { computed, ref } from 'vue';
import { SEPOLIA_EXPLORER, formatEth } from '../sepolia.js';

const props = defineProps({
  account: { type: String, required: true },
  transactions: { type: Array, required: true },
  loading: Boolean,
  hasMore: Boolean,
  error: { type: String, default: '' },
});
const emit = defineEmits(['refresh', 'load-more']);
const showOnlyLendPool = ref(false);

const dateFormatter = new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium', timeStyle: 'short' });
const statusNames = { confirmed: 'Potvrđeno', failed: 'Neuspjelo', pending: 'Na čekanju' };
const statusStyles = {
  confirmed: 'text-success-emphasis bg-success-subtle',
  failed: 'text-danger-emphasis bg-danger-subtle',
  pending: 'text-warning-emphasis bg-warning-subtle',
};

const shownTransactions = computed(() => {
  const account = props.account.toLowerCase();
  return props.transactions.filter((row) => !showOnlyLendPool.value || row.viaLendPool).map((row) => {
    const outgoing = row.from.toLowerCase() === account;
    const self = outgoing && row.to?.toLowerCase() === account;
    return {
      ...row,
      symbol: self ? '↺' : outgoing ? '↗' : '↙',
      direction: self ? 'Vlastiti račun' : outgoing ? 'Odlazno' : 'Dolazno',
      counterparty: outgoing ? row.to : row.from,
      time: dateFormatter.format(new Date(row.timestamp)),
      amount: formatEth(BigInt(row.value)),
      sign: self || row.status === 'failed' || row.value === '0' ? '' : outgoing ? '−' : '+',
      incoming: !outgoing && row.status !== 'failed',
    };
  });
});

function shortAddress(address) {
  return `${address.slice(0, 8)}…${address.slice(-6)}`;
}
</script>

<template>
  <section class="card wallet-card mt-3" aria-labelledby="history-heading">
    <div class="p-3 p-sm-4 px-lg-5">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
        <div class="d-flex align-items-center gap-2">
          <h2 id="history-heading" class="h5 fw-semibold mb-0">Transakcije</h2>
          <RefreshButton label="Osvježi povijest" :loading="loading" @click="emit('refresh')" />
        </div>
        <fieldset class="m-0">
          <legend class="visually-hidden">Filtriraj povijest</legend>
          <div class="btn-group btn-group-sm">
            <input id="history-all" v-model="showOnlyLendPool" type="radio" name="history-filter" class="btn-check" :value="false" />
            <label for="history-all" class="btn btn-outline-secondary">Sve</label>
            <input id="history-lendpool" v-model="showOnlyLendPool" type="radio" name="history-filter" class="btn-check" :value="true" />
            <label for="history-lendpool" class="btn btn-outline-secondary">LendPool</label>
          </div>
        </fieldset>
      </div>
      <p v-if="showOnlyLendPool" class="small text-body-secondary mt-2 mb-0">Slanja pokrenuta iz LendPoola u ovom pregledniku.</p>
      <div role="status">
        <p v-if="loading" class="small text-body-secondary mt-3 mb-0">Učitavam transakcije…</p>
        <p v-else-if="!shownTransactions.length && !error" class="text-body-secondary mt-3 mb-0">
          {{ showOnlyLendPool ? 'Nema slanja pokrenutih iz LendPoola.' : 'Račun još nema transakcija na Sepoliji.' }}
        </p>
      </div>
      <p v-if="error" class="alert alert-warning mt-3 mb-0" role="alert">
        {{ error }}
        <button type="button" class="btn btn-sm btn-outline-secondary" @click="emit('refresh')">Pokušaj ponovno</button>
        <a
          class="alert-link"
          :href="`${SEPOLIA_EXPLORER}/address/${account}`"
          target="_blank"
          rel="noopener noreferrer"
        >Povijest na Etherscanu</a>
      </p>
    </div>

    <ul v-if="shownTransactions.length" class="list-group list-group-flush">
      <li v-for="row in shownTransactions" :key="row.hash" class="list-group-item px-3 px-sm-4 px-lg-5 py-0">
        <details>
          <summary class="transaction py-3">
            <span class="direction rounded-circle" :class="row.incoming ? 'bg-success-subtle text-success-emphasis' : 'bg-body-tertiary'" aria-hidden="true">{{ row.symbol }}</span>
            <span class="d-flex flex-wrap align-items-center gap-2">
              <span class="fw-semibold">{{ row.direction }}</span>
              <span v-if="row.viaLendPool" class="badge badge-wallet-accent">LendPool</span>
              <span v-if="row.status !== 'confirmed'" class="badge" :class="statusStyles[row.status]">{{ statusNames[row.status] }}</span>
            </span>
            <span :class="['amount fw-semibold text-break text-end', { 'long-amount': row.amount.length > 12, 'text-success-emphasis': row.incoming, 'text-decoration-line-through': row.status === 'failed' }]">
              {{ row.sign }}{{ row.amount }}&nbsp;ETH
            </span>
            <span class="metadata small text-body-secondary d-flex flex-wrap column-gap-2">
              <time :datetime="row.timestamp">{{ row.time }}</time>
              <span v-if="row.counterparty" class="font-monospace">{{ shortAddress(row.counterparty) }}</span>
            </span>
          </summary>
          <div class="small rounded-3 bg-body-tertiary mb-3 p-3 text-break">
            <div class="mb-1"><strong>{{ statusNames[row.status] }}</strong> · Sepolia</div>
            <div>Od <span class="font-monospace">{{ row.from }}</span></div>
            <div v-if="row.to">Za <span class="font-monospace">{{ row.to }}</span></div>
            <div>Hash <span class="font-monospace">{{ row.hash }}</span></div>
            <a class="d-inline-block mt-2" :href="SEPOLIA_EXPLORER + '/tx/' + row.hash" target="_blank" rel="noopener noreferrer">Prikaži na Etherscanu ↗</a>
          </div>
        </details>
      </li>
    </ul>
    <div v-if="hasMore && !showOnlyLendPool" class="card-body px-3 px-sm-4">
      <button
        type="button"
        class="btn btn-sm btn-outline-secondary rounded-pill px-3"
        :class="{ disabled: loading }"
        :aria-disabled="loading || undefined"
        @click="emit('load-more')"
      >Učitaj starije</button>
    </div>
  </section>
</template>

<style scoped>
.transaction {
  display: grid;
  grid-template-columns: auto 1fr minmax(0, auto) auto;
  align-items: center;
  gap: .25rem .85rem;
  font-variant-numeric: tabular-nums;
}
.transaction::-webkit-details-marker { display: none; }
.transaction::after {
  content: '';
  grid-column: 4;
  grid-row: 1 / 3;
  width: .5rem;
  height: .5rem;
  border: solid currentColor;
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}
details[open] .transaction::after { transform: rotate(225deg); }
.direction {
  display: grid;
  place-items: center;
  grid-row: 1 / 3;
  width: 2.5rem;
  height: 2.5rem;
  font-size: 1.3rem;
}
.amount { grid-column: 3; grid-row: 1 / 3; }
.metadata { grid-column: 2; }
@media (max-width: 575.98px) {
  .transaction { grid-template-columns: 1fr minmax(0, auto) auto; column-gap: .5rem; }
  .direction { display: none; }
  .amount { grid-column: 2; grid-row: 1; }
  .metadata { grid-column: 1 / 3; font-size: .75rem; }
  .transaction:has(.long-amount) { grid-template-columns: 1fr auto; }
  .transaction:has(.long-amount) .metadata { grid-column: 1; grid-row: 3; }
  .long-amount { grid-column: 1; grid-row: 2; text-align: left !important; }
  .transaction::after { grid-column: 3; }
  .transaction:has(.long-amount)::after { grid-column: 2; grid-row: 1 / 4; }
}
</style>
