import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

/**
 * Shared ESLint flat configuration.
 *
 * Usage:
 * import { baseConfig } from "@driveoptima/config/eslint/base";
 * export default baseConfig;
 */

export const baseConfig = [
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/.next/**",
      "**/.turbo/**",
      "**/.cache/**",
      "**/generated/**",
      "**/vendor/**",
      "**/*.min.js",
      "**/*.min.css",
      "**/terraform/.terraform/**",
      "**/terraform/*.tfstate*",
      "**/playwright-report/**",
      "**/test-results/**"
    ]
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  {
    files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],

    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",

      globals: {
        ...globals.es2022,
        ...globals.node
      },

      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },

    rules: {
      "array-callback-return": "error",
      "constructor-super": "error",
      "curly": ["error", "all"],
      "default-case-last": "error",
      "eqeqeq": ["error", "always", {
        null: "ignore"
      }],
      "no-alert": "error",
      "no-caller": "error",
      "no-case-declarations": "error",
      "no-class-assign": "error",
      "no-compare-neg-zero": "error",
      "no-cond-assign": ["error", "always"],
      "no-const-assign": "error",
      "no-constant-binary-expression": "error",
      "no-constant-condition": ["error", {
        checkLoops: false
      }],
      "no-control-regex": "error",
      "no-debugger": "error",
      "no-dupe-args": "error",
      "no-dupe-class-members": "error",
      "no-dupe-else-if": "error",
      "no-dupe-keys": "error",
      "no-duplicate-case": "error",
      "no-duplicate-imports": ["error", {
        includeExports: true
      }],
      "no-else-return": ["error", {
        allowElseIf: false
      }],
      "no-empty": ["error", {
        allowEmptyCatch: false
      }],
      "no-empty-character-class": "error",
      "no-empty-pattern": "error",
      "no-eval": "error",
      "no-ex-assign": "error",
      "no-extend-native": "error",
      "no-extra-bind": "error",
      "no-extra-boolean-cast": "error",
      "no-fallthrough": "error",
      "no-global-assign": "error",
      "no-implicit-coercion": ["error", {
        allow: ["!!"]
      }],
      "no-implied-eval": "error",
      "no-import-assign": "error",
      "no-invalid-regexp": "error",
      "no-irregular-whitespace": "error",
      "no-loss-of-precision": "error",
      "no-misleading-character-class": "error",
      "no-mixed-operators": "error",
      "no-multi-assign": "error",
      "no-new-func": "error",
      "no-new-native-nonconstructor": "error",
      "no-new-wrappers": "error",
      "no-obj-calls": "error",
      "no-octal": "error",
      "no-proto": "error",
      "no-redeclare": "error",
      "no-regex-spaces": "error",
      "no-return-assign": ["error", "always"],
      "no-self-assign": "error",
      "no-self-compare": "error",
      "no-sequences": "error",
      "no-shadow-restricted-names": "error",
      "no-sparse-arrays": "error",
      "no-template-curly-in-string": "error",
      "no-this-before-super": "error",
      "no-throw-literal": "off",
      "no-unmodified-loop-condition": "error",
      "no-unneeded-ternary": "error",
      "no-unreachable": "error",
      "no-unreachable-loop": "error",
      "no-unsafe-finally": "error",
      "no-unsafe-negation": "error",
      "no-unsafe-optional-chaining": ["error", {
        disallowArithmeticOperators: true
      }],
      "no-unused-labels": "error",
      "no-useless-backreference": "error",
      "no-useless-catch": "error",
      "no-useless-computed-key": "error",
      "no-useless-concat": "error",
      "no-useless-constructor": "error",
      "no-useless-escape": "error",
      "no-useless-rename": "error",
      "no-var": "error",
      "object-shorthand": ["error", "always"],
      "prefer-const": ["error", {
        destructuring: "all"
      }],
      "prefer-object-has-own": "error",
      "prefer-rest-params": "error",
      "prefer-spread": "error",
      "prefer-template": "error",
      "radix": ["error", "as-needed"],
      "require-atomic-updates": "error",
      "require-yield": "error",
      "use-isnan": "error",
      "valid-typeof": "error",

      "no-console": ["warn", {
        allow: ["warn", "error"]
      }],

      "no-warning-comments": ["warn", {
        terms: ["TODO", "FIXME", "HACK"],
        location: "start"
      }],

      "no-unused-vars": "off",

      "@typescript-eslint/no-unused-vars": ["error", {
        args: "all",
        argsIgnorePattern: "^_",
        caughtErrors: "all",
        caughtErrorsIgnorePattern: "^_",
        destructuredArrayIgnorePattern: "^_",
        varsIgnorePattern: "^_",
        ignoreRestSiblings: true
      }],

      "@typescript-eslint/consistent-type-imports": ["error", {
        prefer: "type-imports",
        fixStyle: "separate-type-imports"
      }],

      "@typescript-eslint/consistent-type-exports": "error",

      "@typescript-eslint/no-explicit-any": "warn",

      "@typescript-eslint/no-non-null-assertion": "error",

      "@typescript-eslint/no-inferrable-types": "error",

      "@typescript-eslint/no-namespace": "error",

      "@typescript-eslint/no-require-imports": "error",

      "@typescript-eslint/no-var-requires": "error",

      "@typescript-eslint/prefer-as-const": "error",

      "@typescript-eslint/prefer-nullish-coalescing": "off",

      "@typescript-eslint/prefer-optional-chain": "error",

      "@typescript-eslint/ban-ts-comment": ["error", {
        "ts-expect-error": "allow-with-description",
        "ts-ignore": true,
        "ts-nocheck": true,
        "ts-check": false,
        minimumDescriptionLength: 10
      }]
    }
  }
];

export default baseConfig;
