import { useEffect, useState } from 'react';

export type ReleaseRecord = {
  tag_name: string;
  name: string;
  published_at: string;
  prerelease?: boolean;
  draft?: boolean;
  html_url?: string;
  body?: string;
};

const NEW_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;
const SNAPSHOT_TTL_MS = 60_000;
let snapshotAt = 0;
let snapshotRequest: Promise<ReleaseRecord[]> | undefined;
let latest: ReleaseRecord | undefined;
const observers = new Set<() => void>();

function latestStable(records: ReleaseRecord[], now: number) {
  let found: ReleaseRecord | undefined;
  let max = -Infinity;
  for (const record of records) {
    if (!record?.tag_name || record.prerelease !== false || record.draft) continue;
    const timestamp = Date.parse(record.published_at);
    if (timestamp > max && timestamp <= now) {
      max = timestamp;
      found = record;
    }
  }
  return found;
}

/** GitHub's release page refresh can update the navigation without refetching elsewhere. */
export function publishStableRelease(records: ReleaseRecord[], authoritative = false) {
  const next = latestStable(records, Date.now());
  if (!next) return;
  if (next.tag_name === latest?.tag_name && next.published_at === latest.published_at) return;
  if (latest && Date.parse(next.published_at) < Date.parse(latest.published_at) &&
      !(authoritative && next.tag_name === latest.tag_name)) return;
  latest = next;
  observers.forEach(observer => observer());
}

export function readReleaseSnapshot() {
  if (!snapshotRequest || Date.now() - snapshotAt >= SNAPSHOT_TTL_MS) {
    snapshotAt = Date.now();
    snapshotRequest = fetch('/releases/data.json', { cache: 'no-cache' })
      .then(async response => {
        if (!response.ok) throw new Error('Release snapshot unavailable');
        const data: unknown = await response.json();
        if (!data || typeof data !== 'object' || !('releases' in data) || !Array.isArray(data.releases)) return [];
        const releases = data.releases.filter((r): r is ReleaseRecord =>
          r && typeof r.tag_name === 'string' && typeof r.published_at === 'string');
        publishStableRelease(releases);
        return releases;
      }).catch(error => {
        snapshotRequest = undefined;
        throw error;
      });
  }
  return snapshotRequest;
}

export function useRecentStableRelease() {
  const [recent, setRecent] = useState<ReleaseRecord>();
  useEffect(() => {
    let expire: number | undefined;
    let live = true;
    const refresh = () => {
      clearTimeout(expire);
      const now = Date.now();
      const elapsed = latest ? now - Date.parse(latest.published_at) : Infinity;
      const fresh = elapsed >= 0 && elapsed < NEW_WINDOW_MS;
      setRecent(fresh ? latest : undefined);
      if (fresh) expire = window.setTimeout(refresh, NEW_WINDOW_MS - elapsed);
    };
    const load = () => {
      refresh();
      void readReleaseSnapshot().then(() => { if (live) refresh(); }).catch(() => {});
    };
    const visible = () => { if (document.visibilityState === 'visible') load(); };
    observers.add(refresh);
    document.addEventListener('visibilitychange', visible);
    load();
    return () => {
      live = false;
      clearTimeout(expire);
      observers.delete(refresh);
      document.removeEventListener('visibilitychange', visible);
    };
  }, []);
  return recent;
}
