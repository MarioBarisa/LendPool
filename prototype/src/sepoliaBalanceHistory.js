import { ETH_ADDRESS, ROUTESCAN_SEPOLIA_API, SEPOLIA_CHAIN_ID } from './sepolia.js';

const ARCHIVE_RPC = 'https://sepolia.gateway.tenderly.co';
const SAMPLE_INTERVALS = { 7: 1, 14: 2, 30: 5, 90: 15 };
export const BALANCE_HISTORY_RANGES = Object.keys(SAMPLE_INTERVALS).map(Number);
const blockNumbers = new Map();
const archivedBalances = new Map();
let nextBlockRequestAt = 0;

export function fetchSepoliaBalanceHistory(address, days, signal) {
  const interval = SAMPLE_INTERVALS[days];
  if (!interval) throw new Error('Invalid Sepolia history range');
  return balancesOn(address, sampleDates(days, interval), signal);
}

export async function fetchSepoliaMonthlyStart(address, signal) {
  const [start] = await balancesOn(address, sampleDates(30, 30), signal);
  return start;
}

function sampleDates(days, interval) {
  const dates = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let offset = days; offset >= interval; offset -= interval) {
    const date = new Date(today);
    date.setDate(date.getDate() - offset);
    dates.push(date);
  }
  return dates;
}

async function balancesOn(address, dates, signal) {
  if (!ETH_ADDRESS.test(address)) throw new Error('Invalid Sepolia address');

  const wallet = address.toLowerCase();
  const points = [];
  for (const date of dates) {
    points.push({ timestamp: date.getTime(), block: await blockAt(date, signal) });
  }

  const missing = [...new Set(points.map(({ block }) => block))]
    .filter((block) => !archivedBalances.has(`${wallet}:${block}`));
  if (missing.length) {
    const balances = await readArchive(wallet, missing, signal);
    missing.forEach((block, index) => archivedBalances.set(`${wallet}:${block}`, balances[index]));
  }

  return points.map(({ timestamp, block }) => ({
    timestamp,
    balance: archivedBalances.get(`${wallet}:${block}`),
  }));
}

async function readArchive(address, blocks, signal) {
  const response = await fetch(ARCHIVE_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: requestSignal(signal),
    body: JSON.stringify([
      { jsonrpc: '2.0', id: 0, method: 'eth_chainId', params: [] },
      ...blocks.map((block, index) => ({
        jsonrpc: '2.0',
        id: index + 1,
        method: 'eth_getBalance',
        params: [address, block],
      })),
    ]),
  });
  if (!response.ok) throw new Error('Sepolia archive unavailable');

  const replies = new Map((await response.json()).map(({ id, result }) => [id, result]));
  if (Number(replies.get(0)) !== SEPOLIA_CHAIN_ID) throw new Error('Unexpected archive network');

  return blocks.map((_, index) => {
    const value = replies.get(index + 1);
    if (typeof value !== 'string' || !/^0x[0-9a-f]+$/i.test(value)) throw new Error('Missing archived balance');
    return BigInt(value);
  });
}

async function blockAt(date, signal) {
  const timestamp = Math.floor(date.getTime() / 1000);
  if (blockNumbers.has(timestamp)) return blockNumbers.get(timestamp);

  const url = new URL(`${ROUTESCAN_SEPOLIA_API}/etherscan/api`);
  url.search = new URLSearchParams({ module: 'block', action: 'getblocknobytime', timestamp, closest: 'before' });

  await waitForBlockRequest(signal);
  if (blockNumbers.has(timestamp)) return blockNumbers.get(timestamp);
  let response = await fetch(url, { signal: requestSignal(signal) });
  if (response.status === 429) {
    nextBlockRequestAt = Date.now() + 1_200;
    await waitForBlockRequest(signal);
    response = await fetch(url, { signal: requestSignal(signal) });
  }
  if (!response.ok) throw new Error('Sepolia block lookup failed');

  const { status, result } = await response.json();
  if (status !== '1' || typeof result !== 'string' || !/^\d+$/.test(result)) {
    throw new Error('Invalid Sepolia block');
  }
  const block = `0x${BigInt(result).toString(16)}`;
  blockNumbers.set(timestamp, block);
  return block;
}

async function waitForBlockRequest(signal) {
  while (Date.now() < nextBlockRequestAt) {
    signal.throwIfAborted();
    await new Promise((resolve) => setTimeout(resolve, nextBlockRequestAt - Date.now()));
  }
  signal.throwIfAborted();
  nextBlockRequestAt = Date.now() + 600;
}

function requestSignal(signal) {
  return AbortSignal.any([signal, AbortSignal.timeout(10_000)]);
}
