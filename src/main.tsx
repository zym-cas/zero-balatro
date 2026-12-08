import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'katex/dist/katex.min.css';
import './styles/theme.css';
import App from './App';
import { gameStore } from './game/store';
import { zymClient } from './engine/workerClient';

const container = document.getElementById('root');
if (!container) throw new Error('#root is missing');

// Deterministic end-to-end smoke-test seam. Inert unless the URL opts in.
if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')) {
  (window as unknown as Record<string, unknown>).__ZB__ = { store: gameStore, client: zymClient };
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
