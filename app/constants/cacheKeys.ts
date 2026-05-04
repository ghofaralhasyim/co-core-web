/*
* Constant for chache key, preventing duplicate key
* Object: { KEY: string, TTL: number (milliseconds) };
*/
export const CACHE_KEY = {

    // API fetch cache key
    VIRTUAL_TRY_ON_CACHE: {
        KEY: 'c_virtual_try_on',
        TTL: 60_000,
    },
}