import globals from "globals";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";

import { baseConfig } from "./base.js";

/**
 * Shared React ESLint flat configuration.
 *
 * Usage:
 * import { reactConfig } from "@driveoptima/config/eslint/react";
 * export default reactConfig;
 */

export const reactConfig = [
  ...baseConfig,

  {
    files: ["**/*.{jsx,tsx}"],

    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.es2022
      },

      parserOptions: {
        ecmaFeatures: {
          jsx: true
        }
      }
    },

    settings: {
      react: {
        version: "detect"
      }
    },

    plugins: {
      react,
      "react-hooks": reactHooks,
      "react-refresh": reactRefresh
    },

    rules: {
      ...react.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,

      "react/display-name": "warn",
      "react/jsx-boolean-value": ["error", "never"],
      "react/jsx-curly-brace-presence": ["error", {
        props: "never",
        children: "never"
      }],
      "react/jsx-curly-newline": ["error", {
        multiline: "consistent",
        singleline: "consistent"
      }],
      "react/jsx-equals-spacing": ["error", "never"],
      "react/jsx-first-prop-new-line": ["error", "multiline"],
      "react/jsx-fragments": ["error", "syntax"],
      "react/jsx-handler-names": "off",
      "react/jsx-indent": ["error", 2, {
        checkAttributes: true,
        indentLogicalExpressions: true
      }],
      "react/jsx-indent-props": ["error", 2],
      "react/jsx-key": ["error", {
        checkFragmentShorthand: true,
        checkKeyMustBeforeSpread: true,
        warnOnDuplicates: true
      }],
      "react/jsx-no-bind": ["warn", {
        allowArrowFunctions: true,
        allowBind: false,
        ignoreRefs: true
      }],
      "react/jsx-no-comment-textnodes": "error",
      "react/jsx-no-duplicate-props": ["error", {
        ignoreCase: true
      }],
      "react/jsx-no-target-blank": ["error", {
        allowReferrer: false
      }],
      "react/jsx-no-useless-fragment": ["error", {
        allowExpressions: true
      }],
      "react/jsx-pascal-case": "error",
      "react/jsx-props-no-spread-multi": "error",
      "react/jsx-props-no-spreading": "off",
      "react/jsx-uses-react": "off",
      "react/jsx-uses-vars": "error",
      "react/no-array-index-key": "warn",
      "react/no-children-prop": "error",
      "react/no-danger": "warn",
      "react/no-danger-with-children": "error",
      "react/no-deprecated": "error",
      "react/no-direct-mutation-state": "error",
      "react/no-find-dom-node": "error",
      "react/no-is-mounted": "error",
      "react/no-render-return-value": "error",
      "react/no-string-refs": "error",
      "react/no-unknown-property": "error",
      "react/no-unstable-nested-components": ["error", {
        allowAsProps: true
      }],
      "react/no-unused-prop-types": "off",
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react/require-render-return": "error",
      "react/self-closing-comp": ["error", {
        component: true,
        html: true
      }],
      "react/sort-comp": "off",
      "react/state-in-constructor": "off",
      "react/void-dom-elements-no-children": "error",

      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",

      "react-refresh/only-export-components": ["warn", {
        allowConstantExport: true,
        allowExportNames: [
          "loader",
          "action",
          "meta",
          "links",
          "headers",
          "shouldRevalidate",
          "handle"
        ]
      }]
    }
  },

  {
    files: ["**/*.{js,jsx,ts,tsx}"],

    rules: {
      "no-restricted-globals": ["error",
        {
          name: "event",
          message: "Use an explicitly named event parameter instead of the global event."
        },
        {
          name: "name",
          message: "Avoid using the browser global name as a variable."
        }
      ]
    }
  }
];

export default reactConfig;
