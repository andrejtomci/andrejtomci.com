export function enhanceCopy(button: HTMLButtonElement): void {
  const label = button.textContent ?? '';
  let timer: ReturnType<typeof setTimeout> | undefined;
  // An always-present live region next to the button; a button's own text changes are announced unreliably.
  const status = button.parentElement?.querySelector<HTMLElement>('[data-copy-status]');
  const flash = (text: string, spoken: string) => {
    button.textContent = text;
    if (status) status.textContent = spoken;
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = label;
      if (status) status.textContent = '';
    }, 1600);
  };
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(button.dataset.copy ?? '');
      flash('Copied', 'Email address copied');
    } catch {
      const target = button.previousElementSibling;
      if (target) {
        const range = document.createRange();
        range.selectNodeContents(target);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
      flash('Press Ctrl+C', 'Address selected, press Ctrl+C to copy');
    }
  });
}
