// =============================================================================
// HYDRA-UMC-OPCUA-SERVER - tests/hostGuard.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// =============================================================================
import { createServer, request } from "node:http";
import type { AddressInfo } from "node:net";
import { describe, expect, it } from "vitest";
import { foreignHeader, guardServer } from "../src/hostGuard.js";

async function ask(listenHost: string, hasCredential: boolean, headers: Record<string, string>): Promise<number> {
  const server = createServer((_req, res) => res.end("served"));
  guardServer(server, listenHost, hasCredential);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const { port } = server.address() as AddressInfo;
    return await new Promise<number>((resolve, reject) => {
      const call = request({ host: "127.0.0.1", port, headers }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      });
      call.on("error", reject);
      call.end();
    });
  } finally {
    server.close();
  }
}

describe("host guard", () => {
  it("accepts the names of this machine", () => {
    for (const host of ["localhost", "LocalHost:80", "localhost.", "127.0.0.1:9", "[::1]:9"]) expect(foreignHeader({ host }, "")).toBeNull();
    expect(foreignHeader({}, "")).toBeNull();
    expect(foreignHeader({ host: "localhost", origin: "http://localhost:3000" }, "")).toBeNull();
  });

  it("refuses other names", () => {
    for (const host of ["", "evil.example", "localhost.evil.example", "10.0.0.5:80", "::1", "user@localhost"]) expect(foreignHeader({ host }, ""), host).toBe("Host");
    for (const origin of ["null", "http://evil.example", "localhost"]) expect(foreignHeader({ host: "localhost", origin }, ""), origin).toBe("Origin");
    expect(foreignHeader({ host: "cell.local:80" }, " cell.local ,other")).toBeNull();
  });

  it("answers 421 on an open loopback service only", async () => {
    expect(await ask("127.0.0.1", false, { host: "evil.example" })).toBe(421);
    expect(await ask("127.0.0.1", false, { host: "localhost" })).toBe(200);
    expect(await ask("127.0.0.1", true, { host: "evil.example" })).toBe(200);
    expect(await ask("0.0.0.0", false, { host: "evil.example" })).toBe(200);
  });
});
