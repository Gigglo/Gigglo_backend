export const CacheKeys = {
    job: (id: number) =>
        `gigglo:job:v1:${id}`,

    jobs: (
        generation: string,
        page: number,
        limit: number,
        minBudget?: number
    ) =>
        `gigglo:jobs:v1:${generation}:${page}:${limit}:${minBudget ?? "all"}`,

    feed: (
        generation: string,
        limit: number,
        cursor?: number
    ) =>
        `gigglo:feed:v1:${generation}:${limit}:${cursor ?? "start"}`
};