/** Move forward in form order, wrapping when the last gap has been visited. */
export function nextGap(gaps: number[], after: number): number | undefined {
  return gaps.find(index => index > after) ?? gaps[0];
}

export function setupReviewNavigation(form: HTMLFormElement) {
  const inputs = Array.from(form.querySelectorAll('input'));
  const next = form.querySelector<HTMLButtonElement>('#next-gap')!;
  const count = next.querySelector('span')!;
  let cursor = -1;
  let gaps: number[] = [];

  function refresh() {
    gaps = [];
    inputs.forEach((input, index) => {
      const empty = !input.value.trim();
      const label = input.closest('label')!;
      label.classList.toggle('missing', empty);
      label.querySelector<HTMLElement>('.missing-label')!.hidden = !empty;
      if (empty) gaps.push(index);
    });
    count.textContent = String(gaps.length);
    next.disabled = gaps.length === 0;
  }

  form.addEventListener('focusin', event => {
    if (event.target instanceof HTMLInputElement) cursor = inputs.indexOf(event.target);
  });
  form.addEventListener('input', refresh);
  next.addEventListener('click', () => {
    const index = nextGap(gaps, cursor);
    if (index === undefined) return;
    const input = inputs[index];
    input.focus({ preventScroll: true });
    input.scrollIntoView({ block: 'center' });
  });
  refresh();
  return refresh;
}
