export async function CopyText(text: string) {
    try {
        await navigator.clipboard.writeText(text);
    } catch (err: any) {
        console.log(err)
    }
}

/**
 * Utility function to debounce a given function.
 * @param func - The function to debounce.
 * @param delay - The delay in milliseconds.
 * @returns A debounced version of the function.
 */
  export const Debounce = <F extends (...args: any[]) => any>(func: F, delay: number): (...args: Parameters<F>) => void => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    return (...args: Parameters<F>) => {
        if (timer) {
        clearTimeout(timer);
        }
        timer = setTimeout(() => {
        func(...args);
        }, delay);
    };
};