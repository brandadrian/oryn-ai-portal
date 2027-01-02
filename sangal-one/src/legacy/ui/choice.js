// SANGAL ONE · Question to the player with a few answers, by key and by touch. Does not block the controls

export function createChoice({ label, options, onPick }) {
  const box = document.createElement('div');
  box.className = 'questionButtons';
  box.hidden = true;
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', label);

  for (const option of options) {
    const button = document.createElement('button');
    const keyHint = document.createElement('kbd');
    keyHint.textContent = option.key;
    button.append(keyHint, option.text);
    button.tabIndex = -1;
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      onPick(option.id);
    });
    box.append(button);
  }
  document.body.append(box);

  // While the question is open its keys belong to it alone
  addEventListener(
    'keydown',
    (event) => {
      const option = !box.hidden && options.find((o) => event.code === 'Key' + o.key);
      if (!option) return;
      event.stopImmediatePropagation();
      if (!event.repeat) onPick(option.id);
    },
    true,
  );

  return {
    get open() {
      return !box.hidden;
    },
    set open(open) {
      box.hidden = !open;
    },
  };
}
export function setup() {}
