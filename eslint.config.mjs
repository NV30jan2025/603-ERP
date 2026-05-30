import { defineConfig, globalIgnores } from "eslint/config";

const eslintConfig = defineConfig([
  globalIgnores([
    "node_modules/**",
    "dist/**",
    "build/**",
    ".next/**",
    "out/**",
    "scratch/**",
    "test*.js",
    "test*.mjs",
    "test*.ts",
    "test-*.js",
    "test-*.mjs",
    "test-*.ts",
  ]),
]);

export default eslintConfig;
