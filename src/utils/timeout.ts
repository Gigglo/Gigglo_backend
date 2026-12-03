export async function withTimeout<T>(
    promise: Promise<T>,
    ms: number
): Promise<T> {
    let timer: ReturnType<typeof setTimeout>;

    try {
        return await Promise.race([
            promise,
            new Promise<never>((_, reject) => {
                timer = setTimeout(() => {
                    reject(new Error("Operation timed out"));
                }, ms);
            })
        ]);
    } finally {
        clearTimeout(timer!);
    }
}