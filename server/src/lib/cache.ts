// Small in-memory cache. Identical requests (a double tap, a retry) share one
// AI call. Failed calls are never cached.
export function createCache<T>(max = 50, ttlMs = 5 * 60_000) {
    const store = new Map<string, { at: number; value: Promise<T> }>();

    return function getOrCreate(key: string, make: () => Promise<T>): Promise<T> {
        const hit = store.get(key);
        if (hit && Date.now() - hit.at < ttlMs) return hit.value;

        const value = make();
        store.set(key, { at: Date.now(), value });
        if (store.size > max) store.delete(store.keys().next().value as string);

        value.catch(() => {
            if (store.get(key)?.value === value) store.delete(key);
        });
        return value;
    };
}
