// =============================================================================
// HYDRA-UMC OPCUA SERVER - tests/wholeNumber.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// =============================================================================
// Numbers read from the environment are plain ASCII digits: "0x50", "1e3",
// "80.0", "+80" and non-ASCII digits are not read as numbers.

import { describe, expect, it } from "vitest";
import { healthPortFromEnv } from "../src/health.js";
import { methodsConfigFromEnv } from "../src/methods.js";
import { resolveListenPort } from "../src/portConfig.js";
import { liveWindowFromEnv, resolvePort } from "../src/server.js";
import { wholeNumber } from "../src/wholeNumber.js";

const NOT_PLAIN = ["0x50", "1e3", "80.0", "+80", "8_0", "\u0668\u0660", "\uff18\uff10", "-1", "1".repeat(16), "", "  ", "abc"];

describe("wholeNumber", () => {
  it("reads plain digits, with the blanks around them ignored", () => {
    expect(wholeNumber("80")).toBe(80);
    expect(wholeNumber(" 4840 ")).toBe(4840);
    expect(wholeNumber("0")).toBe(0);
  });

  it("refuses every other notation", () => {
    for (const text of NOT_PLAIN) expect(wholeNumber(text), text).toBeNaN();
    expect(wholeNumber(undefined)).toBeNaN();
  });
});

describe("the settings that are whole numbers", () => {
  it("refuses a port written in another notation", () => {
    for (const text of ["0x50", "1e3", "80.0", "+80", "\u0668\u0660"]) {
      expect(() => resolveListenPort({ HYDRA_UMC_OPCUA_PORT: text }, "svc", "HYDRA_UMC_OPCUA_PORT", 4840), text).toThrow(/integer/);
      expect(() => healthPortFromEnv({ OPCUA_HEALTH_PORT: text }), text).toThrow(/integer/);
      expect(() => resolvePort(text), text).toThrow(/integer/);
    }
  });

  it("refuses a live window written in another notation", () => {
    for (const text of ["0x7d0", "2e3", "2000.0", "+2000"]) expect(() => liveWindowFromEnv({ HYDRA_UMC_OPCUA_LIVE_WINDOW_MS: text }), text).toThrow(/integer/);
    expect(liveWindowFromEnv({ HYDRA_UMC_OPCUA_LIVE_WINDOW_MS: "2000" })).toBe(2000);
  });

  it("keeps the default method timeout when it is not plain digits", () => {
    const base = { HYDRA_UMC_OPCUA_METHODS: "1", HYDRA_UMC_OPCUA_GATE_URL: "http://g:1", HYDRA_UMC_OPCUA_GATE_TOKEN: "t".repeat(20), HYDRA_UMC_OPCUA_JOBS_URL: "http://j:2", HYDRA_UMC_OPCUA_AUDIT_URL: "http://a:3", HYDRA_UMC_OPCUA_ESTOP_URL: "http://s:4" };
    for (const text of ["0x1388", "5e3", "5000.0", "+5000"]) expect(methodsConfigFromEnv({ ...base, HYDRA_UMC_OPCUA_METHOD_TIMEOUT_MS: text })?.timeoutMs, text).toBe(3000);
    expect(methodsConfigFromEnv({ ...base, HYDRA_UMC_OPCUA_METHOD_TIMEOUT_MS: "5000" })?.timeoutMs).toBe(5000);
  });
});
