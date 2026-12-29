<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { formatBalance } from '../sepolia.js';

const props = defineProps({
  points: { type: Array, required: true },
});
const canvas = ref(null);
const coordinates = shallowRef([]);
const selectedIndex = ref(null);
const hoveredIndex = ref(null);
const focusPreview = ref(false);
const dayFormat = new Intl.DateTimeFormat('hr-HR', { day: 'numeric', month: 'numeric' });
const dateFormat = new Intl.DateTimeFormat('hr-HR', { dateStyle: 'medium' });
const timeFormat = new Intl.DateTimeFormat('hr-HR', { timeStyle: 'short' });
let resizeObserver;
let themeObserver;

const lastIndex = computed(() => props.points.length - 1);
const activeIndex = computed(() => hoveredIndex.value ?? selectedIndex.value ?? (focusPreview.value ? lastIndex.value : null));
const valueIndex = computed(() => activeIndex.value ?? lastIndex.value);
const point = computed(() => props.points[valueIndex.value]);
const pointDate = computed(() => point.value.latest
  ? `Sada · ${timeFormat.format(point.value.timestamp)}`
  : dateFormat.format(point.value.timestamp));
const pointBalance = computed(() => formatBalance(point.value.balance));

function nearestPoint(event) {
  const x = event.clientX - event.currentTarget.getBoundingClientRect().left;
  return coordinates.value.reduce((nearest, point, index, positions) =>
    Math.abs(point.x - x) < Math.abs(positions[nearest].x - x) ? index : nearest, 0);
}

function previewPoint(event) {
  if (event.pointerType !== 'touch' && coordinates.value.length) hoveredIndex.value = nearestPoint(event);
}

function selectPoint(event) {
  if (!coordinates.value.length) return;
  selectedIndex.value = nearestPoint(event);
  hoveredIndex.value = null;
}

function dismissPreview(event) {
  if (event.key !== 'Escape') return;
  selectedIndex.value = null;
  hoveredIndex.value = null;
  focusPreview.value = false;
}

function navigatePoints(event) {
  let index = valueIndex.value;
  switch (event.key) {
    case 'ArrowLeft':
    case 'ArrowDown':
      index--;
      break;
    case 'ArrowRight':
    case 'ArrowUp':
      index++;
      break;
    case 'Home':
      index = 0;
      break;
    case 'End':
      index = lastIndex.value;
      break;
    default:
      return;
  }
  event.preventDefault();
  hoveredIndex.value = null;
  selectedIndex.value = Math.max(0, Math.min(lastIndex.value, index));
}

function draw() {
  const element = canvas.value;
  const context = element?.getContext('2d');
  if (!context || props.points.length < 2) return;

  const width = element.clientWidth;
  const height = element.clientHeight;
  if (!width || !height) return;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  element.width = Math.round(width * pixelRatio);
  element.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const styles = getComputedStyle(element);
  const lineColor = styles.color;
  const textColor = styles.getPropertyValue('--bs-secondary-color').trim();
  const gridColor = styles.getPropertyValue('--bs-border-color').trim();
  const values = props.points.map((point) => Number(point.balance) / 1e18);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const padding = (max - min) * .12 || Math.max(max * .025, 1e-10);
  const floor = Math.max(0, min - padding);
  const ceiling = max + padding;
  const spread = ceiling - floor;
  const decimals = Math.min(10, Math.max(0, Math.ceil(-Math.log10(spread / 3)) + 1));
  const numberFormat = new Intl.NumberFormat('hr-HR', {
    maximumFractionDigits: decimals,
    notation: ceiling >= 10_000 ? 'compact' : 'standard',
  });
  const ticks = Array.from({ length: 4 }, (_, index) => ceiling - spread * index / 3);

  context.font = `12px ${styles.fontFamily}`;
  const left = Math.max(...ticks.map((value) => context.measureText(numberFormat.format(value)).width)) + 12;
  const right = width - 8;
  const top = 10;
  const bottom = height - 23;
  const start = props.points[0].timestamp;
  const duration = props.points.at(-1).timestamp - start;
  if (right <= left || duration <= 0) return;

  const positions = props.points.map((point, index) => ({
    x: left + (point.timestamp - start) / duration * (right - left),
    y: bottom - (values[index] - floor) / spread * (bottom - top),
  }));
  coordinates.value = positions;
  context.textBaseline = 'middle';
  context.textAlign = 'right';
  context.fillStyle = textColor;
  context.strokeStyle = gridColor;
  context.setLineDash([4, 5]);

  ticks.forEach((value, index) => {
    const y = top + (bottom - top) * index / 3;
    context.fillText(numberFormat.format(value), left - 8, y);
    context.beginPath();
    context.moveTo(left, y);
    context.lineTo(right, y);
    context.stroke();
  });

  const first = positions[0];
  const last = positions.at(-1);
  context.setLineDash([]);
  const fill = context.createLinearGradient(0, top, 0, bottom);
  fill.addColorStop(0, lineColor);
  fill.addColorStop(1, styles.getPropertyValue('--bs-body-bg').trim());
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(first.x, bottom);
  positions.forEach(({ x, y }) => context.lineTo(x, y));
  context.lineTo(last.x, bottom);
  context.closePath();
  context.globalAlpha = .2;
  context.fill();
  context.globalAlpha = 1;

  const highlighted = positions[activeIndex.value];
  if (highlighted) {
    context.save();
    context.strokeStyle = lineColor;
    context.globalAlpha = .65;
    context.setLineDash([4, 3]);
    context.beginPath();
    context.moveTo(highlighted.x, top);
    context.lineTo(highlighted.x, bottom);
    context.stroke();
    context.restore();
  }

  context.strokeStyle = lineColor;
  context.lineWidth = 2.75;
  context.lineJoin = 'round';
  context.beginPath();
  context.moveTo(first.x, first.y);
  positions.slice(1).forEach(({ x, y }) => context.lineTo(x, y));
  context.stroke();

  context.fillStyle = lineColor;
  positions.forEach(({ x, y }, index) => {
    context.beginPath();
    context.arc(x, y, index === activeIndex.value ? 6 : index === lastIndex.value ? 4 : 2.5, 0, 2 * Math.PI);
    context.fill();
  });

  const middle = Math.floor(positions.length / 2);
  context.fillStyle = textColor;
  context.textAlign = 'left';
  context.fillText(dayFormat.format(start), first.x, bottom + 15);
  context.textAlign = 'center';
  context.fillText(dayFormat.format(props.points[middle].timestamp), positions[middle].x, bottom + 15);
  context.textAlign = 'right';
  context.fillText(dayFormat.format(props.points.at(-1).timestamp), last.x, bottom + 15);
}

watch([() => props.points, activeIndex], draw, { flush: 'post' });

onMounted(() => {
  window.addEventListener('keydown', dismissPreview);
  resizeObserver = new ResizeObserver(draw);
  resizeObserver.observe(canvas.value);
  themeObserver = new MutationObserver(draw);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-bs-theme', 'data-accent'],
  });
  draw();
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', dismissPreview);
  resizeObserver?.disconnect();
  themeObserver?.disconnect();
});
</script>

<template>
  <div @pointerleave="hoveredIndex = null">
    <div class="wallet-plot-readout d-flex flex-wrap align-items-center gap-2 small mb-2" aria-hidden="true">
      <div class="wallet-plot-value d-flex flex-wrap gap-2">
        <span class="text-body-secondary">{{ pointDate }}</span>
        <span class="fw-semibold text-break">{{ pointBalance }} ETH</span>
      </div>

    </div>
    <span id="balance-plot-instructions" class="visually-hidden">
      Tipkama sa strelicama odaberi datum. Home i End vode na početak i kraj raspona.
    </span>
    <div class="position-relative">
      <canvas
        ref="canvas"
        class="wallet-plot d-block w-100"
        role="img"
        aria-label="Linijski graf salda testnog ETH-a na Sepoliji"
      ></canvas>
      <div
        class="wallet-plot-control position-absolute top-0 start-0 w-100 h-100 focus-ring rounded"
        role="slider"
        tabindex="0"
        aria-label="Datum na grafu salda"
        aria-describedby="balance-plot-instructions"
        aria-valuemin="1"
        :aria-valuemax="points.length"
        :aria-valuenow="valueIndex + 1"
        :aria-valuetext="`${pointDate}, ${pointBalance} testni ETH`"
        @focus="focusPreview = true"
        @blur="focusPreview = false"
        @pointermove="previewPoint"
        @click="selectPoint"
        @keydown="navigatePoints"
      ></div>
    </div>
  </div>
</template>

<style scoped>
.wallet-plot {
  height: clamp(10rem, 26vw, 13rem);
  color: var(--wallet-accent);
}

[data-bs-theme='dark'] .wallet-plot { color: color-mix(in srgb, var(--wallet-accent) 60%, white); }

.wallet-plot-control {
  --bs-focus-ring-color: var(--wallet-accent);
  --bs-focus-ring-width: 2px;
  cursor: crosshair;
}

.wallet-plot-readout {
  min-block-size: 2.75rem;
}
</style>
