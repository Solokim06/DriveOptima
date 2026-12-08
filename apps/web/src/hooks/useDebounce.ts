import { useEffect, useState } from "react";

/**
 * Returns a value only after it has remained unchanged
 * for the specified delay.
 *
 * Useful for search inputs, filtering, autocomplete,
 * and reducing unnecessary API requests.
 *
 * @param value - The value to debounce.
 * @param delay - Delay in milliseconds.
 */
export function useDebounce<T>(
  value: T,
  delay = 300,
): T {
  const [debouncedValue, setDebouncedValue] =
    useState<T>(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedValue(value);
    }, Math.max(0, delay));

    return () => {
      window.clearTimeout(timeout);
    };
  }, [value, delay]);

  return debouncedValue;
}

export default useDebounce;
