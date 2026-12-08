import {
  createContext,
  forwardRef,
  useCallback,
  useContext,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { cn } from "../utils/cn";

export type TabsOrientation = "horizontal" | "vertical";
export type TabsVariant = "underline" | "pill";
export type TabsActivationMode = "automatic" | "manual";

interface TabsContextValue {
  value: string;
  setValue: (value: string) => void;
  baseId: string;
  orientation: TabsOrientation;
  activationMode: TabsActivationMode;
  registerTab: (value: string, element: HTMLButtonElement | null) => void;
  getTabId: (value: string) => string;
  getPanelId: (value: string) => string;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext() {
  const context = useContext(TabsContext);

  if (!context) {
    throw new Error(
      "Tabs components must be rendered inside Tabs.",
    );
  }

  return context;
}

export interface TabsProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;

  orientation?: TabsOrientation;
  variant?: TabsVariant;
  activationMode?: TabsActivationMode;

  children: ReactNode;
  className?: string;
}

export function Tabs({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  orientation = "horizontal",
  variant = "underline",
  activationMode = "automatic",
  children,
  className,
}: TabsProps) {
  const generatedId = useId();
  const [internalValue, setInternalValue] = useState(defaultValue);

  const value = controlledValue ?? internalValue;
  const tabRefs = useRef(new Map<string, HTMLButtonElement>());

  const setValue = useCallback(
    (nextValue: string) => {
      if (controlledValue === undefined) {
        setInternalValue(nextValue);
      }

      onValueChange?.(nextValue);
    },
    [controlledValue, onValueChange],
  );

  const registerTab = useCallback(
    (tabValue: string, element: HTMLButtonElement | null) => {
      if (element) {
        tabRefs.current.set(tabValue, element);
      } else {
        tabRefs.current.delete(tabValue);
      }
    },
    [],
  );

  const getTabId = useCallback(
    (tabValue: string) =>
      `${generatedId}-tab-${encodeURIComponent(tabValue)}`,
    [generatedId],
  );

  const getPanelId = useCallback(
    (tabValue: string) =>
      `${generatedId}-panel-${encodeURIComponent(tabValue)}`,
    [generatedId],
  );

  const context: TabsContextValue = {
    value,
    setValue,
    baseId: generatedId,
    orientation,
    activationMode,
    registerTab,
    getTabId,
    getPanelId,
  };

  return (
    <TabsContext.Provider value={context}>
      <div
        data-orientation={orientation}
        data-variant={variant}
        className={cn(
          "flex min-w-0",
          orientation === "vertical" ? "flex-row gap-4" : "flex-col",
          className,
        )}
      >
        {children}
      </div>
    </TabsContext.Provider>
  );
}

export interface TabsListProps
  extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, children, ...props }, ref) => {
    const context = useTabsContext();

    const handleKeyDown = (
      event: React.KeyboardEvent<HTMLDivElement>,
    ) => {
      const navigationKeys =
        context.orientation === "horizontal"
          ? ["ArrowLeft", "ArrowRight", "Home", "End"]
          : ["ArrowUp", "ArrowDown", "Home", "End"];

      if (!navigationKeys.includes(event.key)) return;

      event.preventDefault();

      const tabs = Array.from(
        event.currentTarget.querySelectorAll<HTMLButtonElement>(
          '[role="tab"]:not(:disabled)',
        ),
      );

      if (tabs.length === 0) return;

      const currentIndex = tabs.indexOf(
        document.activeElement as HTMLButtonElement,
      );

      let nextIndex = currentIndex;

      if (event.key === "Home") {
        nextIndex = 0;
      } else if (event.key === "End") {
        nextIndex = tabs.length - 1;
      } else if (
        event.key === "ArrowRight" ||
        event.key === "ArrowDown"
      ) {
        nextIndex = (currentIndex + 1 + tabs.length) % tabs.length;
      } else if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowUp"
      ) {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      }

      const nextTab = tabs[nextIndex];
      nextTab?.focus();

      if (context.activationMode === "automatic" && nextTab) {
        const nextValue = nextTab.dataset.value;
        if (nextValue) context.setValue(nextValue);
      }
    };

    return (
      <div
        ref={ref}
        role="tablist"
        aria-orientation={context.orientation}
        onKeyDown={handleKeyDown}
        className={cn(
          "flex shrink-0 gap-1",
          context.orientation === "horizontal"
            ? "flex-row items-center border-b border-border"
            : "flex-col items-stretch border-r border-border",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

TabsList.displayName = "TabsList";

export interface TabsTriggerProps
  extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "value"> {
  value: string;
  icon?: ReactNode;
  badge?: ReactNode;
}

export const TabsTrigger = forwardRef<
  HTMLButtonElement,
  TabsTriggerProps
>(
  (
    {
      value,
      icon,
      badge,
      disabled = false,
      className,
      children,
      onClick,
      ...props
    },
    forwardedRef,
  ) => {
    const context = useTabsContext();
    const active = context.value === value;

    const setRef = (element: HTMLButtonElement | null) => {
      context.registerTab(value, element);

      if (typeof forwardedRef === "function") {
        forwardedRef(element);
      } else if (forwardedRef) {
        forwardedRef.current = element;
      }
    };

    return (
      <button
        ref={setRef}
        type="button"
        role="tab"
        id={context.getTabId(value)}
        aria-controls={context.getPanelId(value)}
        aria-selected={active}
        aria-disabled={disabled || undefined}
        tabIndex={active ? 0 : -1}
        disabled={disabled}
        data-value={value}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented && !disabled) {
            context.setValue(value);
          }
        }}
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center gap-2",
          "whitespace-nowrap text-sm font-medium transition-colors",
          "focus-visible:outline-none focus-visible:ring-2",
          "focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50",
          context.orientation === "horizontal"
            ? "px-3 py-3"
            : "justify-start px-4 py-2",
          "text-muted-foreground hover:text-foreground",
          active && "text-primary",
          active &&
            "after:absolute after:bg-primary after:content-['']",
          active &&
            (context.orientation === "horizontal"
              ? "after:inset-x-0 after:-bottom-px after:h-0.5"
              : "after:-right-px after:inset-y-0 after:w-0.5"),
          className,
        )}
        {...props}
      >
        {icon && (
          <span className="shrink-0" aria-hidden="true">
            {icon}
          </span>
        )}

        <span>{children}</span>

        {badge && (
          <span className="ml-1 shrink-0">{badge}</span>
        )}
      </button>
    );
  },
);

TabsTrigger.displayName = "TabsTrigger";

export interface TabsContentProps
  extends HTMLAttributes<HTMLDivElement> {
  value: string;
  forceMount?: boolean;
}

export const TabsContent = forwardRef<
  HTMLDivElement,
  TabsContentProps
>(
  (
    {
      value,
      forceMount = false,
      className,
      children,
      ...props
    },
    ref,
  ) => {
    const context = useTabsContext();
    const active = context.value === value;

    if (!active && !forceMount) return null;

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={context.getPanelId(value)}
        aria-labelledby={context.getTabId(value)}
        tabIndex={0}
        hidden={!active}
        className={cn(
          "min-w-0 flex-1 outline-none",
          "focus-visible:ring-2 focus-visible:ring-ring",
          className,
        )}
        {...props}
      >
        {children}
      </div>
    );
  },
);

TabsContent.displayName = "TabsContent";
