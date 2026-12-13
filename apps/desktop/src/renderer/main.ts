// Minimal renderer shell entry point for @viewsesh/desktop (Wave 5F-1; UI screens arrive in Wave 5F-3/5F-4).
// Uses React.createElement with zero HTML sinks (REQ-SEC-011) and zero node:sqlite imports (REQ-STO-006).
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';

/** Mounts the minimal desktop shell landmark into `container` without HTML sinks (REQ-SEC-011, REQ-STO-006). @pre `container` is a DOM element. @post Renders an accessible main shell heading via React element creation. @undefinedBehaviour None. */
export function mountDesktopShell(container: HTMLElement): void {
  createRoot(container).render(createElement('main', { 'aria-label': 'viewsesh' }, createElement('h1', null, 'viewsesh')));
}

if (typeof document !== 'undefined') {
  const root = document.getElementById('root');
  if (root) mountDesktopShell(root);
}
