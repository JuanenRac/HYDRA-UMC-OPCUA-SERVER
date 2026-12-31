// =============================================================================
// HYDRA-UMC OPCUA SERVER - tests/reported-values.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// What a client is told when something is unknown or odd: the robot count, an alarm that does not change, the limits of
// an aggregate, two fleet messages that clash and a broker that refuses the subscription.
// =============================================================================
import net from "node:net";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { StatusCodes } from "node-opcua";
import { buildAddressSpaceServer } from "../src/server.js";
import { summarizeFaults } from "../src/faults.js";
import { computeAggregate, planIntervals } from "../src/historyProcessed.js";
import { subscribe } from "../src/mqttClient.js";

process.env.OPCUA_AUTO_ACCEPT = "1";

describe("aggregates", () => {
  it("refuse an interval under one millisecond instead of building intervals without end", () => {
    const late = Date.UTC(9999, 0, 1);
    expect(planIntervals(late, late + 1, 0.001, 1000)).toBe(StatusCodes.BadInvalidArgument);
  });

  it("find the minimum and the maximum of very many points", () => {
    const points = Array.from({ length: 200_000 }, (_, i) => ({ timestamp: i, value: i }));
    const interval = { low: 0, high: 200_000, stamp: 0, partial: false };
    expect(computeAggregate("minimum", points, interval, false).value).toBe(0);
    expect(computeAggregate("maximum", points, interval, false).value).toBe(199_999);
  });
});

describe("on a real server", () => {
  let built: Awaited<ReturnType<typeof buildAddressSpaceServer>>;

  beforeAll(async () => {
    built = await buildAddressSpaceServer(0, { methods: null, faultAlarms: true, bridges: false, fleet: true });
  });
  afterAll(async () => {
    await built?.server.shutdown();
  });

  const node = (id: string): any => built.server.engine.addressSpace!.findNode(`ns=2;s=${id}`);

  it("says the robot count is unknown before the first list and uncertain while it is stale", () => {
    const count = () => node("HydraNode_1.ActiveRobotCount").readValue().statusCode;
    expect(count().value).toBe(StatusCodes.BadWaitingForInitialData.value);
    built.setRobots([], { stale: true });
    expect(count().value).toBe(StatusCodes.BadWaitingForInitialData.value);
    built.setRobots([], { stale: false, observedAtMs: Date.now() });
    expect(count().value).toBe(StatusCodes.Good.value);
    built.setRobots([], { stale: true });
    expect(count().value).toBe(StatusCodes.UncertainNoCommunicationLastUsableValue.value);
  });

  it("raises an alarm event only when something changes", () => {
    const raised = vi.spyOn(built.faultAlarms!.alarms.mcu as any, "raiseNewCondition");
    const quiet = summarizeFaults({ faults: [] });
    built.faultAlarms!.apply(quiet);
    built.faultAlarms!.apply(quiet);
    built.faultAlarms!.apply(quiet);
    expect(raised).toHaveBeenCalledTimes(1);
  });

  it("leaves out a fleet node that clashes with an earlier message and keeps applying the rest", () => {
    const at = Date.now();
    built.setFleet({ vehicle: "v", observedAtMs: at, nodes: [{ path: "Fleet/v/a", type: "Double", value: 1 }] });
    built.setFleet({ vehicle: "v", observedAtMs: at, nodes: [{ path: "Fleet/v/a/b", type: "Double", value: 2 }, { path: "Fleet/v/c", type: "Double", value: 3 }] });
    expect(node("Fleet.v.c").readValue().value.value).toBe(3);
    expect(built.fleetCount()).toBe(2);
  });
});

describe("a broker that refuses the subscription", () => {
  it("is not reported as connected", async () => {
    const broker = net.createServer((socket) => {
      socket.on("data", (data) => {
        const type = (data as Buffer)[0]! >> 4;
        if (type === 1) socket.write(Buffer.from([0x20, 2, 0, 0]));
        if (type === 8) socket.write(Buffer.from([0x90, 3, 0, 1, 0x80]));
      });
      socket.on("error", () => undefined);
    });
    await new Promise<void>((resolve) => broker.listen(0, "127.0.0.1", resolve));
    const states: boolean[] = [];
    const reasons: (string | undefined)[] = [];
    const subscriber = subscribe({ host: "127.0.0.1", port: (broker.address() as net.AddressInfo).port, clientId: "test" } as any, ["Fleet/#"], () => undefined, (connected, reason) => {
      states.push(connected);
      reasons.push(reason);
    });
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(subscriber.connected()).toBe(false);
    expect(states).not.toContain(true);
    subscriber.stop();
    await new Promise<void>((resolve) => broker.close(() => resolve()));
  });
});
