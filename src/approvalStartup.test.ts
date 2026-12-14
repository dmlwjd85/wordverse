import { afterEach, expect, it, vi } from 'vitest';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.resetModules();
});

it('checks once per launch, with no timer or focus and network retries during study', async () => {
  vi.useFakeTimers();
  const saved = { schema: 1, version: 7, entries: { 수水: { grade: 1, color: '#FF716E', hun: '물' } } };
  const setItem = vi.fn();
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  const tab = new EventTarget();
  vi.stubGlobal('window', tab);
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved), setItem });
  vi.stubGlobal('fetch', fetch);
  const feed = await import('./malbitFeed');
  const started = feed.startFeed();
  expect(feed.approved('수', '水')?.hun).toBe('물');
  await started;
  await feed.startFeed();
  tab.dispatchEvent(new Event('focus'));
  tab.dispatchEvent(new Event('online'));
  document.dispatchEvent(new Event('visibilitychange'));
  await vi.advanceTimersByTimeAsync(3600000);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch.mock.calls[0][0]).toMatch(/current\.json\?since=7$/);
  expect(setItem).not.toHaveBeenCalled();
  expect(feed.feedVersion()).toBe(7);
});

it('installs a new snapshot in one request and reuses it on offline launches', async () => {
  let stored = 'broken';
  const next = { schema: 1, version: 3, entries: { 수水: { grade: 1, color: '#FF716E', hun: '물' } } };
  vi.stubGlobal('localStorage', {
    getItem: () => stored,
    setItem: (_key: string, value: string) => { stored = value; },
  });
  const fetch = vi.fn()
    .mockResolvedValueOnce(Response.json(next))
    .mockRejectedValueOnce(Error('offline'))
    .mockResolvedValueOnce(Response.json({ schema: 1, version: 4, entries: {} }));
  vi.stubGlobal('fetch', fetch);
  for (const expected of [3, 3, 4]) {
    vi.resetModules();
    const feed = await import('./malbitFeed');
    await feed.startFeed();
    expect(feed.feedVersion()).toBe(expected);
    expect(feed.approved('수', '水')?.hun).toBe(expected === 4 ? undefined : '물');
  }
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(fetch.mock.calls[0][0]).toMatch(/current\.json\?since=1$/);
  expect(fetch.mock.calls[2][0]).toMatch(/current\.json\?since=3$/);
  expect(JSON.parse(stored).version).toBe(4);
});
