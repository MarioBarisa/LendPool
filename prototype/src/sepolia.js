export const SEPOLIA_CHAIN_ID = 11155111;
export const SEPOLIA_EXPLORER = 'https://sepolia.etherscan.io';
export const ROUTESCAN_SEPOLIA_API = `https://api.routescan.io/v2/network/testnet/evm/${SEPOLIA_CHAIN_ID}`;
export const ETH_ADDRESS = /^0x[0-9a-f]{40}$/i;
export const TRANSACTION_HASH = /^0x[0-9a-f]{64}$/i;

const WEI_PER_ETH = 10n ** 18n;

export function parseEth(value) {
  const input = value.trim();
  if (!/^(?:[0-9]+(?:[.,][0-9]{0,18})?|[.,][0-9]{1,18})$/.test(input)) return null;

  const [whole, fraction = ''] = input.replace(',', '.').split('.');
  return BigInt(whole || '0') * WEI_PER_ETH + BigInt(fraction.padEnd(18, '0'));
}

export function formatEth(wei) {
  const whole = wei / WEI_PER_ETH;
  const fraction = String(wei % WEI_PER_ETH).padStart(18, '0').replace(/0+$/, '');
  return fraction ? `${whole},${fraction}` : String(whole);
}

export function formatBalance(wei) {
  const precision = 10n ** 10n;
  const roundingUnit = WEI_PER_ETH / precision;
  const rounded = (wei + roundingUnit / 2n) / roundingUnit;
  const fraction = String(rounded % precision).padStart(10, '0');
  return `${rounded / precision},${fraction}`;
}
