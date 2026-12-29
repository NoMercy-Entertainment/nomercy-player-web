export const modifierSeeks = [
  {
    modifier: 'Shift',
    seconds: 3,
  },
  {
    modifier: 'Alt',
    seconds: 10,
  },
  {
    modifier: 'Ctrl',
    seconds: 60,
  },
] as const;

export const quickSeeks = [
  {
    key: '3',
    remote: 'ColorF0Red',
    seconds: 30,
  },
  {
    key: '6',
    remote: 'ColorF1Green',
    seconds: 60,
  },
  {
    key: '9',
    remote: 'ColorF2Yellow',
    seconds: 90,
  },
  {
    key: '1',
    remote: 'ColorF3Blue',
    seconds: 120,
  },
] as const;
