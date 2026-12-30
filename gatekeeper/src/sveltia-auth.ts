import { Hono } from 'hono/tiny';

import type { Env } from './index';

/**
 * GitHub OAuth relay for Sveltia CMS, mounted at /sveltia.
 * Port of https://github.com/sveltia/sveltia-cms-auth
 * — function names and shapes mirror the upstream `src/index.js` 1:1 so
 * upstream changes can be diffed by eye. GitHub rejects the browser-only PKCE
 * variant, so the code→token exchange (and the client secret) lives here.
 *
 * Endpoints Sveltia calls:
 * - GET  /auth      — start: 302 to GitHub's authorize page with a CSRF
 *                     cookie. No `redirect_uri` param: GitHub returns to the
 *                     app's registered callback (<WORKER_ROOT>/sveltia/callback).
 * - GET  /callback  — exchange the code, then postMessage the token to the
 *                     CMS popup (only to origins matching the allowed domains).
 * - POST /auth      — refresh an expired user token (GitHub App access tokens
 *                     live 8h, refresh tokens 6 months). + OPTIONS preflight.
 *
 * Differences from upstream, deliberate:
 * - Mounted under a path prefix, so the CSRF cookie uses Path=/sveltia and
 *   `ALLOWED_DOMAINS` reads as `SVELTIA_ALLOWED_DOMAINS` on this shared worker.
 * - Access control note: this relay authenticates WHO can obtain a token; the
 *   repo's collaborator list is the real gate — a token carries the GitHub
 *   App's installed permissions intersected with that user's write access.
 */

/**
 * Backend name of the only supported Git service. Sveltia CMS sends it as the
 * `provider` parameter and expects it in the messages posted by the
 * authorization popup.
 */
const PROVIDER = 'github';

/**
 * Pattern of the cookie that holds the CSRF token during the authorization
 * flow.
 */
const CSRF_COOKIE_PATTERN = new RegExp(`\\bcsrf-token=${PROVIDER}_([0-9a-f]{32})\\b`);
const CSRF_COOKIE_PATH = '/sveltia';

/**
 * OAuth scopes: the scope to request when the client doesn't ask for one, and
 * the scopes that may be requested.
 *
 * Scopes only apply to an OAuth app. A GitHub App ignores the `scope`
 * parameter, and its token is limited to the permissions configured for the
 * app and the repositories it's installed on, so this is kept for deployments
 * that still use an OAuth app. Anything unrecognized falls back to the
 * default.
 *
 * GitHub's `workflow` scope is wider than the default, so it's only allowed
 * when `GITHUB_ALLOW_WORKFLOW_SCOPE` is `true`: see {@link getScope}.
 *
 * @see https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps
 */
const GITHUB_SCOPES = {
  default: 'repo,user',
  allowed: ['repo', 'public_repo', 'user', 'read:user', 'user:email']
};

const GITHUB_HOSTNAME = 'github.com';

/**
 * Work out the OAuth scope to request from GitHub.
 *
 * @param requested - The `scope` parameter from the request, if any. Scopes
 *   may be separated by commas or spaces.
 * @param env - Environment variables.
 * @returns Scope to request.
 */
function getScope(requested: string | undefined, env: Env): string {
  const { default: fallback, allowed } = GITHUB_SCOPES;
  let scopes = (requested ?? '').split(/[\s,]+/).filter(Boolean);
  const allowWorkflow = env.GITHUB_ALLOW_WORKFLOW_SCOPE === 'true';

  // The `workflow` scope lets a token change GitHub Actions workflows in every
  // repository the user can push to, so it takes the operator's consent as
  // well as the site's. Without it, the scope is left out rather than falling
  // back to the default, which could be wider than what was asked for
  if (!allowWorkflow && scopes.includes('workflow')) {
    console.warn(
      'Ignoring the "workflow" scope. With an OAuth app, set ' +
        'GITHUB_ALLOW_WORKFLOW_SCOPE to "true" to allow it. A GitHub App ' +
        'ignores scopes; grant the Workflows permission instead.'
    );

    scopes = scopes.filter((scope) => scope !== 'workflow');
  }

  if (scopes.length === 0) {
    return fallback;
  }

  if (scopes.every((scope) => allowed.includes(scope) || (allowWorkflow && scope === 'workflow'))) {
    return scopes.join(',');
  }

  // The default is wider than what was asked for, so a client that meant to
  // narrow the scope silently doesn't. Leave a trace for whoever runs this
  console.warn(`Ignoring the unsupported "${requested}" scope; requesting "${fallback}".`);

  return fallback;
}

/**
 * Escape the given string for safe use in a regular expression.
 *
 * @see https://developer.mozilla.org/en/docs/Web/JavaScript/Guide/Regular_expressions#escaping
 */
function escapeRegExp(str: string): string {
  return str.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

/**
 * Convert the `SVELTIA_ALLOWED_DOMAINS` environment variable into a list of
 * anchored regular expression sources. The sources are used both here and in
 * the client-side script embedded in {@link outputHTML}, so a hostname is
 * matched by the exact same rules on either side.
 *
 * @param allowedDomains - Comma-separated hostnames, which may contain a
 *   wildcard (`*`).
 * @returns Regular expression sources. Empty if not configured.
 */
function getDomainPatterns(allowedDomains: string | undefined): string[] {
  return (
    (allowedDomains ?? '')
      .split(',')
      .map((str) => str.trim())
      .filter(Boolean)
      // Escape the input, then replace a wildcard for regex
      .map((str) => `^${escapeRegExp(str).replaceAll(String.raw`\*`, '.+')}$`)
  );
}

/**
 * Check whether the given hostname matches any of the allowed domain patterns.
 */
function isAllowedHostname(hostname: string, patterns: string[]): boolean {
  return patterns.some((pattern) => new RegExp(pattern).test(hostname));
}

/**
 * Serialize the given value for safe embedding in an inline `<script>` block.
 */
function serialize(value: string | boolean | string[]): string {
  return JSON.stringify(value).replaceAll('<', String.raw`\u003c`);
}

/**
 * Output HTML response that communicates with the window opener.
 *
 * @param args.provider - Backend name. Sveltia CMS only accepts the message if
 *   it matches the backend the site uses.
 * @param args.token - OAuth token.
 * @param args.refreshToken - OAuth refresh token. Only issued by a GitHub App
 *   with user access token expiration enabled.
 * @param args.error - Error message when an OAuth token is not available.
 * @param args.errorCode - Error code used to localize the message in Sveltia.
 * @param args.env - Environment variables.
 */
function outputHTML({
  provider = PROVIDER,
  token,
  refreshToken,
  error,
  errorCode,
  env
}: {
  provider?: string;
  token?: string | undefined;
  refreshToken?: string | undefined;
  error?: string | undefined;
  errorCode?: string | undefined;
  env: Env;
}): Response {
  const state = error ? 'error' : 'success';
  const content = error ? { provider, error, errorCode } : { provider, token, refreshToken };
  const handshake = `authorizing:${provider}`;
  const message = `authorization:${provider}:${state}:${JSON.stringify(content)}`;

  const body = /* html */ `
      <!doctype html><html><body><script>
        (() => {
          const trustedPatterns = ${serialize(getDomainPatterns(env.SVELTIA_ALLOWED_DOMAINS))};
          const hasToken = ${serialize(Boolean(token))};
          const handshake = ${serialize(handshake)};
          const message = ${serialize(message)};

          const isTrusted = (origin) => {
            try {
              const { hostname } = new URL(origin);

              return trustedPatterns.some((pattern) => new RegExp(pattern).test(hostname));
            } catch {
              return false;
            }
          };

          window.addEventListener('message', ({ data, origin }) => {
            if (data !== handshake) {
              return;
            }

            // Unlike the site_id parameter, which the caller supplies, the
            // origin of a message event is set by the browser and cannot be
            // forged by the sender, so it's the only reliable indication of
            // who opened this popup. An error carries no secret, so it's
            // always passed through to keep the sign-in screen informative
            if (hasToken && trustedPatterns.length > 0 && !isTrusted(origin)) {
              return;
            }

            window.opener?.postMessage(message, origin);
          });
          window.opener?.postMessage(handshake, '*');
        })();
      </script></body></html>
    `;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      // The page may contain an access token and a long-lived refresh token
      'Cache-Control': 'no-store',
      // Delete CSRF token (scoped to the mount instead of Path=/)
      'Set-Cookie': `csrf-token=deleted; HttpOnly; Max-Age=0; Path=${CSRF_COOKIE_PATH}; SameSite=Lax; Secure`
    }
  });
}
/**
 * Error messages shown on the sign-in screen, keyed by the error code that
 * Sveltia CMS uses to localize them.
 */
const errorMessages = {
  UNSUPPORTED_BACKEND: 'Your Git backend is not supported by the authenticator.',
  UNSUPPORTED_DOMAIN: 'Your domain is not allowed to use the authenticator.',
  MISCONFIGURED_CLIENT: 'GitHub App client ID or secret is not configured.',
  AUTH_CODE_REQUEST_FAILED: 'Failed to receive an authorization code. Please try again later.',
  CSRF_DETECTED: 'Potential CSRF attack detected. Authentication flow aborted.',
  TOKEN_REQUEST_FAILED: 'Failed to request an access token. Please try again later.',
  MALFORMED_RESPONSE: 'Server responded with malformed data. Please try again later.'
};

/**
 * Output an HTML response that reports the given error to the window opener.
 *
 * @param errorCode - One of {@link errorMessages}.
 * @param env - Environment variables.
 * @param provider - Backend name, if not `github`.
 */
function outputError(errorCode: keyof typeof errorMessages, env: Env, provider?: string): Response {
  return outputHTML({ env, provider, error: errorMessages[errorCode], errorCode });
}

/**
 * Check whether the GitHub App client credentials are configured.
 */
function isClientConfigured({ GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET }: Env): boolean {
  return Boolean(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET);
}

/**
 * Request an access token from GitHub, adding the client credentials to the
 * given parameters.
 *
 * @param params - Grant parameters, e.g. `code` or `refresh_token` with
 *   `grant_type`.
 * @param env - Environment variables.
 * @returns Response, or `undefined` if the request failed.
 * @see https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens
 */
async function requestToken(
  params: Record<string, string>,
  env: Env
): Promise<Response | undefined> {
  const { GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET } = env;

  try {
    return await fetch(`https://${GITHUB_HOSTNAME}/login/oauth/access_token`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        ...params,
        client_id: GITHUB_CLIENT_ID,
        client_secret: GITHUB_CLIENT_SECRET
      })
    });
  } catch {
    return undefined;
  }
}

/**
 * Handle the `auth` method, which is the first request in the authorization
 * flow.
 */
function handleAuth(request: Request, env: Env): Response {
  const { url } = request;
  const { searchParams } = new URL(url);
  const {
    provider,
    site_id: domain,
    scope: requestedScope
  }: Record<string, string | undefined> = Object.fromEntries(searchParams);

  if (provider !== PROVIDER) {
    // Echo the backend name, e.g. `gitlab`, so the CMS accepts the message and
    // shows the error instead of waiting forever. Anything unexpected is not
    // echoed
    return outputError(
      'UNSUPPORTED_BACKEND',
      env,
      typeof provider === 'string' && /^[a-z-]+$/.test(provider) ? provider : 'unknown'
    );
  }

  const scope = getScope(requestedScope, env);
  const { SVELTIA_ALLOWED_DOMAINS: ALLOWED_DOMAINS } = env;
  const domainPatterns = getDomainPatterns(ALLOWED_DOMAINS);

  // Check if the domain is whitelisted
  const site = typeof domain === 'string' ? domain : '';

  if (domainPatterns.length > 0 && !isAllowedHostname(site, domainPatterns)) {
    return outputError('UNSUPPORTED_DOMAIN', env);
  }

  if (!isClientConfigured(env)) {
    return outputError('MISCONFIGURED_CLIENT', env);
  }

  // Generate a random string for CSRF protection
  const csrfToken = crypto.randomUUID().replaceAll('-', '');

  const params = new URLSearchParams({
    client_id: env.GITHUB_CLIENT_ID ?? '',
    scope,
    state: csrfToken
  });

  const authURL = `https://${GITHUB_HOSTNAME}/login/oauth/authorize?${params.toString()}`;

  // Redirect to the authorization server
  return new Response('', {
    status: 302,
    headers: {
      Location: authURL,
      // Cookie expires in 10 minutes; Use `SameSite=Lax` to make sure the
      // cookie is sent by the browser after redirect
      'Set-Cookie':
        `csrf-token=${PROVIDER}_${csrfToken}; ` +
        `HttpOnly; Path=${CSRF_COOKIE_PATH}; Max-Age=600; SameSite=Lax; Secure`
    }
  });
}

/**
 * Handle the `callback` method, which is the second request in the
 * authorization flow.
 */
async function handleCallback(request: Request, env: Env): Promise<Response> {
  const { url, headers } = request;
  const { searchParams } = new URL(url);
  const { code, state } = Object.fromEntries(searchParams);
  const [, csrfToken] = headers.get('Cookie')?.match(CSRF_COOKIE_PATTERN) ?? [];

  if (!code || !state) {
    return outputError('AUTH_CODE_REQUEST_FAILED', env);
  }

  if (!csrfToken || state !== csrfToken) {
    return outputError('CSRF_DETECTED', env);
  }

  if (!isClientConfigured(env)) {
    return outputError('MISCONFIGURED_CLIENT', env);
  }

  const response = await requestToken({ code }, env);

  if (!response) {
    return outputError('TOKEN_REQUEST_FAILED', env);
  }

  let result: Record<string, string | undefined> | undefined;

  try {
    result = await response.json();
  } catch {
    // not JSON — handled by the check below
  }

  const { access_token: token, refresh_token: refreshToken, error } = result ?? {};

  if (!token && !error) {
    return outputError('MALFORMED_RESPONSE', env);
  }

  return outputHTML({ env, token, refreshToken, error });
}

/**
 * Get the CORS headers for a request to the token endpoint, which Sveltia CMS
 * calls with `fetch` from the site to refresh an expired access token. The
 * request's origin is echoed back only if it's allowed by the
 * `SVELTIA_ALLOWED_DOMAINS` environment variable, or if the variable is not
 * configured, just like the sign-in flow. Unlike the origin of a message
 * event, the `Origin` header can be forged by a client other than a browser,
 * so this only stops other sites from using the Worker; it's the refresh token
 * itself that authorizes a refresh, as with any OAuth client.
 */
function getCorsHeaders(request: Request, env: Env): Record<string, string> | undefined {
  const origin = request.headers.get('Origin');

  if (!origin) {
    return undefined;
  }

  const domainPatterns = getDomainPatterns(env.SVELTIA_ALLOWED_DOMAINS);
  let hostname = '';

  try {
    ({ hostname } = new URL(origin));
  } catch {
    // malformed origin — rejected below
  }

  // An opaque origin (`null`) leaves the hostname empty
  if (!hostname || (domainPatterns.length > 0 && !isAllowedHostname(hostname, domainPatterns))) {
    return undefined;
  }

  return {
    'Access-Control-Allow-Origin': origin,
    // Sveltia CMS sends cookies with the request if the
    // `include_credentials` option is enabled
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

/**
 * Output a JSON response for the token endpoint.
 */
function outputJSON(
  body: unknown,
  { status = 200, headers = {} }: { status?: number; headers?: Record<string, string> } = {}
): Response {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

/**
 * Handle a token refresh request from Sveltia CMS. A GitHub App's user access
 * token expires after 8 hours by default, and refreshing it requires the
 * client secret, so the CMS cannot talk to GitHub directly. The CMS sends the
 * request to the authorization URL with `/authorize` replaced by
 * `/access_token`, which means `/auth` itself with the default
 * `auth_endpoint` option, or `/oauth/access_token` if the option is
 * `oauth/authorize`.
 *
 * @see https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/refreshing-user-access-tokens
 */
async function handleRefresh(request: Request, env: Env): Promise<Response> {
  const corsHeaders = getCorsHeaders(request, env);

  if (!corsHeaders) {
    return outputJSON({ error: 'unsupported_domain' }, { status: 403 });
  }

  let params: Record<string, unknown> | undefined;

  try {
    params = await request.json();
  } catch {
    // not a JSON body — handled by the check below
  }

  const refreshToken = params?.refresh_token;

  if (params?.grant_type !== 'refresh_token' || typeof refreshToken !== 'string' || !refreshToken) {
    return outputJSON({ error: 'invalid_request' }, { status: 400, headers: corsHeaders });
  }

  if (!isClientConfigured(env)) {
    return outputJSON({ error: 'misconfigured_client' }, { status: 500, headers: corsHeaders });
  }

  // The `client_id` sent by the CMS is ignored; it's empty unless the
  // `app_id` option is set
  const response = await requestToken(
    { grant_type: 'refresh_token', refresh_token: refreshToken },
    env
  );

  let result: unknown;

  try {
    result = await response?.json();
  } catch {
    // not JSON — handled by the check below
  }

  if (!response || !result) {
    return outputJSON({ error: 'token_request_failed' }, { status: 502, headers: corsHeaders });
  }

  // GitHub reports an invalid or expired refresh token with `200 OK` and an
  // `error` property, which the CMS handles, so the result is passed through
  // as is
  return outputJSON(result, { status: response.status, headers: corsHeaders });
}

/**
 * Handle a CORS preflight request to the token endpoint.
 */
function handlePreflight(request: Request, env: Env): Response {
  return new Response('', { status: 204, headers: getCorsHeaders(request, env) });
}

export const sveltiaAuth = new Hono<{ Bindings: Env }>();

sveltiaAuth.get('/auth', (c) => handleAuth(c.req.raw, c.env));
sveltiaAuth.get('/callback', (c) => handleCallback(c.req.raw, c.env));
sveltiaAuth.options('/auth', (c) => handlePreflight(c.req.raw, c.env));
sveltiaAuth.post('/auth', (c) => handleRefresh(c.req.raw, c.env));
