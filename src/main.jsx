import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// Activate non-render-blocking Google Fonts stylesheet without inline scripts (CSP-safe)
document.querySelectorAll('link[data-async-fonts="true"]').forEach((link) => {
  link.media = 'all';
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
