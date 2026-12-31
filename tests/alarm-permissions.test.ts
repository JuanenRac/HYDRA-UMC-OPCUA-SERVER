// =============================================================================
// HYDRA-UMC OPCUA SERVER - tests/alarm-permissions.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// What a read-only account may not do to the alarms and to the properties the library adds, against a real server and a real client, and that a
// feed that cannot update an alarm never ends the process.
// =============================================================================
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AttributeIds, DataType, MessageSecurityMode, OPCUAClient, SecurityPolicy, UserTokenType, Variant } from "node-opcua";
import type { ClientSession, OPCUAServer, UserIdentityInfo } from "node-opcua";
import { buildAddressSpaceServer } from "../src/server.js";
import { startFaultPolling } from "../src/faults.js";

process.env.OPCUA_AUTO_ACCEPT = "1";

const viewer: UserIdentityInfo = { type: UserTokenType.UserName, userName: "scada-viewer", password: "viewer-test-only-credential" };
const DISABLE = "ns=0;i=9028";

describe("a read-only session", () => {
  let server: OPCUAServer;
  let client: OPCUAClient;
  let session: ClientSession;

  beforeAll(async () => {
    const names = ["OPCUA_ADMIN_USERNAME", "OPCUA_ADMIN_PASSWORD", "OPCUA_VIEWER_USERNAME", "OPCUA_VIEWER_PASSWORD"];
    const previous = names.map((name) => process.env[name]);
    process.env.OPCUA_ADMIN_USERNAME = "hydra-admin";
    process.env.OPCUA_ADMIN_PASSWORD = "admin-test-only-credential";
    process.env.OPCUA_VIEWER_USERNAME = "scada-viewer";
    process.env.OPCUA_VIEWER_PASSWORD = "viewer-test-only-credential";
    try {
      server = (await buildAddressSpaceServer(0, { faultAlarms: true })).server;
    } finally {
      names.forEach((name, i) => {
        if (previous[i] === undefined) delete process.env[name];
        else process.env[name] = previous[i];
      });
    }
    client = OPCUAClient.create({ endpointMustExist: false, securityMode: MessageSecurityMode.SignAndEncrypt, securityPolicy: SecurityPolicy.Basic256Sha256 });
    await client.connect(server.getEndpointUrl());
    session = await client.createSession(viewer);
  });
  afterAll(async () => {
    await session?.close();
    await client?.disconnect();
    await server?.shutdown();
  });

  it("cannot disable an alarm", async () => {
    for (const alarm of ["McuAlarm", "UrtcAlarm"]) {
      const result = await session.call({ objectId: `ns=2;s=HydraNode_1.${alarm}`, methodId: DISABLE, inputArguments: [] });
      expect(result.statusCode.name, alarm).toBe("BadUserAccessDenied");
    }
  });

  it("cannot rewrite the range of the spindle temperature", async () => {
    const result = await session.write({
      nodeId: "ns=2;s=HydraNode_1.SpindleTemp-EURange",
      attributeId: AttributeIds.Value,
      value: { value: new Variant({ dataType: DataType.Double, value: 1 }) },
    });
    expect(result.isGood()).toBe(false);
  });
});

describe("a fault feed that cannot update the alarms", () => {
  it("does not end in a rejected promise", async () => {
    const unhandled: unknown[] = [];
    const listen = (reason: unknown) => unhandled.push(reason);
    process.on("unhandledRejection", listen);
    const doFetch = (async () => new Response("{}", { status: 500 })) as unknown as typeof fetch;
    let calls = 0;
    const stop = startFaultPolling(
      { url: "http://feed.test/faults", intervalMs: 1000 },
      {
        apply: () => {
          calls += 1;
          throw new Error("condition is not enabled");
        },
      },
      doFetch,
    );
    await new Promise((resolve) => setTimeout(resolve, 100));
    stop();
    process.off("unhandledRejection", listen);
    expect(calls).toBe(1);
    expect(unhandled).toEqual([]);
  });
});
