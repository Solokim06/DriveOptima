/**
 * DriveOptima Global — Spacing and Layout Tokens
 *
 * Base spacing unit: 4px.
 * Values are expressed in CSS-compatible units.
 */

export const spacing = {
  0: "0",
  0.5: "0.125rem",
  1: "0.25rem",
  1.5: "0.375rem",
  2: "0.5rem",
  2.5: "0.625rem",
  3: "0.75rem",
  3.5: "0.875rem",
  4: "1rem",
  5: "1.25rem",
  6: "1.5rem",
  7: "1.75rem",
  8: "2rem",
  9: "2.25rem",
  10: "2.5rem",
  11: "2.75rem",
  12: "3rem",
  14: "3.5rem",
  16: "4rem",
  20: "5rem",
  24: "6rem",
  28: "7rem",
  32: "8rem",
  36: "9rem",
  40: "10rem",
  48: "12rem",
  56: "14rem",
  64: "16rem",
} as const;

export const componentSpacing = {
  button: {
    xs: {
      height: "1.75rem",
      horizontal: spacing[2],
      vertical: spacing[1],
      gap: spacing[1],
    },
    sm: {
      height: "2rem",
      horizontal: spacing[3],
      vertical: spacing[1.5],
      gap: spacing[1.5],
    },
    md: {
      height: "2.5rem",
      horizontal: spacing[4],
      vertical: spacing[2],
      gap: spacing[2],
    },
    lg: {
      height: "2.75rem",
      horizontal: spacing[5],
      vertical: spacing[2.5],
      gap: spacing[2],
    },
    xl: {
      height: "3rem",
      horizontal: spacing[6],
      vertical: spacing[3],
      gap: spacing[2.5],
    },
  },

  input: {
    sm: {
      height: "2rem",
      horizontal: spacing[2.5],
    },
    md: {
      height: "2.5rem",
      horizontal: spacing[3],
    },
    lg: {
      height: "3rem",
      horizontal: spacing[4],
    },
  },

  card: {
    compact: spacing[3],
    default: spacing[5],
    spacious: spacing[6],
  },

  modal: {
    compact: spacing[4],
    default: spacing[6],
    spacious: spacing[8],
  },

  table: {
    compact: {
      cellX: spacing[3],
      cellY: spacing[2],
    },
    default: {
      cellX: spacing[4],
      cellY: spacing[3],
    },
    spacious: {
      cellX: spacing[5],
      cellY: spacing[4],
    },
  },

  form: {
    fieldGap: spacing[4],
    sectionGap: spacing[8],
    labelGap: spacing[1.5],
    helperGap: spacing[1],
  },

  dashboard: {
    sectionGap: spacing[6],
    cardGap: spacing[4],
    pagePadding: spacing[6],
    mobilePagePadding: spacing[4],
  },

  navigation: {
    itemHeight: "2.5rem",
    itemGap: spacing[1],
    itemPaddingX: spacing[3],
    itemPaddingY: spacing[2],
    sectionGap: spacing[6],
  },
} as const;

export const borderRadius = {
  none: "0",
  sm: "0.25rem",
  DEFAULT: "0.375rem",
  md: "0.5rem",
  lg: "0.75rem",
  xl: "1rem",
  "2xl": "1.25rem",
  "3xl": "1.5rem",
  full: "9999px",
} as const;

export const layout = {
  sidebar: {
    expanded: "17rem",
    collapsed: "4.5rem",
    mobile: "min(20rem, 85vw)",
  },

  header: {
    height: "4rem",
    mobileHeight: "3.5rem",
  },

  containers: {
    sm: "40rem",
    md: "48rem",
    lg: "64rem",
    xl: "80rem",
    "2xl": "96rem",
    full: "100%",
  },

  modal: {
    sm: "24rem",
    md: "32rem",
    lg: "42rem",
    xl: "56rem",
    full: "100%",
  },

  drawer: {
    sm: "20rem",
    md: "28rem",
    lg: "36rem",
    xl: "48rem",
  },

  content: {
    maxWidth: "96rem",
    readingWidth: "48rem",
    formWidth: "36rem",
  },
} as const;

export const breakpoints = {
  xs: "30rem",
  sm: "40rem",
  md: "48rem",
  lg: "64rem",
  xl: "80rem",
  "2xl": "96rem",
} as const;

export const zIndex = {
  base: 0,
  dropdown: 20,
  sticky: 30,
  fixed: 40,
  overlay: 50,
  modal: 100,
  popover: 150,
  toast: 200,
  tooltip: 250,
  maximum: 9999,
} as const;

export type SpacingToken = keyof typeof spacing;
export type BorderRadiusToken = keyof typeof borderRadius;
export type BreakpointToken = keyof typeof breakpoints;
export type ZIndexToken = keyof typeof zIndex;
