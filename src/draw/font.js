// Шрифт игры — из системы, без загрузки. Весь текст ставит размер только через setFont.
export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
export const MIN_TEXT = 11; // мельче на экране не бывает: требование портала

export function setFont(ctx, weight, size) {
  ctx.font = `${weight} ${Math.max(MIN_TEXT, Math.round(size))}px ${FONT}`;
}
