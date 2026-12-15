// Nabd (نبض = pulse): one ECG trace. A small P-wave bump and the dips below the baseline make it read as a
// heartbeat first; the QRS spike is split into two pointed ears with the top of a head between them.
export const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="var(--mk-tile,#0f5a46)" />
  <path d="M8 38H13.5Q16.5 31 19.5 38H22.5L24.5 43L28 23.5L31 30.5H33L36 23.5L39.5 44L41.5 38H56" fill="none" stroke="var(--mk-ink,#fff6e6)" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;
