const inFlight = new Map<string, Promise<unknown>>();

export async function singleFlight<T>(
    key: string,
    task: () => Promise<T>
): Promise<T> {

    const existing = inFlight.get(key);

    if (existing) {
        return existing as Promise<T>;
    }

    const promise = Promise.resolve().then(task);

    inFlight.set(key, promise);

    try {
        return await promise;
    } finally {
        inFlight.delete(key);
    }
}