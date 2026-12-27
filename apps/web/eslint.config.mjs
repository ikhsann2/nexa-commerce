import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...coreWebVitals,
  ...typescript,
  { ignores: [".next/**", "node_modules/**", "test-results/**", "playwright-report/**"] },
  {
    // Lapisan domain harus murni: tidak boleh bergantung pada UI atau layanan.
    files: ["src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: ["@/components/*", "@/features/*", "@/services/*", "react", "next/*"] },
      ],
    },
  },
];

export default config;
