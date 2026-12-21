import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { installMatchMediaMock, resetMatchMedia } from './matchMedia';

installMatchMediaMock();

// jsdom no implementa el scroll; lo sustituimos por un no-op silencioso.
window.scrollTo = () => undefined;

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  window.location.hash = '';
  resetMatchMedia();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.colorScheme = '';
});
