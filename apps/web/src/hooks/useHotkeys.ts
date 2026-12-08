import { useEffect, useMemo } from "react";

export type HotkeyHandler = (
  event: KeyboardEvent,
) => void;

export interface HotkeyOptions {
  enabled?: boolean;
  preventDefault?: boolean;
  stopPropagation?: boolean;
  enableOnFormTags?: boolean;
  target?: EventTarget | null;
}

interface ParsedHotkey {
  key: string;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  meta: boolean;
}

function normalizeKey(key: string): string {
  const normalized = key.trim().toLowerCase();

  const aliases: Record<string, string> = {
    esc: "escape",
    spacebar: " ",
    space: " ",
    return: "enter",
    cmd: "meta",
    command: "meta",
    control: "ctrl",
    option: "alt",
  };

  return aliases[normalized] ?? normalized;
}

function parseHotkey(
  shortcut: string,
): ParsedHotkey {
  const parts = shortcut
    .split("+")
    .map((part) => normalizeKey(part))
    .filter(Boolean);

  const isMac =
    typeof navigator !== "undefined" &&
    /mac|iphone|ipad|ipod/i.test(navigator.platform);

  const parsed: ParsedHotkey = {
    key: "",
    ctrl: false,
    alt: false,
    shift: false,
    meta: false,
  };

  for (const part of parts) {
    switch (part) {
      case "ctrl":
        parsed.ctrl = true;
        break;

      case "alt":
        parsed.alt = true;
        break;

      case "shift":
        parsed.shift = true;
        break;

      case "meta":
        parsed.meta = true;
        break;

      case "mod":
        if (isMac) {
          parsed.meta = true;
        } else {
          parsed.ctrl = true;
        }
        break;

      default:
        if (parsed.key) {
          throw new Error(
            `Invalid hotkey "${shortcut}": multiple key values.`,
          );
        }

        parsed.key = part;
    }
  }

  if (!parsed.key) {
    throw new Error(
      `Invalid hotkey "${shortcut}": a key is required.`,
    );
  }

  return parsed;
}

function isFormElement(
  target: EventTarget | null,
): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (
    target.isContentEditable ||
    target.closest("[contenteditable='true']")
  ) {
    return true;
  }

  return Boolean(
    target.closest(
      "input, textarea, select, [role='textbox']",
    ),
  );
}

function matchesHotkey(
  event: KeyboardEvent,
  hotkey: ParsedHotkey,
): boolean {
  return (
    normalizeKey(event.key) === hotkey.key &&
    event.ctrlKey === hotkey.ctrl &&
    event.altKey === hotkey.alt &&
    event.shiftKey === hotkey.shift &&
    event.metaKey === hotkey.meta
  );
}

/**
 * Registers a keyboard shortcut and automatically
 * removes its listener when the component unmounts.
 *
 * Examples:
 * useHotkeys("Mod+K", openSearch);
 * useHotkeys("Escape", closeDialog);
 * useHotkeys("Shift+/", showShortcuts);
 */
export function useHotkeys(
  shortcut: string,
  handler: HotkeyHandler,
  options: HotkeyOptions = {},
): void {
  const {
    enabled = true,
    preventDefault = true,
    stopPropagation = false,
    enableOnFormTags = false,
    target,
  } = options;

  const parsedHotkey = useMemo(
    () => parseHotkey(shortcut),
    [shortcut],
  );

  useEffect(() => {
    if (!enabled || typeof window === "undefined") {
      return;
    }

    const eventTarget =
      target ?? window;

    const handleKeyDown = (event: Event) => {
      const keyboardEvent = event as KeyboardEvent;

      if (
        !enableOnFormTags &&
        isFormElement(keyboardEvent.target)
      ) {
        return;
      }

      if (
        !matchesHotkey(
          keyboardEvent,
          parsedHotkey,
        )
      ) {
        return;
      }

      if (preventDefault) {
        keyboardEvent.preventDefault();
      }

      if (stopPropagation) {
        keyboardEvent.stopPropagation();
      }

      handler(keyboardEvent);
    };

    eventTarget.addEventListener(
      "keydown",
      handleKeyDown as EventListener,
    );

    return () => {
      eventTarget.removeEventListener(
        "keydown",
        handleKeyDown as EventListener,
      );
    };
  }, [
    enabled,
    enableOnFormTags,
    handler,
    parsedHotkey,
    preventDefault,
    stopPropagation,
    target,
  ]);
}

export default useHotkeys;
