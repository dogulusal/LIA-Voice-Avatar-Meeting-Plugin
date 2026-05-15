import { defineWorkspace } from "vitest/config";

export default defineWorkspace([
  {
    test: {
      name: "unit",
      include: ["packages/core/tests/**/*.test.ts", "packages/ui/src/__tests__/**/*.test.tsx"],
      exclude: ["**/integration/**", "**/snapshot/**", "**/scenario/**"],
      setupFiles: ["packages/ui/src/__tests__/setup.ts"],
    },
  },
  {
    test: {
      name: "integration",
      include: ["packages/core/tests/integration/**/*.test.ts"],
    },
  },
  {
    test: {
      name: "scenario",
      include: ["packages/core/tests/scenario/**/*.test.ts"],
    },
  },
  {
    test: {
      name: "snapshot",
      include: ["packages/core/tests/snapshot/**/*.test.ts"],
    },
  },
]);
