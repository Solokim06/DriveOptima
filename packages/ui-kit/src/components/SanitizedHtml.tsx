import {
  forwardRef,
  useMemo,
  type HTMLAttributes,
} from "react";
import DOMPurify from "dompurify";
import { cn } from "../utils/cn";

export type SanitizedHtmlProfile = "basic" | "rich" | "strict";

export interface SanitizedHtmlProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  html: string;
  profile?: SanitizedHtmlProfile;
  allowLinks?: boolean;
  allowImages?: boolean;
}

const PROFILES: Record<
  SanitizedHtmlProfile,
  {
    tags: string[];
    attributes: string[];
  }
> = {
  strict: {
    tags: ["p", "br", "strong", "em", "b", "i"],
    attributes: [],
  },
  basic: {
    tags: [
      "p",
      "br",
      "strong",
      "em",
      "b",
      "i",
      "ul",
      "ol",
      "li",
      "blockquote",
      "code",
      "pre",
    ],
    attributes: [],
  },
  rich: {
    tags: [
      "p",
      "br",
      "strong",
      "em",
      "b",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "code",
      "pre",
      "h2",
      "h3",
      "h4",
      "a",
      "hr",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ],
    attributes: ["href", "title", "colspan", "rowspan"],
  },
};

export const SanitizedHtml = forwardRef<
  HTMLDivElement,
  SanitizedHtmlProps
>(
  (
    {
      html,
      profile = "basic",
      allowLinks = false,
      allowImages = false,
      className,
      ...props
    },
    ref,
  ) => {
    const sanitizedHtml = useMemo(() => {
      const configuration = PROFILES[profile];

      const allowedTags = [...configuration.tags];
      const allowedAttributes = [...configuration.attributes];

      if (allowLinks && !allowedTags.includes("a")) {
        allowedTags.push("a");
        allowedAttributes.push("href", "title");
      }

      if (allowImages) {
        allowedTags.push("img");
        allowedAttributes.push("src", "alt", "title", "width", "height");
      }

      return DOMPurify.sanitize(html, {
        ALLOWED_TAGS: allowedTags,
        ALLOWED_ATTR: allowedAttributes,
        ALLOW_DATA_ATTR: false,
        ALLOW_ARIA_ATTR: false,
        FORBID_TAGS: [
          "script",
          "style",
          "iframe",
          "object",
          "embed",
          "form",
          "input",
          "button",
          "svg",
          "math",
        ],
        FORBID_ATTR: ["style", "srcdoc", "onerror", "onclick"],
        ADD_ATTR: [],
        RETURN_TRUSTED_TYPE: false,
      });
    }, [html, profile, allowLinks, allowImages]);

    return (
      <div
        ref={ref}
        className={cn(
          "min-w-0 break-words text-sm leading-6 text-foreground",
          "[&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0",
          "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6",
          "[&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6",
          "[&_li]:my-1",
          "[&_blockquote]:my-3 [&_blockquote]:border-l-2",
          "[&_blockquote]:border-border [&_blockquote]:pl-4",
          "[&_blockquote]:text-muted-foreground",
          "[&_code]:rounded [&_code]:bg-muted",
          "[&_code]:px-1 [&_code]:py-0.5",
          "[&_pre]:my-3 [&_pre]:overflow-x-auto",
          "[&_pre]:rounded-lg [&_pre]:bg-muted [&_pre]:p-3",
          "[&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4",
          "[&_table]:w-full [&_table]:border-collapse",
          "[&_th]:border [&_th]:border-border",
          "[&_td]:border [&_td]:border-border",
          "[&_th]:p-2 [&_td]:p-2",
          className,
        )}
        dangerouslySetInnerHTML={{ __html: sanitizedHtml }}
        {...props}
      />
    );
  },
);

SanitizedHtml.displayName = "SanitizedHtml";
