import dayjs from 'dayjs';

const usd = (digits) => new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: digits,
  maximumFractionDigits: digits,
});
const usdCompact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
});

export function formatPrice(value) {
  const abs = Math.abs(value);
  return usd(abs >= 1 || abs === 0 ? 2 : 4).format(value);
}

export const formatCompact = (value) => usdCompact.format(value);

export function formatPercent(value) {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function formatSignedUsd(value) {
  const sign = value > 0 ? '+' : value < 0 ? '-' : '';
  return `${sign}${formatPrice(Math.abs(value))}`;
}

export function formatAmount(value, symbol) {
  const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 }).format(value);
  return symbol ? `${amount} ${symbol}` : amount;
}

export const trendOf = (value) => (value < 0 ? 'negative' : 'positive');

export function formatDate(value) {
  const date = dayjs(value);
  const today = dayjs();
  if (date.isSame(today, 'day')) {
    return `Today, ${date.format('HH:mm')}`;
  }
  if (date.isSame(today.subtract(1, 'day'), 'day')) {
    return `Yesterday, ${date.format('HH:mm')}`;
  }
  return date.format('D MMM YYYY');
}
