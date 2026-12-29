<script setup>
import { computed, nextTick, ref } from 'vue';
import RefreshButton from './components/RefreshButton.vue';
import WalletAppearance from './components/WalletAppearance.vue';
import WalletBalanceHistory from './components/WalletBalanceHistory.vue';
import WalletHistory from './components/WalletHistory.vue';
import WalletMonthlyChange from './components/WalletMonthlyChange.vue';
import WalletTransfer from './components/WalletTransfer.vue';
import { useTransactionHistory } from './composables/useTransactionHistory.js';
import { useWallet } from './composables/useWallet.js';
import { formatBalance, formatEth, SEPOLIA_EXPLORER } from './sepolia.js';

const {
  account, chainId, isAvailable, pendingAction, error, isSepolia, canSwitch,
  balanceWei, balanceError, isLoadingBalance, connectWallet, switchToSepolia,
  refreshBalance, sendEth, getSepoliaReceipt,
} = useWallet();
const {
  transactions, historyError, isLoadingHistory, nextCursor, loadHistory, refreshHistory, trackTransfer,
} = useTransactionHistory(account, isSepolia, getSepoliaReceipt, refreshBalance);

const balanceParts = computed(() => balanceWei.value === null ? [] : formatBalance(balanceWei.value).split(','));
const walletActionButton = ref(null);
const walletStatus = ref(null);

const networkName = computed(() => {
  if (isSepolia.value) return 'Sepolia';
  return chainId.value === 1 ? 'Ethereum Mainnet' : 'Druga mreža';
});

const walletActionLabel = computed(() => {
  if (pendingAction.value === 'connect') return 'Čekam MetaMask…';
  if (pendingAction.value === 'switch') return 'Čekam promjenu mreže…';
  return account.value ? 'Prebaci na Sepoliju' : 'Spoji MetaMask';
});

async function handleWalletAction() {
  const actionHadFocus = document.activeElement === walletActionButton.value;
  const action = account.value ? switchToSepolia : connectWallet;
  await action();
  await nextTick();

  if (actionHadFocus && document.activeElement === document.body) {
    (walletActionButton.value ?? walletStatus.value)?.focus();
  }
}

async function sendTransfer(to, valueWei) {
  const transaction = await sendEth(to, valueWei);
  trackTransfer(transaction);
  return transaction;
}
</script>

<template>
  <header class="border-bottom">
    <div class="container wallet-page d-flex flex-wrap align-items-center justify-content-between gap-2 gap-sm-3 py-3">
      <div class="wallet-brand d-flex align-items-center gap-2">
        <span class="wallet-mark" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" focusable="false">
            <path d="M1.5 2A1.5 1.5 0 0 0 0 3.5v2h6a.5.5 0 0 1 .5.5c0 .253.08.644.306.958.207.288.557.542 1.194.542s.987-.254 1.194-.542C9.42 6.644 9.5 6.253 9.5 6a.5.5 0 0 1 .5-.5h6v-2A1.5 1.5 0 0 0 14.5 2z" />
            <path d="M16 6.5h-5.551a2.7 2.7 0 0 1-.443 1.042C9.613 8.088 8.963 8.5 8 8.5s-1.613-.412-2.006-.958A2.7 2.7 0 0 1 5.551 6.5H0v6A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5z" />
          </svg>
        </span>
        <span class="fs-5 fw-bold">LendPool</span>
      </div>
      <div class="d-flex align-items-center gap-1 gap-sm-3">
        <span v-if="chainId !== null" class="small d-flex align-items-center gap-2" :title="networkName + ' (' + chainId + ')'">
          <span class="network-dot" :class="isSepolia ? 'bg-success' : 'bg-warning'"></span>
          {{ networkName }}<span class="visually-hidden"> ({{ chainId }})</span>
        </span>
        <a v-if="account && isSepolia" :href="SEPOLIA_EXPLORER + '/address/' + account"
           class="d-none d-sm-inline-flex align-items-center gap-2 rounded-3 bg-body-tertiary px-3 py-2 small text-body text-decoration-none font-monospace"
           :title="account" target="_blank" rel="noopener noreferrer">
          {{ account.slice(0, 6) }}…{{ account.slice(-4) }} ↗
        </a>
        <WalletAppearance />
      </div>
    </div>
  </header>

  <main class="container py-3 py-sm-4 wallet-page">
    <div class="card wallet-card">
      <section class="p-3 p-sm-4 px-lg-5 py-lg-4" aria-labelledby="wallet-title">
        <div class="d-flex align-items-center gap-2 mb-2">
          <h1 id="wallet-title" ref="walletStatus" tabindex="-1" :class="account && isSepolia ? 'fs-6' : 'fs-3'" class="fw-semibold mb-0">
            {{ account && isSepolia ? 'Sepolia saldo' : 'Novčanik' }}
          </h1>
          <RefreshButton v-if="account && isSepolia" label="Osvježi saldo" :loading="isLoadingBalance" @click="refreshBalance" />
          <a v-if="account && isSepolia" :href="SEPOLIA_EXPLORER + '/address/' + account"
             class="ms-auto small d-sm-none font-monospace text-body" target="_blank" rel="noopener noreferrer" :title="account">
            {{ account.slice(0, 5) }}…{{ account.slice(-4) }} ↗
          </a>
        </div>
        <p v-if="!isAvailable" class="alert alert-warning">
          MetaMask nije pronađen. Otvori ovu stranicu u pregledniku s omogućenim proširenjem MetaMask.
        </p>
        <p v-if="isAvailable && !account" class="text-body-secondary mb-3">Spoji MetaMask za pregled salda, slanje i primanje testnog ETH-a na Sepoliji.</p>
        <p v-else-if="canSwitch" class="text-body-secondary mb-3">Za slanje, primanje i povijest prebaci se na Sepoliju.</p>
        <p v-if="error" class="alert alert-danger" role="alert">{{ error }}</p>

        <div v-if="!account || canSwitch" class="d-grid d-sm-flex">
          <button
            ref="walletActionButton"
            type="button"
            class="btn btn-wallet-primary rounded-3 px-4 py-2"
            :class="{ disabled: pendingAction !== null }"
            :disabled="!isAvailable"
            :aria-disabled="pendingAction !== null || undefined"
            @click="handleWalletAction"
          >
            {{ walletActionLabel }}
            <span v-if="canSwitch && !pendingAction" class="ms-1" aria-hidden="true">→</span>
          </button>
        </div>

        <div v-else class="d-flex flex-wrap align-items-center justify-content-between gap-4">
          <div class="balance-info">
            <div class="wallet-balance-value fw-bold mb-2" aria-live="polite">
              <span v-if="isLoadingBalance" class="placeholder-wave">
                <span class="placeholder col-8 rounded"></span>
                <span class="visually-hidden">Učitavam saldo…</span>
              </span>
              <span v-else-if="balanceError" class="fs-6 text-danger-emphasis">{{ balanceError }}</span>
              <span v-else-if="balanceWei !== null" class="text-break" :title="formatEth(balanceWei) + ' ETH'">{{ balanceParts[0] }},{{ balanceParts[1].slice(0, 4) }}<span class="fraction">{{ balanceParts[1].slice(4) }}</span> <span class="wallet-unit fs-6 fw-medium">testni ETH</span></span>
            </div>
            <WalletMonthlyChange :account="account" :balance-wei="balanceWei" />
          </div>
          <WalletTransfer :account="account" :balance-wei="balanceWei" :busy="pendingAction === 'send'" :send-transfer="sendTransfer" />
        </div>
      </section>
      <WalletBalanceHistory v-if="account && isSepolia" :account="account" :balance-wei="balanceWei" />
    </div>
    <template v-if="account && isSepolia">
      <WalletHistory
        :account="account"
        :transactions="transactions"
        :loading="isLoadingHistory"
        :has-more="Boolean(nextCursor)"
        :error="historyError"
        @refresh="refreshHistory"
        @load-more="loadHistory(true)"
      />
    </template>
  </main>
</template>

<style>
:root {
  --wallet-accent: #245fea;
  --bs-body-bg: #fff;
  --bs-body-bg-rgb: 255, 255, 255;
  --bs-body-color: #171717;
  --bs-body-color-rgb: 23, 23, 23;
  --bs-secondary-color: #575757;
  --bs-secondary-bg: #ededed;
  --bs-secondary-bg-rgb: 237, 237, 237;
  --bs-tertiary-bg: #f5f5f5;
  --bs-tertiary-bg-rgb: 245, 245, 245;
  --bs-border-color: #e3e3e3;
  --wallet-control-border: #858585;
}

:root[data-accent='green'] {
  --wallet-accent: var(--bs-green);
}

:root[data-accent='indigo'] {
  --wallet-accent: var(--bs-indigo);
}

:root[data-bs-theme='dark'] {
  --bs-body-bg: #101010;
  --bs-body-bg-rgb: 16, 16, 16;
  --bs-secondary-bg: #292929;
  --bs-secondary-bg-rgb: 41, 41, 41;
  --bs-tertiary-bg: #202020;
  --bs-tertiary-bg-rgb: 32, 32, 32;
  --bs-border-color: #303030;
  --wallet-control-border: #808080;
  --bs-body-color: #fff;
  --bs-body-color-rgb: 255, 255, 255;
  --bs-secondary-color: #fff;
  --bs-secondary-color-rgb: 255, 255, 255;
  --bs-tertiary-color: #fff;
  --bs-tertiary-color-rgb: 255, 255, 255;
}

body {
  background-color: var(--bs-white);
}

[data-bs-theme='dark'] body {
  background-color: var(--bs-black);
}

.wallet-page {
  --wallet-ink: color-mix(in srgb, var(--wallet-accent) 48%, var(--bs-emphasis-color));
}
.container.wallet-page { max-width: 62rem; }

.wallet-page :is(.form-control, .form-select, .input-group-text) {
  --bs-border-color: var(--wallet-control-border);
}

.wallet-brand { letter-spacing: -.04em; }
.network-dot { width: .5rem; height: .5rem; border-radius: 50%; }
.wallet-mark, .wallet-icon-button {
  display: inline-grid;
  place-items: center;
  inline-size: 2.2rem;
  block-size: 2.2rem;
  padding: 0;
  border-radius: .65rem;
}
.wallet-mark { background: var(--wallet-accent); color: white; }
.wallet-icon-button {
  --bs-btn-hover-bg: var(--bs-tertiary-bg);
  --bs-btn-hover-color: var(--wallet-ink);
}
.wallet-card {
  --bs-card-border-radius: 1.25rem;
  --bs-card-border-color: var(--bs-border-color);
  box-shadow: 0 3px 14px rgb(0 0 0 / 4%);
}
.balance-info { min-width: 0; flex: 1 1 24rem; }
.wallet-balance-value {
  font-size: clamp(1.65rem, 5vw, 3.5rem);
  font-variant-numeric: tabular-nums;
  letter-spacing: -.025em;
  line-height: 1.12;
}
.fraction { font-size: .73em; font-weight: 500; }
.wallet-unit { letter-spacing: normal; white-space: nowrap; }
.wallet-page .btn { font-weight: 500; }
.wallet-page .btn-group .btn {
  --bs-btn-color: var(--bs-body-color);
  --bs-btn-border-color: var(--bs-border-color);
  --bs-btn-active-bg: var(--bs-body-color);
  --bs-btn-active-border-color: var(--bs-body-color);
  --bs-btn-active-color: var(--bs-body-bg);
  padding-block: .42rem;
}
.wallet-page :focus-visible, .wallet-page .btn-check:focus-visible + label {
  outline: 2px solid var(--wallet-ink);
  outline-offset: 3px;
  z-index: 3;
}
.wallet-page .dropdown-menu { --bs-dropdown-link-active-bg: var(--wallet-accent); }

.wallet-page .btn-outline-secondary {
  --bs-btn-color: var(--bs-body-color);
  --bs-btn-border-color: var(--wallet-control-border);
  --bs-btn-hover-color: var(--bs-emphasis-color);
  --bs-btn-hover-bg: var(--bs-secondary-bg);
  --bs-btn-hover-border-color: var(--wallet-control-border);
  --bs-btn-active-color: var(--bs-emphasis-color);
  --bs-btn-active-bg: var(--bs-secondary-bg);
  --bs-btn-active-border-color: var(--wallet-control-border);
}

.wallet-page .btn-wallet-primary {
  --btn-accent: color-mix(in srgb, var(--wallet-accent), black 8%);
  --bs-btn-color: var(--bs-white);
  --bs-btn-bg: var(--btn-accent);
  --bs-btn-border-color: var(--btn-accent);
  --bs-btn-hover-color: var(--bs-white);
  --bs-btn-hover-bg: color-mix(in srgb, var(--btn-accent), black 10%);
  --bs-btn-hover-border-color: var(--bs-btn-hover-bg);
  --bs-btn-active-color: var(--bs-white);
  --bs-btn-active-bg: var(--bs-btn-hover-bg);
  --bs-btn-active-border-color: var(--bs-btn-hover-bg);
  --bs-btn-focus-shadow-rgb: var(--bs-primary-rgb);
  --bs-btn-disabled-color: var(--bs-white);
  --bs-btn-disabled-bg: var(--btn-accent);
  --bs-btn-disabled-border-color: var(--btn-accent);
}

.wallet-page .badge-wallet-accent {
  color: var(--bs-white);
  background-color: color-mix(in srgb, var(--wallet-accent), black 8%);
}
</style>
