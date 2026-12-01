import { defineConfig } from "vitest/config";

// The test clients connect to the servers these tests start themselves, which use self-signed certificates: see tests/setup-client-trust.ts.
export default defineConfig({
  test: {
    setupFiles: ["./tests/setup-client-trust.ts"],
  },
});
