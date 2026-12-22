// =============================================================================
// HYDRA-UMC OPCUA SERVER - tests/limits-edges.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// =============================================================================
// Deterministic boundary and failure cases of the pure helpers: the roster
// walk, the strict port parsing, the health port and the metrics text.

import { describe, expect, it } from "vitest";
import { healthPortFromEnv, renderMetrics, type HealthSnapshot } from "../src/health.js";
import { resolveListenPort } from "../src/portConfig.js";
import { rosterFromSettings } from "../src/robotRoster.js";

function manyRobots(count: number): unknown {
  return { controllers: [{ id: "c", robots: Array.from({ length: count }, (_, id) => ({ id })) }] };
}

describe("rosterFromSettings limits", () => {
  it("keeps exactly 1000 robots and drops the rest", () => {
    expect(rosterFromSettings(manyRobots(1000)).robots).toHaveLength(1000);
    const over = rosterFromSettings(manyRobots(1001)).robots;
    expect(over).toHaveLength(1000);
    expect(over[999]?.robot_id).toBe(999);
  });

  it("stops at the cap across several controllers", () => {
    const roster = rosterFromSettings({
      controllers: [
        { id: "a", robots: Array.from({ length: 600 }, (_, id) => ({ id })) },
        { id: "b", robots: Array.from({ length: 600 }, (_, id) => ({ id })) },
        { id: "c", robots: [{ id: 1 }] },
      ],
    });
    expect(roster.robots).toHaveLength(1000);
    expect(roster.robots.filter((r) => r.controller_id === "b")).toHaveLength(400);
    expect(roster.robots.some((r) => r.controller_id === "c")).toBe(false);
  });

  it("accepts a controller id of 100 characters and replaces one of 101 or an empty one", () => {
    const long100 = "x".repeat(100);
    const id = (value: unknown) => rosterFromSettings({ controllers: [{ id: value, robots: [{ id: 0 }] }] }).robots[0]?.controller_id;
    expect(id(long100)).toBe(long100);
    expect(id("x".repeat(101))).toBe("controller-1");
    expect(id("")).toBe("controller-1");
    expect(id(42)).toBe("controller-1");
  });

  it("numbers the fallback id by position, counting skipped controllers", () => {
    const roster = rosterFromSettings({ controllers: [null, 7, { robots: [{ id: 3 }] }] });
    expect(roster.robots).toEqual([{ controller_id: "controller-3", robot_id: 3, online: false, playback: "idle" }]);
  });

  it("falls back to controllerId when id is missing", () => {
    const roster = rosterFromSettings({ controllers: [{ controllerId: "alt", robots: [{ id: 1 }] }] });
    expect(roster.robots[0]?.controller_id).toBe("alt");
  });

  it("accepts robot id 0 and refuses fractions, negatives, NaN and infinity", () => {
    const ids = [0, 1.5, -1, Number.NaN, Number.POSITIVE_INFINITY, "3", null].map((id) => ({ id }));
    const roster = rosterFromSettings({ controllers: [{ id: "c", robots: ids }] });
    expect(roster.robots.map((r) => r.robot_id)).toEqual([0]);
  });

  it("takes only a strict true as online and applies finished > paused > playing", () => {
    const robot = (online: unknown, playbackState: unknown) => ({ id: 1, online, playbackState });
    const walk = (r: unknown) => rosterFromSettings({ controllers: [{ id: "c", robots: [r] }] }).robots[0];
    expect(walk(robot("true", null))?.online).toBe(false);
    expect(walk(robot(1, null))?.online).toBe(false);
    expect(walk(robot(true, { isPlaying: true, isPaused: true }))?.playback).toBe("paused");
    expect(walk(robot(true, { isPlaying: true, isPaused: true, isFinished: true }))?.playback).toBe("finished");
    expect(walk(robot(true, { isPlaying: "yes" }))?.playback).toBe("idle");
    expect(walk(robot(true, [true]))?.playback).toBe("idle");
  });

  it("never throws on hostile shapes", () => {
    for (const input of [undefined, null, 0, "x", [], { controllers: null }, { controllers: [[]] }, { controllers: [{ robots: "no" }] }]) {
      expect(rosterFromSettings(input).robots).toEqual([]);
      expect(rosterFromSettings(input).schema_version).toBe("1.0");
    }
  });
});

describe("resolveListenPort limits", () => {
  const port = (env: Record<string, string>) => resolveListenPort(env, "SVC", "SVC_PORT", 9);

  it("accepts 1 and 65535", () => {
    expect(port({ SVC_PORT: "1" })).toEqual({ port: 1, source: "specific" });
    expect(port({ SVC_PORT: "65535" })).toEqual({ port: 65535, source: "specific" });
  });

  it("stops the start for a set value outside the range or not an integer", () => {
    for (const bad of ["0", "65536", "-1", "1.5", "abc", "1e9"]) {
      expect(() => port({ SVC_PORT: bad }), bad).toThrow(/SVC: SVC_PORT must be an integer in 1\.\.65535/);
    }
  });

  it("does not fall back to PORT when the specific value is invalid", () => {
    expect(() => port({ SVC_PORT: "x", PORT: "4000" })).toThrow(/SVC_PORT/);
  });

  it("treats blank values as unset and uses the default", () => {
    expect(port({ SVC_PORT: "  ", PORT: "" })).toEqual({ port: 9, source: "default" });
  });

  it("uses the shared PORT with a warning, and refuses an invalid shared PORT", () => {
    const r = port({ PORT: "4000" });
    expect(r.port).toBe(4000);
    expect(r.source).toBe("PORT");
    expect(r.warning).toContain("SVC_PORT");
    expect(() => port({ PORT: "70000" })).toThrow(/PORT must be an integer/);
  });
});

describe("healthPortFromEnv limits", () => {
  it("is not configured when unset or blank", () => {
    expect(healthPortFromEnv({})).toBeNull();
    expect(healthPortFromEnv({ OPCUA_HEALTH_PORT: "   " })).toBeNull();
  });

  it("accepts the range ends and defaults the host to loopback", () => {
    expect(healthPortFromEnv({ OPCUA_HEALTH_PORT: "1" })).toEqual({ port: 1, host: "127.0.0.1" });
    expect(healthPortFromEnv({ OPCUA_HEALTH_PORT: "65535", OPCUA_HEALTH_HOST: " 0.0.0.0 " })).toEqual({ port: 65535, host: "0.0.0.0" });
    expect(healthPortFromEnv({ OPCUA_HEALTH_PORT: "80", OPCUA_HEALTH_HOST: "  " })?.host).toBe("127.0.0.1");
  });

  it("throws for values outside 1..65535 or not whole", () => {
    for (const bad of ["0", "65536", "-3", "2.5", "nope"]) {
      expect(() => healthPortFromEnv({ OPCUA_HEALTH_PORT: bad }), bad).toThrow(/OPCUA_HEALTH_PORT must be an integer/);
    }
  });
});

describe("renderMetrics", () => {
  const snapshot: HealthSnapshot = {
    version: "0.0.0",
    sessions: 2,
    subscriptions: 3,
    rejectedSessions: 4,
    cumulatedSessions: 5,
    failedLogins: 6,
    loginLocked: true,
    robots: 7,
    activeRobots: 8,
    liveRobots: 9,
    swarmOnline: false,
    source: "ok",
  };

  it("writes every value and turns booleans into 0 or 1", () => {
    const text = renderMetrics(snapshot);
    expect(text).toContain("\nhydra_opcua_sessions 2\n");
    expect(text).toContain("\nhydra_opcua_sessions_rejected_total 4\n");
    expect(text).toContain("\nhydra_opcua_login_locked 1\n");
    expect(text).toContain("\nhydra_opcua_swarm_online 0\n");
    expect(text.endsWith("\n")).toBe(true);
  });

  it("reports the source as unreadable only for 'unreadable'", () => {
    expect(renderMetrics({ ...snapshot, source: "unreadable" })).toContain("\nhydra_opcua_source_readable 0\n");
    expect(renderMetrics({ ...snapshot, source: "not configured" })).toContain("\nhydra_opcua_source_readable 1\n");
    expect(renderMetrics({ ...snapshot, source: "ok" })).toContain("\nhydra_opcua_source_readable 1\n");
  });

  it("gives each metric exactly one HELP and one TYPE line", () => {
    const text = renderMetrics(snapshot);
    const names = [...text.matchAll(/^# TYPE (\S+) (counter|gauge)$/gm)].map((m) => m[1]);
    expect(names.length).toBe(12);
    expect(new Set(names).size).toBe(12);
    expect(text.match(/^# HELP /gm)).toHaveLength(12);
  });
});
