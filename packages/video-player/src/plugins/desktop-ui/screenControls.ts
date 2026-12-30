import type { DesktopUiInternals } from './internals';
import { mountEndingActions, screenButton } from './endingActions';

const BACK_KEYS = new Set(['Escape', 'BrowserBack', 'GoBack', 'Backspace']);
const LOCKED_INPUTS = [
  'pointerdown',
  'pointerup',
  'pointermove',
  'touchstart',
  'touchend',
  'touchmove',
  'mousedown',
  'mouseup',
  'click',
  'dblclick',
  'contextmenu',
];

function consume(event: Event): void {
  if (event.cancelable) {
    event.preventDefault();
  }

  event.stopImmediatePropagation();
}

function wireTrailer(ui: DesktopUiInternals): void {
  const close = ui.topBarRefs.closeBtn;
  const opener = document.activeElement;
  const dialog = ui.player.container.closest('dialog');

  const restore = (): void => {
    if (dialog?.open) {
      dialog.close();
    }

    if (opener instanceof HTMLElement && !dialog?.contains(opener)) {
      opener.focus({ preventScroll: true });
    }
  };

  const dismiss = (event: Event): void => {
    if (!(event instanceof KeyboardEvent)) return;

    if (ui._menuControlState.menuOpen || ui._shortcutsVisible) return;

    const activate = event.target === close && event.key === 'Enter';

    if (!activate && !BACK_KEYS.has(event.key)) return;

    consume(event);

    if (!event.repeat) {
      close.click();
    }
  };

  close.hidden = false;
  ui.on('close', restore);
  ui.listen(ui.player.container, 'keydown', dismiss, { capture: true });
  close.focus({ preventScroll: true });
}

function wireLock(ui: DesktopUiInternals): void {
  const lock = screenButton(ui.topBarRefs.bar, 'touch-lock', ui.t('menu.lock'));
  let locked = false;

  const block = (event: Event): void => {
    if (!locked || event.target === lock) return;

    consume(event);
  };

  const toggle = (): void => {
    locked = !locked;

    lock.textContent = ui.t(locked
      ? 'menu.unlock'
      : 'menu.lock');

    lock.setAttribute('aria-pressed', String(locked));
    ui.overlayRoot.classList.toggle('touch-locked', locked);

    if (locked) {
      ui.closeAllMenus();
      lock.focus({ preventScroll: true });
    }
  };

  lock.setAttribute('aria-pressed', 'false');
  ui.listen(lock, 'click', toggle);

  for (const name of LOCKED_INPUTS) {
    ui.listen(ui.player.container, name, block, {
      capture: true,
      passive: false,
    });
  }
}

function wireCredits(ui: DesktopUiInternals): void {
  const { player } = ui;
  const labels = {
    skipCredits: ui.t('menu.skipCredits'),
    nextEpisode: ui.t('menu.nextEpisode'),
  };
  const remote = ui.opts.formFactor === 'tv';
  const update = mountEndingActions(ui.overlayRoot, remote, labels, ui.listen.bind(ui));

  const skip = (end: number): void => { void player.time(end); };
  const next = (): void => { void player.next(); };

  const refresh = (): void => {
    const credits = ui.opts.credits?.();

    if (!credits)
      return update(player.time());

    update(player.time(), {
      ...credits,
      skip,
      ...(player.peekNext()
        ? { next }
        : {}),
    });
  };

  for (const name of ['time', 'seeked', 'chapters', 'item', 'queue']) {
    ui.on(name, refresh);
  }

  refresh();
}

function hasTouch(ui: DesktopUiInternals): boolean {
  const form = ui.opts?.formFactor;

  if (form)
    return form === 'phone' || form === 'tablet';

  return navigator.maxTouchPoints > 0;
}

export function wireScreenControls(ui: DesktopUiInternals): void {
  const dismissMenu = (event: Event): void => {
    if (!ui._menuControlState.menuOpen) return;

    const target = event.target;

    if (!(target instanceof Element)) return;

    if (ui.menus.frame.contains(target)) return;

    const button = target.closest('button');
    const togglesPlayback = button === ui.centerBtn || button === ui.playBtn;

    if (button && !togglesPlayback) return;

    consume(event);
    ui.closeAllMenus();
  };

  ui.listen(ui.player.container, 'click', dismissMenu, { capture: true });

  if (ui.opts?.kind === 'trailer') {
    wireTrailer(ui);
  }

  if (ui.opts?.touchLock ?? hasTouch(ui)) {
    wireLock(ui);
  }

  if (ui.opts?.credits && ui.opts.kind !== 'share') {
    wireCredits(ui);
  }
}
