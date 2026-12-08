/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ParsedRoute {
  view: string;
  storyId: string;
  redirect?: string;
  hash?: string;
}

export const DEFAULT_STORY_ID = 'story-tuning-a-server-for-benchmarking';

/**
 * Parses pathname and returns matching view, storyId, and optional redirect path.
 */
export function parseRoute(
  pathname: string,
  userExists: boolean,
  currentStoryId: string = DEFAULT_STORY_ID,
  hash: string = ''
): ParsedRoute {
  // Normalize pathname: remove trailing slashes (except root)
  const cleanPath = pathname.trim().replace(/\/+$/, '') || '/';
  const effectiveStoryId = currentStoryId || DEFAULT_STORY_ID;

  // 1. Root route with silent auth check
  if (cleanPath === '/' || cleanPath === '') {
    if (userExists) {
      return {
        view: 'dashboard',
        storyId: effectiveStoryId,
        redirect: '/dashboard',
        hash,
      };
    }
    return {
      view: 'landing',
      storyId: effectiveStoryId,
      hash,
    };
  }

  // 2. Nested story submission route: /stories/:id/submit-solution
  const submitSolutionMatch = cleanPath.match(/^\/stories\/([^/]+)\/submit-solution$/);
  if (submitSolutionMatch) {
    const id = decodeURIComponent(submitSolutionMatch[1]);
    return {
      view: 'submit-solution',
      storyId: id,
      hash,
    };
  }

  // 3. Nested story detail route: /stories/:id
  const storyMatch = cleanPath.match(/^\/stories\/([^/]+)$/);
  if (storyMatch) {
    const id = decodeURIComponent(storyMatch[1]);
    return {
      view: 'story',
      storyId: id,
      hash,
    };
  }

  // 4. Shorthand aliases for story routes without ID:
  // e.g. /submit-solution -> /stories/:id/submit-solution
  if (cleanPath === '/submit-solution') {
    return {
      view: 'submit-solution',
      storyId: effectiveStoryId,
      redirect: `/stories/${effectiveStoryId}/submit-solution`,
      hash,
    };
  }

  // e.g. /story or /stories -> /stories/:id
  if (cleanPath === '/story' || cleanPath === '/stories') {
    return {
      view: 'story',
      storyId: effectiveStoryId,
      redirect: `/stories/${effectiveStoryId}`,
      hash,
    };
  }

  // 5. Standard top-level routes
  if (cleanPath === '/dashboard') {
    return { view: 'dashboard', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/opportunities') {
    return { view: 'opportunities', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/whatsapp') {
    return { view: 'whatsapp', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/alerts') {
    return { view: 'alerts', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/settings') {
    return { view: 'settings', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/login') {
    return { view: 'login', storyId: effectiveStoryId, hash };
  }
  if (cleanPath === '/register') {
    return { view: 'register', storyId: effectiveStoryId, hash };
  }

  // 6. Unknown route fallback: redirect to dashboard
  return {
    view: 'dashboard',
    storyId: effectiveStoryId,
    redirect: '/dashboard',
    hash,
  };
}

/**
 * Builds the canonical URL path for a target view and optional storyId.
 */
export function buildRouteUrl(
  view: string,
  storyId?: string,
  currentStoryId?: string,
  hash?: string
): string {
  const activeStoryId = storyId || currentStoryId || DEFAULT_STORY_ID;
  const cleanHash = hash ? (hash.startsWith('#') ? hash : `#${hash}`) : '';

  let path = '/';
  if (view === 'landing') {
    path = '/';
  } else if (view === 'dashboard') {
    path = '/dashboard';
  } else if (view === 'story') {
    path = `/stories/${encodeURIComponent(activeStoryId)}`;
  } else if (view === 'submit-solution') {
    path = `/stories/${encodeURIComponent(activeStoryId)}/submit-solution`;
  } else if (view === 'login') {
    path = '/login';
  } else if (view === 'register') {
    path = '/register';
  } else if (view === 'opportunities' || view === 'whatsapp' || view === 'alerts' || view === 'settings') {
    path = `/${view}`;
  } else {
    path = `/${view}`;
  }

  return `${path}${cleanHash}`;
}
