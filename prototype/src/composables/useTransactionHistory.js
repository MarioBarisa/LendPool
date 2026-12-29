import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ETH_ADDRESS, ROUTESCAN_SEPOLIA_API, SEPOLIA_CHAIN_ID, TRANSACTION_HASH } from '../sepolia.js';

const STORAGE_KEY = 'lendpool-sepolia-transfers';

export function useTransactionHistory(account, isSepolia, getReceipt, refreshBalance) {
  const explorerRows = ref([]);
  const appTransfers = ref(readAppTransfers());
  const nextCursor = ref(null);
  const isLoadingHistory = ref(false);
  const historyError = ref('');
  const selectedAddress = computed(() => isSepolia.value ? account.value?.toLowerCase() : null);
  const localRows = computed(() => appTransfers.value.filter((row) => row.from.toLowerCase() === selectedAddress.value));
  const transactions = computed(() => {
    const byHash = new Map(localRows.value.map((row) => [row.hash, { ...row, viaLendPool: true }]));
    for (const row of explorerRows.value) {
      const local = byHash.get(row.hash);
      byHash.set(row.hash, {
        ...row,
        status: row.status === 'pending' && local ? local.status : row.status,
        viaLendPool: Boolean(local),
      });
    }
    return [...byHash.values()].sort((first, second) => Date.parse(second.timestamp) - Date.parse(first.timestamp));
  });

  let historyRequest = null;
  let receiptCheckInProgress = false;
  let receiptTimer = null;

  function saveAppTransfers(transfers) {
    const byHash = new Map([...appTransfers.value, ...readAppTransfers(), ...transfers].map((row) => [row.hash, row]));
    appTransfers.value = [...byHash.values()];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appTransfers.value));
    } catch {}
  }

  async function loadHistory(append = false) {
    const address = selectedAddress.value;
    if (!address || !ETH_ADDRESS.test(address) || isLoadingHistory.value || (append && !nextCursor.value)) return;

    const request = new AbortController();
    historyRequest = request;
    isLoadingHistory.value = true;
    historyError.value = '';

    const url = new URL(`${ROUTESCAN_SEPOLIA_API}/address/${address}/transactions`);
    url.searchParams.set('limit', '15');
    if (append) url.searchParams.set('next', nextCursor.value);

    try {
      const response = await fetch(url, { signal: request.signal });
      if (!response.ok) throw new Error('Routescan HTTP error');

      const data = await response.json();
      const rows = data.items.map(explorerTransaction).filter(Boolean);
      if (request.signal.aborted) return;

      explorerRows.value = append ? [...explorerRows.value, ...rows] : rows;
      nextCursor.value = data.link?.nextToken ?? null;
    } catch {
      if (!request.signal.aborted) historyError.value = 'Povijest trenutno nije dostupna. Pokušaj ponovno ili otvori Etherscan.';
    } finally {
      if (historyRequest === request) {
        historyRequest = null;
        isLoadingHistory.value = false;
      }
    }
  }

  async function checkReceipts() {
    const address = selectedAddress.value;
    const pending = localRows.value.filter((row) => row.status === 'pending');
    if (receiptCheckInProgress || !pending.length) return;

    receiptCheckInProgress = true;
    try {
      const checks = await Promise.allSettled(pending.map(async (row) => {
        const receipt = await getReceipt(row.hash);
        if (receipt?.status === '0x1') return { ...row, status: 'confirmed' };
        if (receipt?.status === '0x0') return { ...row, status: 'failed' };
        return null;
      }));
      const completed = checks.flatMap((check) => check.status === 'fulfilled' && check.value ? [check.value] : []);
      if (completed.length) {
        saveAppTransfers(completed);
        if (selectedAddress.value === address) refreshBalance();
      }
    } finally {
      receiptCheckInProgress = false;
    }
  }

  function refreshHistory() {
    void loadHistory();
    void checkReceipts();
  }

  function trackTransfer(transfer) {
    saveAppTransfers([transfer]);
    refreshHistory();
  }

  watch(selectedAddress, () => {
    historyRequest?.abort();
    historyRequest = null;
    isLoadingHistory.value = false;
    historyError.value = '';
    explorerRows.value = [];
    nextCursor.value = null;
    refreshHistory();
  }, { flush: 'sync' });

  onMounted(() => {
    receiptTimer = window.setInterval(() => {
      const trackingRecentTransfer = localRows.value.some((row) =>
        row.status === 'pending' && Date.now() - Date.parse(row.timestamp) < 120_000);
      if (trackingRecentTransfer) void checkReceipts();
    }, 6_000);
  });

  onUnmounted(() => {
    historyRequest?.abort();
    window.clearInterval(receiptTimer);
  });

  return { transactions, historyError, isLoadingHistory, nextCursor, loadHistory, refreshHistory, trackTransfer };
}

function readAppTransfers() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
    if (Array.isArray(stored)) {
      return stored.filter((row) => row && TRANSACTION_HASH.test(row.hash) && ETH_ADDRESS.test(row.from)
        && ETH_ADDRESS.test(row.to) && /^[0-9]+$/.test(row.value) && Number.isFinite(Date.parse(row.timestamp)));
    }
  } catch {}
  return [];
}

function explorerTransaction(row) {
  if (!TRANSACTION_HASH.test(row.id) || !ETH_ADDRESS.test(row.from) || !/^[0-9]+$/.test(row.value)
    || !Number.isFinite(Date.parse(row.timestamp)) || Number(row.chainId) !== SEPOLIA_CHAIN_ID) return null;

  let status = 'pending';
  if (row.blockNumber != null && row.status === true) status = 'confirmed';
  if (row.blockNumber != null && row.status === false) status = 'failed';
  return {
    hash: row.id.toLowerCase(),
    from: row.from,
    to: ETH_ADDRESS.test(row.to) ? row.to : null,
    value: row.value,
    timestamp: row.timestamp,
    status,
  };
}
