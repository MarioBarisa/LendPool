import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { ETH_ADDRESS, SEPOLIA_CHAIN_ID, TRANSACTION_HASH } from '../sepolia.js';

const METAMASK_RDNS = 'io.metamask';

export function useWallet() {
  const isAvailable = ref(false);
  const account = ref(null);
  const chainId = ref(null);
  const pendingAction = ref(null);
  const error = ref('');
  const balanceWei = ref(null);
  const balanceError = ref('');
  const isLoadingBalance = ref(false);
  const balanceRefreshCount = ref(0);
  const isSepolia = computed(() => chainId.value === SEPOLIA_CHAIN_ID);
  const canSwitch = computed(() => Boolean(account.value) && !isSepolia.value);

  let provider = null;
  let accountRevision = 0;
  let chainRevision = 0;

  watch([account, isSepolia, balanceRefreshCount], async ([walletAccount, onSepolia], _, onCleanup) => {
    balanceWei.value = null;
    balanceError.value = '';
    isLoadingBalance.value = Boolean(provider && walletAccount && onSepolia);
    if (!isLoadingBalance.value) return;

    // Odbaci zastarjeli odgovor o saldu.
    let active = true;
    onCleanup(() => { active = false; });

    try {
      const balance = await provider.request({
        method: 'eth_getBalance',
        params: [walletAccount, 'latest'],
      });
      if (active) balanceWei.value = BigInt(balance);
    } catch {
      if (active) balanceError.value = 'Saldo nije dostupan. Pokušaj ga ponovno osvježiti.';
    } finally {
      if (active) isLoadingBalance.value = false;
    }
  }, { flush: 'sync' });

  function refreshBalance() {
    if (!isLoadingBalance.value) balanceRefreshCount.value++;
  }

  function updateAccount(accounts) {
    accountRevision++;
    account.value = accounts[0] ?? null;
  }

  function updateChain(walletChainId) {
    chainRevision++;
    chainId.value = walletChainId === null ? null : Number(walletChainId);
  }

  async function readWallet() {
    const activeProvider = provider;
    const readingAccountRevision = accountRevision;
    const readingChainRevision = chainRevision;
    const [accounts, walletChainId] = await Promise.all([
      activeProvider.request({ method: 'eth_accounts' }),
      activeProvider.request({ method: 'eth_chainId' }),
    ]);

    // Događaj ima prednost nad odgovorom.
    if (provider === activeProvider && accountRevision === readingAccountRevision) {
      updateAccount(accounts);
    }
    if (provider === activeProvider && chainRevision === readingChainRevision) {
      updateChain(walletChainId);
    }
  }

  function syncWallet() {
    error.value = '';
    readWallet().catch(() => {
      if (provider) error.value = 'Stanje novčanika nije dostupno. Otvori MetaMask pa pokušaj ponovno.';
    });
  }

  function handleDisconnect() {
    updateAccount([]);
    updateChain(null);
    error.value = 'Veza s mrežom je prekinuta. Otvori MetaMask pa pokušaj ponovno.';
  }

  function useProvider(candidate) {
    if (provider || typeof candidate?.request !== 'function') return;

    provider = candidate;
    isAvailable.value = true;
    provider.on('accountsChanged', updateAccount);
    provider.on('chainChanged', updateChain);
    provider.on('connect', syncWallet);
    provider.on('disconnect', handleDisconnect);
    syncWallet();
  }

  function handleAnnouncement(event) {
    if (event.detail?.info?.rdns === METAMASK_RDNS) useProvider(event.detail.provider);
  }

  onMounted(() => {
    window.addEventListener('eip6963:announceProvider', handleAnnouncement);
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    if (!provider) {
      const injected = window.ethereum;
      const legacyMetaMask = injected?.providers?.find((wallet) => wallet.isMetaMask)
        ?? (injected?.isMetaMask ? injected : null);
      useProvider(legacyMetaMask);
    }
  });

  onUnmounted(() => {
    window.removeEventListener('eip6963:announceProvider', handleAnnouncement);
    provider?.removeListener('accountsChanged', updateAccount);
    provider?.removeListener('chainChanged', updateChain);
    provider?.removeListener('connect', syncWallet);
    provider?.removeListener('disconnect', handleDisconnect);
    provider = null;
  });

  async function connectWallet() {
    if (!provider || pendingAction.value) return;

    pendingAction.value = 'connect';
    error.value = '';
    try {
      await provider.request({ method: 'eth_requestAccounts' });
      if (provider) await readWallet();
    } catch (requestError) {
      error.value = walletErrorMessage(requestError, 'connect');
    } finally {
      pendingAction.value = null;
    }
  }

  async function switchToSepolia() {
    if (!provider || !canSwitch.value || pendingAction.value) return;

    pendingAction.value = 'switch';
    error.value = '';
    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: `0x${SEPOLIA_CHAIN_ID.toString(16)}` }],
      });
      if (provider) await readWallet();
    } catch (requestError) {
      error.value = walletErrorMessage(requestError, 'switch');
    } finally {
      pendingAction.value = null;
    }
  }

  async function sendEth(to, valueWei) {
    const from = account.value;
    const activeProvider = provider;
    if (!activeProvider || !from || !isSepolia.value || pendingAction.value) {
      throw new Error('Najprije spoji MetaMask na Sepoliju.');
    }
    if (!ETH_ADDRESS.test(to) || valueWei <= 0n) {
      throw new Error('Provjeri adresu primatelja i iznos.');
    }

    pendingAction.value = 'send';
    try {
      const currentAccounts = await activeProvider.request({ method: 'eth_accounts' });
      const currentChain = await activeProvider.request({ method: 'eth_chainId' });
      // Provjeri kontekst neposredno prije slanja.
      if (Number(currentChain) !== SEPOLIA_CHAIN_ID || !isSepolia.value ||
        account.value !== from || currentAccounts[0]?.toLowerCase() !== from.toLowerCase()) {
        throw new Error('Račun ili mreža se promijenila. Provjeri MetaMask pa pokušaj ponovno.');
      }

      const hash = await activeProvider.request({
        method: 'eth_sendTransaction',
        params: [{ from, to, value: `0x${valueWei.toString(16)}` }],
      });
      if (!TRANSACTION_HASH.test(hash)) throw new Error('MetaMask nije vratio hash. Provjeri aktivnost prije ponovnog slanja.');

      return {
        hash: hash.toLowerCase(),
        from,
        to,
        value: String(valueWei),
        timestamp: new Date().toISOString(),
        status: 'pending',
      };
    } finally {
      pendingAction.value = null;
    }
  }

  async function getSepoliaReceipt(hash) {
    if (!provider || !isSepolia.value) return null;

    const activeProvider = provider;
    const previousChainRevision = chainRevision;
    const currentChain = await activeProvider.request({ method: 'eth_chainId' });
    if (Number(currentChain) !== SEPOLIA_CHAIN_ID || previousChainRevision !== chainRevision) return null;

    const receipt = await activeProvider.request({ method: 'eth_getTransactionReceipt', params: [hash] });
    return previousChainRevision === chainRevision ? receipt : null;
  }

  return {
    isAvailable, account, chainId, pendingAction, error, isSepolia, canSwitch,
    balanceWei, balanceError, isLoadingBalance, connectWallet, switchToSepolia, refreshBalance,
    sendEth, getSepoliaReceipt,
  };
}

function walletErrorMessage(error, action) {
  if (error?.code === 4001) {
    return action === 'connect' ? 'Spajanje je odbijeno.' : 'Prebacivanje na Sepoliju je odbijeno.';
  }
  if (error?.code === -32002) return 'Zahtjev je već otvoren. Provjeri proširenje MetaMask.';
  if (error?.code === 4902 && action === 'switch') {
    return 'Sepolia nije dostupna u MetaMasku. Uključi prikaz testnih mreža pa pokušaj ponovno.';
  }
  return action === 'connect'
    ? 'Spajanje nije uspjelo. Otvori MetaMask pa pokušaj ponovno.'
    : 'Prebacivanje na Sepoliju nije uspjelo. Provjeri mrežu u MetaMasku pa pokušaj ponovno.';
}
