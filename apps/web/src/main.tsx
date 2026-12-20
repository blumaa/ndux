import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

/* Order matters: tokens declare, brand re-points, components read, app overrides. Do not sort. */
import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource-variable/nunito-sans/wght.css';
import '@mond-design-system/tokens/styles.css';
import './tokens/brand-wildcrocus.css';
import '@mond-design-system/react/styles.css';
import './tokens/layout.css';
import './global.css';

import { App } from './app/App';

const container = document.getElementById('root');
if (!container) throw new Error('#root is missing from index.html');

// Static <title>/description serve no-JS crawlers. React 19 <Seo> renders its own; drop these so head holds one of each.
document.head.querySelectorAll('[data-static]').forEach((node) => node.remove());

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
