import type { ReactElement, ReactNode } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

function Wrapper({ children }: { children: ReactNode }) {
  return <MemoryRouter>{children}</MemoryRouter>;
}

export function renderWithRouter(ui: ReactElement, options?: Omit<RenderOptions, 'wrapper'>) {
  return render(ui, { wrapper: Wrapper, ...options });
}

export function setViewportWidth(width: number) {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  window.dispatchEvent(new Event('resize'));
}

export function setNarrowViewport(breakpoint = 768) {
  const originalWidth = window.innerWidth;
  const originalMatchMedia = window.matchMedia;

  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: breakpoint - 10,
  });

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: (query: string) => {
      const isNarrow = /max-width:\s*\d+px/.test(query);
      return {
        matches: isNarrow,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      };
    },
  });

  return () => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalWidth,
    });
    Object.defineProperty(window, 'matchMedia', { writable: true, value: originalMatchMedia });
  };
}

export async function waitForNextTick() {
  await new Promise((r) => setTimeout(r, 0));
}
