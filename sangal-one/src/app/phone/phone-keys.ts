import type { PhoneScreen } from '../../ui/phone/phone-screen';

export const PHONE_KEY = { code: 'KeyC', label: 'C' } as const;

/** C takes the phone out and puts it away. While it is open, arrow keys, Enter and Backspace belong to it. */
export function handlePhoneKeys(screen: PhoneScreen, isPaused: () => boolean): void {
  const actions: Partial<Record<string, () => void>> = {
    ArrowUp: () => {
      screen.select(-1);
    },
    ArrowLeft: () => {
      screen.select(-1);
    },
    ArrowDown: () => {
      screen.select(1);
    },
    ArrowRight: () => {
      screen.select(1);
    },
    Enter: () => {
      screen.confirm();
    },
    Backspace: () => {
      screen.back();
    },
    Escape: () => {
      screen.back();
    },
  };
  window.addEventListener(
    'keydown',
    (event) => {
      if (isPaused() || event.ctrlKey || event.metaKey) return;
      const isPhoneKey = event.code === PHONE_KEY.code;
      const action = isPhoneKey
        ? () => {
            screen.toggle();
          }
        : screen.isOpen && actions[event.code];
      if (!action) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat || !isPhoneKey) action();
    },
    true,
  );
}
