import DOMPurify, { type Config } from "dompurify";

export type SanitizationProfile = "strict" | "basic" | "rich";

export interface SanitizeOptions {
  profile?: SanitizationProfile;
  allowLinks?: boolean;
  allowImages?: boolean;
  allowDataImages?: boolean;
  returnTrustedType?: boolean;
}

const PROFILE_CONFIGS: Record<SanitizationProfile, Config> = {
  strict: {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  },

  basic: {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "em",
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
    ],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  },

  rich: {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "ul",
      "ol",
      "li",
      "blockquote",
      "code",
      "pre",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "hr",
      "a",
      "img",
    ],
    ALLOWED_ATTR: [
      "href",
      "title",
      "target",
      "rel",
      "src",
      "alt",
      "width",
      "height",
      "colspan",
      "rowspan",
      "scope",
    ],
    KEEP_CONTENT: true,
  },
};

const LINK_ATTRIBUTES = ["href", "target", "rel", "title"];
const IMAGE_ATTRIBUTES = ["src", "alt", "title", "width", "height"];

function resolveConfig(options: SanitizeOptions): Config {
  const profile = options.profile ?? "basic";
  const base = PROFILE_CONFIGS[profile];

  const config: Config = {
    ...base,
    ALLOWED_TAGS: [...(base.ALLOWED_TAGS ?? [])],
    ALLOWED_ATTR: [...(base.ALLOWED_ATTR ?? [])],
  };

  if (profile === "rich") {
    const tags = new Set(config.ALLOWED_TAGS ?? []);
    const attributes = new Set(config.ALLOWED_ATTR ?? []);

    if (options.allowLinks === false) {
      tags.delete("a");

      for (const attribute of LINK_ATTRIBUTES) {
        attributes.delete(attribute);
      }
    }

    if (options.allowImages !== true) {
      tags.delete("img");

      for (const attribute of IMAGE_ATTRIBUTES) {
        attributes.delete(attribute);
      }
    }

    config.ALLOWED_TAGS = [...tags];
    config.ALLOWED_ATTR = [...attributes];
  }

  if (options.allowDataImages === true && options.allowImages === true) {
    config.ADD_DATA_URI_TAGS = ["img"];
  }

  return config;
}

/**
 * Sanitizes untrusted HTML before it is inserted into the DOM.
 *
 * This function is intended for browser-side rendering. DOMPurify
 * requires a browser DOM; do not invoke it during server rendering.
 */
export function sanitizeHtml(
  dirtyHtml: string,
  options: SanitizeOptions = {},
): string {
  if (typeof dirtyHtml !== "string") {
    return "";
  }

  if (typeof window === "undefined") {
    throw new Error(
      "sanitizeHtml requires a browser DOM. Sanitize server-rendered content on the server with a DOM-capable implementation.",
    );
  }

  const config = resolveConfig(options);

  return DOMPurify.sanitize(dirtyHtml, {
    ...config,
    RETURN_TRUSTED_TYPE: false,
  }) as string;
}

/**
 * Sanitizes plain text by removing all HTML markup.
 */
export function sanitizeText(value: string): string {
  if (typeof value !== "string") {
    return "";
  }

  return sanitizeHtml(value, { profile: "strict" });
}

/**
 * Validates a URL before it is used in a navigation or media attribute.
 *
 * Relative URLs are accepted. Absolute URLs are restricted to HTTP(S),
 * unless explicitly configured for safe data-image use.
 */
export function sanitizeUrl(
  value: string,
  options: {
    allowDataImage?: boolean;
    baseUrl?: string;
  } = {},
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const candidate = value.trim();

  if (
    candidate.length === 0 ||
    /[\u0000-\u001F\u007F]/.test(candidate) ||
    candidate.startsWith("//")
  ) {
    return null;
  }

  if (
    options.allowDataImage === true &&
    /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/]+=*$/i.test(
      candidate,
    )
  ) {
    return candidate;
  }

  try {
    const baseUrl =
      options.baseUrl ??
      (typeof window !== "undefined"
        ? window.location.origin
        : "https://driveoptima.invalid");

    const parsed = new URL(candidate, baseUrl);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    if (
      !candidate.startsWith("/") &&
      !/^https?:\/\//i.test(candidate) &&
      parsed.origin !== new URL(baseUrl).origin
    ) {
      return null;
    }

    return candidate;
  } catch {
    return null;
  }
}

/**
 * Creates a safe external link attribute set.
 *
 * Use these attributes together with a validated URL to prevent
 * reverse-tabnabbing when opening a new browsing context.
 */
export function getSafeExternalLinkAttributes(): {
  target: "_blank";
  rel: "noopener noreferrer";
} {
  return {
    target: "_blank",
    rel: "noopener noreferrer",
  };
}

/**
 * Sanitizes HTML and returns a string suitable for React's
 * dangerouslySetInnerHTML when used in a browser.
 */
export function createSanitizedHtml(
  dirtyHtml: string,
  options: SanitizeOptions = {},
): { __html: string } {
  return {
    __html: sanitizeHtml(dirtyHtml, options),
  };
}
