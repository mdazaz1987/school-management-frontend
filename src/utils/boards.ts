import { Board } from '../types';

/** The same as Board of the backend, which knows the subjects of each. */
export const BOARDS: { value: Board; label: string }[] = [
  { value: 'CBSE', label: 'CBSE' },
  { value: 'BSEB', label: 'Bihar Board (BSEB)' },
];
