import {
  useCallback,
  useEffect,
  useState,
} from "react";

export type LocalStorageUpdater<T> =
  | T
  | ((previousValue: T) => T);

export interface UseLocalStorageOptions<T> {
  serialize?: (value: T) => string;
  deserialize?: (value: string) => T;
  onError?: (error: unknown) => void;
}

type StorageListener = (
  event: StorageEvent,
) => void;

function defaultSerialize<T>(value: T): string {
  return JSON.stringify(value);
}

function defaultDeserialize<T>(value: string): T {
  return JSON.parse(value) as T;
}

function readStorageValue<T>(
  key: string,
  initialValue: T,
  deserialize: (value: string) => T,
  onError?: (error: unknown) => void,
): T {
  if (typeof window === "undefined") {
    return initialValue;
  }

  try {
    const storedValue = window.localStorage.getItem(key);

    if (storedValue === null) {
      return initialValue;
    }

    return deserialize(storedValue);
  } catch (error) {
    onError?.(error);
    return initialValue;
  }
}

/**
 * Persists non-sensitive application state in localStorage.
 *
 * Do not use this hook for passwords, access tokens,
 * refresh tokens, session identifiers or other secrets.
 */
export function useLocalStorage<T>(
  key: string,
  initialValue: T | (() => T),
  options: UseLocalStorageOptions<T> = {},
) {
  const {
    serialize = defaultSerialize,
    deserialize = defaultDeserialize,
    onError,
  } = options;

  const getInitialValue = useCallback((): T => {
    const resolvedInitialValue =
      typeof initialValue === "function"
        ? (initialValue as () => T)()
        : initialValue;

    return readStorageValue(
      key,
      resolvedInitialValue,
      deserialize,
      onError,
    );
  }, [
    key,
    initialValue,
    deserialize,
    onError,
  ]);

  const [storedValue, setStoredValue] =
    useState<T>(getInitialValue);

  useEffect(() => {
    setStoredValue(getInitialValue());
  }, [getInitialValue]);

  const setValue = useCallback(
    (value: LocalStorageUpdater<T>) => {
      setStoredValue((previousValue) => {
        const nextValue =
          typeof value === "function"
            ? (
                value as (
                  previousValue: T,
                ) => T
              )(previousValue)
            : value;

        try {
          window.localStorage.setItem(
            key,
            serialize(nextValue),
          );

          window.dispatchEvent(
            new CustomEvent("driveoptima:storage", {
              detail: { key },
            }),
          );
        } catch (error) {
          onError?.(error);
        }

        return nextValue;
      });
    },
    [key, serialize, onError],
  );

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);

      window.dispatchEvent(
        new CustomEvent("driveoptima:storage", {
          detail: { key },
        }),
      );
    } catch (error) {
      onError?.(error);
    }

    const resolvedInitialValue =
      typeof initialValue === "function"
        ? (initialValue as () => T)()
        : initialValue;

    setStoredValue(resolvedInitialValue);
  }, [key, initialValue, onError]);

  useEffect(() => {
    const handleStorage: StorageListener = (event) => {
      if (
        event.key !== key &&
        event.key !== null
      ) {
        return;
      }

      setStoredValue(
        readStorageValue(
          key,
          typeof initialValue === "function"
            ? (initialValue as () => T)()
            : initialValue,
          deserialize,
          onError,
        ),
      );
    };

    const handleSameTabStorage = (event: Event) => {
      const customEvent = event as CustomEvent<{
        key?: string;
      }>;

      if (customEvent.detail?.key !== key) {
        return;
      }

      setStoredValue(
        readStorageValue(
          key,
          typeof initialValue === "function"
            ? (initialValue as () => T)()
            : initialValue,
          deserialize,
          onError,
        ),
      );
    };

    window.addEventListener(
      "storage",
      handleStorage,
    );

    window.addEventListener(
      "driveoptima:storage",
      handleSameTabStorage,
    );

    return () => {
      window.removeEventListener(
        "storage",
        handleStorage,
      );

      window.removeEventListener(
        "driveoptima:storage",
        handleSameTabStorage,
      );
    };
  }, [
    key,
    initialValue,
    deserialize,
    onError,
  ]);

  return {
    value: storedValue,
    setValue,
    removeValue,
  };
}

export default useLocalStorage;
