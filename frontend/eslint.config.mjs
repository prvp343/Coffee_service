import js from "@eslint/js";
import globals from "globals";

export default [
    {
        ignores: ["node_modules/**", "dist/**"]
    },
    {
        files: ["**/*.{js,jsx}"],
        ...js.configs.recommended,
        languageOptions: {
            sourceType: "module",
            globals: globals.browser,
            parserOptions: {
                ecmaFeatures: {
                    jsx: true
                }
            }
        }
    }
];