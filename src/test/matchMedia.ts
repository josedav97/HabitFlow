type Listener = (event: MediaQueryListEvent) => void;

interface QueryState {
  matches: boolean;
  listeners: Set<Listener>;
}

const queries = new Map<string, QueryState>();

function stateFor(query: string): QueryState {
  let state = queries.get(query);
  if (!state) {
    state = { matches: false, listeners: new Set() };
    queries.set(query, state);
  }
  return state;
}

/** Instala un `window.matchMedia` controlable para las pruebas en jsdom. */
export function installMatchMediaMock(): void {
  window.matchMedia = ((query: string) => {
    const state = stateFor(query);
    const mql = {
      get matches() {
        return state.matches;
      },
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: Listener) => {
        state.listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: Listener) => {
        state.listeners.delete(listener);
      },
      addListener: (listener: Listener) => {
        state.listeners.add(listener);
      },
      removeListener: (listener: Listener) => {
        state.listeners.delete(listener);
      },
      dispatchEvent: () => true,
    };
    return mql as unknown as MediaQueryList;
  }) as typeof window.matchMedia;
}

/** Cambia el resultado de una media query y notifica a sus suscriptores. */
export function setMediaQuery(query: string, matches: boolean): void {
  const state = stateFor(query);
  if (state.matches === matches) return;
  state.matches = matches;
  const event = { matches, media: query } as MediaQueryListEvent;
  state.listeners.forEach((listener) => listener(event));
}

export function setPrefersDark(matches: boolean): void {
  setMediaQuery('(prefers-color-scheme: dark)', matches);
}

export function resetMatchMedia(): void {
  queries.forEach((state) => {
    state.matches = false;
    state.listeners.clear();
  });
}
