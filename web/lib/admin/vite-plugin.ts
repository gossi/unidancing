import type { Plugin } from 'vite';

function redirectAdmin(
  req: { url?: string },
  res: { writeHead: (code: number, headers: Record<string, string>) => void; end: () => void },
  next: () => void
): void {
  const [pathname = ''] = (req.url ?? '').split('?');
  const path = pathname.replace(/\/$/, '') || '/';

  if (path === '/admin') {
    res.writeHead(302, { Location: '/admin/index.html' });
    res.end();

    return;
  }

  next();
}

/**
 * Vite's SPA fallback rewrites extensionless requests like `/admin` (and the
 * trailing-slash form) to the app shell before `public/` is consulted, which
 * hides the Sveltia admin in dev and preview. Point both spellings at the
 * real file. Cloudflare Pages serves directory indexes natively, so only
 * local servers need this.
 */
export function createAdminRedirect(): Plugin {
  return {
    name: 'admin-redirect',
    configureServer(server) {
      server.middlewares.use(redirectAdmin);
    },
    configurePreviewServer(server) {
      server.middlewares.use(redirectAdmin);
    }
  };
}
