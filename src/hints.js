// On-screen text is written once, with keyboard tags such as "[J]" or "[K/X]". Players on a
// touch screen have no keys, so for them the tags are taken out and the few phrases that are
// about pressing something are reworded.

export const isTouchMode = () => document.body.classList.contains('touch-mode');

export function hintText(text) {
  if (typeof text !== 'string' || !isTouchMode()) return text;
  return text
    .replace(/\s*\(or press \[[^\]]+\]\)/gi, '')
    .replace(/Press \[E\] or tap Evolve/gi, 'Tap Evolve')
    .replace(/Press \[E\] to Upgrade/gi, 'Tap Evolve to upgrade')
    .replace(/\(\[R\] resets crates\)/g, '(↺ resets crates)')
    .replace(/\[(?:[A-Z]|Space|Shift)(?:\/(?:[A-Z]|Shift))*\]\s*/g, '')
    .replace(/\s+([!,.:)])/g, '$1')
    .replace(/!{2,}/g, '!')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
