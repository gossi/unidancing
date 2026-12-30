import { withReactiveResponse, withResponseType } from '@warp-drive/core/request';
import { SkipCache } from '@warp-drive/core/types/request';

/**
 * Low-level request-builder factories shared by the domains' query modules
 * (each domain defines its own named builders — `getSkills()` and friends —
 * in its `-queries.ts`, per its `domain-objects.ts` types).
 *
 * URLs match the JSON documents emitted by `web/lib/content` (vite plugin):
 * `/content/<dir>.json` per collection, `/content/<dir>/<id>.json` per entry.
 */

/** one stored resource as the JSON:API document delivers it */
export interface RawResource<T> {
  type: string;
  id: string;
  attributes: T;
}

const encodeId = (id: string) =>
  id
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');

const collectionUrl = (dir: string) => `/content/${dir}.json`;
const recordUrl = (dir: string, id: string) => `/content/${dir}/${encodeId(id)}.json`;

/** Reactive collection request: `GET /content/<dir>.json` */
export function getCollection<T>(dir: string) {
  return withReactiveResponse<T[]>({ op: 'query', url: collectionUrl(dir), method: 'GET' });
}

/** Reactive single-resource request: `GET /content/<dir>/<id>.json` */
export function getRecord<T>(type: string, dir: string, id: string) {
  return withReactiveResponse<T>({
    op: 'findRecord',
    url: recordUrl(dir, id),
    method: 'GET',
    data: { type, id }
  });
}

/**
 * Raw document request (bypasses the cache and record hydration). For content
 * whose documents get re-serialized by the app (compressed into share links,
 * saved to localStorage) — reactive records are circular and cannot be
 * `JSON.stringify`'d.
 */
export function getRawCollection<T>(dir: string) {
  return withResponseType<{ data: RawResource<T>[] }>({
    op: 'query',
    url: collectionUrl(dir),
    method: 'GET',
    cacheOptions: { [SkipCache]: true }
  });
}

/** Raw single-resource request, see {@link getRawCollection}. */
export function getRawRecord<T>(type: string, dir: string, id: string) {
  return withResponseType<{ data: RawResource<T> }>({
    op: 'findRecord',
    url: recordUrl(dir, id),
    method: 'GET',
    data: { type, id },
    cacheOptions: { [SkipCache]: true }
  });
}

/** Flatten a raw resource into `{ id, ...attributes }`. */
export function asPlain<T extends object>(resource: RawResource<T>): T & { id: string } {
  return { id: resource.id, ...resource.attributes };
}

/** {@link asPlain} for a list of raw resources. */
export function asPlainList<T extends object>(resources: RawResource<T>[]): (T & { id: string })[] {
  return resources.map((resource) => asPlain(resource));
}
