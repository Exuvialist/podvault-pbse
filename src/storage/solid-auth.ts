/**
 * Solid-OIDC authentication helper using @inrupt/solid-client-authn-browser.
 * Provides one-click login to providers like solidcommunity.net and automatic
 * Pod storage URL discovery from the user's WebID profile card.
 */
import { EVENTS, getDefaultSession, handleIncomingRedirect, login, logout } from '@inrupt/solid-client-authn-browser';

const JUST_LOGGED_IN_KEY = 'podvault.solid.justLoggedIn';

export interface SolidAuthState {
  isLoggedIn: boolean;
  webId?: string;
  podUrl?: string;
  fetchImpl?: typeof fetch;
  justLoggedIn: boolean;
}

export async function initSolidAuth(restorePreviousSession = true): Promise<SolidAuthState> {
  const session = getDefaultSession();
  session.events.on(EVENTS.SESSION_RESTORED, (urlBeforeRedirect) => {
    try {
      const target = new URL(urlBeforeRedirect);
      const current = new URL(window.location.href);
      if (target.origin === current.origin && target.hash && !current.hash) {
        window.history.replaceState(null, '', `${current.pathname}${current.search}${target.hash}`);
      }
    } catch {
      /* ignore malformed restore URL */
    }
  });

  try {
    await handleIncomingRedirect({ restorePreviousSession });
  } catch (err) {
    console.warn('Solid OIDC redirect handling failed:', err);
  }
  const justLoggedIn = globalThis.sessionStorage?.getItem(JUST_LOGGED_IN_KEY) === '1';
  if (justLoggedIn) {
    globalThis.sessionStorage?.removeItem(JUST_LOGGED_IN_KEY);
  }

  if (!session.info.isLoggedIn || !session.info.webId) {
    return { isLoggedIn: false, justLoggedIn: false };
  }

  const webId = session.info.webId;
  const fetchImpl = session.fetch.bind(session);
  const podUrl = await discoverPodStorage(webId, fetchImpl);

  return {
    isLoggedIn: true,
    webId,
    podUrl,
    fetchImpl,
    justLoggedIn,
  };
}

export function getSolidSessionState(): SolidAuthState {
  const session = getDefaultSession();
  if (!session.info.isLoggedIn || !session.info.webId) {
    return { isLoggedIn: false, justLoggedIn: false };
  }
  return {
    isLoggedIn: true,
    webId: session.info.webId,
    fetchImpl: session.fetch.bind(session),
    justLoggedIn: false,
  };
}

export async function loginWithSolid(issuerOrWebId: string): Promise<void> {
  const raw = issuerOrWebId.trim();
  if (!raw) throw new Error('WebID atau URL Penyedia Solid wajib diisi (contoh: https://solidcommunity.net)');
  const oidcIssuer = await resolveOidcIssuer(raw);
  globalThis.sessionStorage?.setItem(JUST_LOGGED_IN_KEY, '1');
  const redirectUrl = `${window.location.origin}${window.location.pathname}`;
  await login({
    oidcIssuer,
    redirectUrl,
    clientName: 'PodVault',
  });
}

/**
 * Accepts either an OIDC issuer URL (https://solidcommunity.net) or a user's WebID / Pod URL
 * (https://user.solidcommunity.net/profile/card#me) and resolves the `solid:oidcIssuer`.
 */
export async function resolveOidcIssuer(input: string): Promise<string> {
  const normalized = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const url = new URL(normalized);

  const probe = async (target: string): Promise<string | null> => {
    try {
      const res = await globalThis.fetch(target, { headers: { Accept: 'text/turtle' } });
      if (!res.ok) return null;
      const turtle = await res.text();
      const match = turtle.match(/(?:[a-zA-Z_][\w-]*:oidcIssuer|<http:\/\/www\.w3\.org\/ns\/solid\/terms#oidcIssuer>)\s+<([^>]+)>/);
      return match?.[1] ? new URL(match[1], target).href : null;
    } catch {
      return null;
    }
  };

  const direct = await probe(url.href);
  if (direct) return direct;

  if (url.pathname === '/' || url.pathname === '') {
    const viaCard = await probe(new URL('/profile/card', url).href);
    if (viaCard) return viaCard;
  }

  return url.origin;
}

export async function logoutSolid(): Promise<void> {
  try {
    await logout();
  } catch {
    /* ignore logout network errors */
  }
}

/**
 * Reads the WebID profile Turtle document and extracts `pim:storage` / `space:storage`.
 * Falls back to the WebID origin if the predicate is absent or unreachable.
 */
export async function discoverPodStorage(webId: string, fetchImpl: typeof fetch = globalThis.fetch): Promise<string> {
  const fallback = (() => {
    try {
      return `${new URL(webId).origin}/`;
    } catch {
      return '';
    }
  })();

  try {
    const res = await fetchImpl(webId, { headers: { Accept: 'text/turtle' } });
    if (!res.ok) return fallback;
    const turtle = await res.text();
    // Match `space:storage <...>`, `pim:storage <...>`, or `<http://www.w3.org/ns/pim/space#storage> <...>`
    const match = turtle.match(/(?:[a-zA-Z_][\w-]*:storage|<http:\/\/www\.w3\.org\/ns\/pim\/space#storage>)\s+<([^>]+)>/);
    if (match?.[1]) {
      return new URL(match[1], webId).href;
    }
    return fallback;
  } catch {
    return fallback;
  }
}
