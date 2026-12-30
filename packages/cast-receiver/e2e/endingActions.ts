import { mountEndingActions } from '@video/endingActions';

const host = document.body;
const update = mountEndingActions(host, true);

update(12, {
  start: 10,
  end: 20,
  skip: (end) => { host.dataset['seek'] = String(end); },
  next: () => { host.dataset['advanced'] = 'true'; },
});
