import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

function isBrowserExtensionNoise(message?: string, filename?: string, stack?: string): boolean {
  const combined = `${filename || ''} ${stack || ''}`;
  const fromExtension =
    combined.includes('chrome-extension://') ||
    combined.includes('moz-extension://') ||
    combined.includes('safari-extension://');
  if (fromExtension) return true;
  if (typeof message === 'string' && message.includes('Failed to connect to MetaMask')) return true;
  return false;
}

if (typeof window !== 'undefined') {
  window.addEventListener(
    'error',
    (event) => {
      const stack = event.error instanceof Error ? event.error.stack : undefined;
      if (isBrowserExtensionNoise(event.message, event.filename, stack)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );

  window.addEventListener(
    'unhandledrejection',
    (event) => {
      const reason = event.reason;
      const message =
        reason instanceof Error ? reason.message : typeof reason === 'string' ? reason : '';
      const stack = reason instanceof Error ? reason.stack : '';
      if (isBrowserExtensionNoise(message, undefined, stack)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true
  );
}

createRoot(document.getElementById('root')!).render(<App />);

