// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
import { defineConfig } from "vitest/config";

// The test clients connect to the servers these tests start themselves, which use self-signed certificates: see tests/setup-client-trust.ts.
export default defineConfig({
  test: {
    setupFiles: ["./tests/setup-client-trust.ts"],
    // Most tests read with an anonymous session, which is off unless asked for; the tests of the default unset it themselves.
    env: { OPCUA_ALLOW_ANONYMOUS: "1" },
  },
});
