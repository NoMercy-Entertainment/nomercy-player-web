import english from './i18n/en';

export interface Credits {
  start: number;
  end: number;
  skip: (end: number) => void;
  next?: () => void;
}

export interface EndingLabels {
  skipCredits: string;
  nextEpisode: string;
}

const DEFAULT_LABELS: EndingLabels = {
  skipCredits: english['plugin.desktop-ui.menu.skipCredits'],
  nextEpisode: english['plugin.desktop-ui.menu.nextEpisode'],
};

export function screenButton(parent: HTMLElement, id: string, label: string): HTMLButtonElement {
  const button = document.createElement('button');

  button.id = id;
  button.type = 'button';
  button.className = 'screen-action';
  button.textContent = label;
  parent.append(button);

  return button;
}

function navigate(event: Event, skip: HTMLButtonElement, next: HTMLButtonElement): void {
  if (!(event instanceof KeyboardEvent)) return;

  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;

  event.preventDefault();
  event.stopPropagation();
  const target = event.key === 'ArrowLeft'
    ? skip
    : next;

  if (!target.hidden) {
    target.focus();
  }
}

type Listen = (target: HTMLElement, name: string, handler: EventListener) => void;

function listenOnRow(target: HTMLElement, name: string, handler: EventListener): void {
  target.addEventListener(name, handler);
}

export function mountEndingActions(
  parent: HTMLElement,
  remote: boolean,
  labels: EndingLabels = DEFAULT_LABELS,
  listen: Listen = listenOnRow,
): (time: number, credits?: Credits) => void {
  const row = document.createElement('div');

  row.className = 'ending-actions';
  parent.append(row);
  const skip = screenButton(row, 'skip-credits', labels.skipCredits);
  const next = screenButton(row, 'next-episode', labels.nextEpisode);
  let active: Credits | undefined;

  const skipToEnd = (): void => {
    if (active) {
      active.skip(active.end);
    }
  };

  const advance = (): void => { active?.next?.(); };

  const move = (event: Event): void => navigate(event, skip, next);

  listen(skip, 'click', skipToEnd);
  listen(next, 'click', advance);
  listen(row, 'keydown', move);
  skip.hidden = true;
  next.hidden = true;

  return (time, credits) => {
    const opening = skip.hidden;

    active = credits && time >= credits.start && time < credits.end
      ? credits
      : undefined;

    skip.hidden = !active;
    next.hidden = !active?.next;

    if (remote && opening && active) {
      skip.focus();
    }
  };
}
