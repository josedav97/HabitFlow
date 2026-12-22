import '@fontsource-variable/inter';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { initPwaInstallCapture } from '@/features/pwa/pwaInstall';
import { registerServiceWorker } from '@/features/pwa/registerServiceWorker';
import './index.css';

initPwaInstallCapture();
void registerServiceWorker();

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento #root en el documento.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
