import ts from "typescript-eslint";
export default [
  { ignores: ["**/.next/**", "**/next-env.d.ts"] },
  ...ts.configs.recommended,
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
  {
    files: ["apps/**/*.ts", "apps/**/*.tsx", "packages/**/*.ts"],
    ignores: ["apps/api/postgres-queue.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["pg-boss", "pg-boss/*"],
              message:
                "Use JobQueue. Only the PostgreSQL adapter may import pg-boss.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "ImportExpression[source.value=/^pg-boss(\\/|$)/]",
          message: "Use JobQueue instead of loading pg-boss directly.",
        },
      ],
    },
  },
];
