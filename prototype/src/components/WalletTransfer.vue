<script setup>
import Modal from 'bootstrap/js/dist/modal.js';
import { onBeforeUnmount, computed, nextTick, ref, watch } from 'vue';
import qrcode from 'qrcode-generator';
import { ETH_ADDRESS, SEPOLIA_CHAIN_ID, SEPOLIA_EXPLORER, parseEth } from '../sepolia.js';

const props = defineProps({
  account: { type: String, required: true },
  balanceWei: { type: BigInt, default: null },
  busy: Boolean,
  sendTransfer: { type: Function, required: true },
});

const dialog = ref(null);
const sending = ref(false);
let trigger;
function restoreFocus() { trigger?.focus(); }

async function openDialog(event, send) {
  trigger = event.currentTarget;
  sending.value = send;
  copyMessage.value = '';
  sentHash.value = '';
  await nextTick();
  if (!dialog.value) return;
  dialog.value.addEventListener('hidden.bs.modal', restoreFocus, { once: true });
  Modal.getOrCreateInstance(dialog.value).show();
  if (send) recipientField.value?.focus();
}

function closeDialog() {
  const instance = Modal.getInstance(dialog.value);
  instance?.hide();
  instance?.dispose();
}

onBeforeUnmount(closeDialog);

const recipient = ref('');
const amount = ref('');
const validated = ref(false);
const recipientField = ref(null);
const amountField = ref(null);
const sentHash = ref('');
const sendError = ref('');
const copyMessage = ref('');

const valueWei = computed(() => parseEth(amount.value));
const recipientError = computed(() => {
  const address = recipient.value.trim();
  return !ETH_ADDRESS.test(address) || /^0x0{40}$/i.test(address) ? 'Unesi valjanu Ethereum adresu primatelja.' : '';
});
const amountError = computed(() => {
  if (valueWei.value === null || valueWei.value <= 0n) return 'Unesi pozitivan iznos s najviše 18 decimala.';
  if (props.balanceWei !== null && valueWei.value >= props.balanceWei) return 'Iznos i mrežna naknada moraju stati u saldo.';
  return '';
});

const qrImage = computed(() => {
  const code = qrcode(0, 'M');
  code.addData(`ethereum:${props.account}@${SEPOLIA_CHAIN_ID}`);
  code.make();
  return code.createDataURL(4);
});

watch(() => props.account, () => {
  closeDialog();
  recipient.value = '';
  amount.value = '';
  validated.value = false;
  sentHash.value = '';
  sendError.value = '';
  copyMessage.value = '';
});

async function submitTransfer() {
  if (props.busy) return;

  validated.value = true;
  sendError.value = '';
  sentHash.value = '';
  if (recipientError.value || amountError.value) {
    await nextTick();
    (recipientError.value ? recipientField.value : amountField.value)?.focus();
    return;
  }

  const sender = props.account;
  try {
    const transaction = await props.sendTransfer(recipient.value.trim(), valueWei.value);
    if (props.account === sender) {
      sentHash.value = transaction.hash;
      recipient.value = '';
      amount.value = '';
      validated.value = false;
    }
  } catch (error) {
    if (props.account !== sender) return;
    sendError.value = error?.code === 4001 ? 'Slanje je odbijeno u MetaMasku.'
      : error?.code === -32002 ? 'Zahtjev je već otvoren u MetaMasku.'
      : error?.code != null ? 'MetaMask nije dovršio slanje. Provjeri stanje u novčaniku.'
      : error.message;
  }
}

async function copyAccount() {
  const address = props.account;
  try {
    await navigator.clipboard.writeText(address);
    if (props.account === address) copyMessage.value = 'Adresa je kopirana.';
  } catch {
    if (props.account === address) copyMessage.value = 'Kopiranje nije uspjelo. Adresu možeš kopirati ručno.';
  }
}
</script>

<template>
  <div class="transfer-actions d-flex gap-2">
    <button type="button" class="btn btn-wallet-primary" @click="openDialog($event, true)">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" focusable="false">
        <path fill-rule="evenodd" d="M8 15a.5.5 0 0 0 .5-.5V2.707l3.146 3.147a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 1 0 .708.708L7.5 2.707V14.5a.5.5 0 0 0 .5.5" />
      </svg>
      Pošalji
    </button>
    <button type="button" class="btn btn-outline-secondary" @click="openDialog($event, false)">
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" focusable="false">
        <path fill-rule="evenodd" d="M8 1a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L7.5 13.293V1.5A.5.5 0 0 1 8 1" />
      </svg>
      Primi
    </button>
  </div>
  <Teleport to="body">
    <div ref="dialog" class="modal wallet-page" tabindex="-1" aria-hidden="true" aria-labelledby="transfer-title">
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable">
        <div class="modal-content rounded-4">
          <div class="modal-header px-sm-4">
            <h2 id="transfer-title" class="modal-title fs-5">{{ sending ? 'Pošalji' : 'Primi' }} testni ETH</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Zatvori"></button>
          </div>
          <div class="modal-body p-sm-4">
            <form v-if="sending" novalidate @submit.prevent="submitTransfer">
              <div class="mb-3">
                <label for="send-recipient" class="form-label">Adresa primatelja</label>
                <input
                  id="send-recipient"
                  ref="recipientField"
                  v-model="recipient"
                  type="text"
                  class="form-control font-monospace"
                  :class="{ 'is-invalid': validated && recipientError }"
                  :aria-invalid="validated && recipientError ? 'true' : undefined"
                  :aria-describedby="validated && recipientError ? 'send-recipient-error' : undefined"
                  placeholder="0x…"
                  autocomplete="off"
                  spellcheck="false"
                  :readonly="busy"
                  required
                />
                <div v-if="validated && recipientError" id="send-recipient-error" class="invalid-feedback">{{ recipientError }}</div>
              </div>
              <div class="mb-3">
                <label for="send-amount" class="form-label">Iznos</label>
                <div class="input-group has-validation">
                  <input
                    id="send-amount"
                    ref="amountField"
                    v-model="amount"
                    type="text"
                    inputmode="decimal"
                    class="form-control"
                    :class="{ 'is-invalid': validated && amountError }"
                    :aria-invalid="validated && amountError ? 'true' : undefined"
                    :aria-describedby="validated && amountError ? 'send-amount-error send-currency' : 'send-currency'"
                    placeholder="0,00"
                    maxlength="60"
                    autocomplete="off"
                    :readonly="busy"
                    required
                  />
                  <span id="send-currency" class="input-group-text">testni ETH</span>
                  <div id="send-amount-error" class="invalid-feedback">{{ amountError }}</div>
                </div>
              </div>
              <p class="small text-body-secondary">Naknadu i podatke transakcije provjeri u MetaMasku prije potvrde.</p>
              <p v-if="sendError" class="alert alert-danger" role="alert">{{ sendError }}</p>
              <button type="submit" class="btn btn-wallet-primary rounded-3 w-100 py-2" :class="{ disabled: busy }" :aria-disabled="busy || undefined">
                {{ busy ? 'Čekam MetaMask…' : 'Pošalji putem MetaMaska' }}
              </button>
              <div role="status" :class="{ 'mt-3': sentHash }">
                <p v-if="sentHash" class="small mb-0">
                  Zahtjev je poslan na Sepoliju.
                  <a :href="`${SEPOLIA_EXPLORER}/tx/${sentHash}`" target="_blank" rel="noopener noreferrer">Prati transakciju</a>
                </p>
              </div>
            </form>
            <div v-else class="text-center">
              <p class="small text-body-secondary mb-2">Podijeli adresu ili QR za primitak testnog ETH-a na Sepoliji.</p>
              <p class="text-break font-monospace small mb-3 px-3 py-2 bg-body-tertiary border rounded-3" aria-live="polite">{{ account }}</p>
              <div class="d-flex flex-column align-items-center gap-3">
                <div class="wallet-qr border rounded-3 bg-white p-1">
                  <img :src="qrImage" class="d-block img-fluid rounded-2" alt="QR kod adrese računa za Sepoliju" />
                </div>
                <div class="d-flex flex-column align-items-center gap-2">
                  <button type="button" class="btn btn-wallet-primary rounded-3 py-2 px-4" @click="copyAccount">
                    Kopiraj adresu
                  </button>
                  <a
                    :href="`${SEPOLIA_EXPLORER}/address/${account}`"
                    class="small link-offset-2 ms-1"
                    target="_blank"
                    rel="noopener noreferrer"
                  >Prikaži na Etherscanu</a>
                  <p class="small mb-0" role="status">{{ copyMessage }}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.transfer-actions { width: 100%; }
.transfer-actions .btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;
  flex: 1;
  padding: .75rem 1rem;
  border-radius: .75rem;
  font-weight: 600;
}
.transfer-actions svg { transform: rotate(45deg); }
.wallet-qr img { image-rendering: pixelated; }
@media (min-width: 768px) {
  .transfer-actions { width: 17rem; }
}
</style>
