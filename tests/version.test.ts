// =============================================================================
// HYDRA-UMC OPCUA SERVER - tests/version.test.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
//
// The version shown by the service is the one in package.json, found next to the working directory or one level above the entry file; a package.json that is missing,
// damaged or without a version never stops the start, and the answer is read once and kept. Every case loads the module afresh because of that.
// =============================================================================

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const folders: string[] = [];
const entry = process.argv[1];

function folderWith(packageJson: string | undefined): string {
  const folder = mkdtempSync(path.join(tmpdir(), "hydra-version-"));
  folders.push(folder);
  if (packageJson !== undefined) writeFileSync(path.join(folder, "package.json"), packageJson, "utf-8");
  return folder;
}

async function freshRead(): Promise<string> {
  vi.resetModules();
  const { readPackageVersion } = await import("../src/version.js");
  return readPackageVersion();
}

beforeEach(() => {
  // by default neither candidate holds a package.json
  const empty = folderWith(undefined);
  mkdirSync(path.join(empty, "bin"));
  vi.spyOn(process, "cwd").mockReturnValue(empty);
  process.argv[1] = path.join(empty, "bin", "server.js");
});

afterEach(() => {
  vi.restoreAllMocks();
  process.argv[1] = entry;
  for (const folder of folders.splice(0)) rmSync(folder, { recursive: true, force: true });
});

describe("readPackageVersion", () => {
  it("reads the package.json of the working directory", async () => {
    vi.spyOn(process, "cwd").mockReturnValue(folderWith(JSON.stringify({ version: "1.2.3" })));
    expect(await freshRead()).toBe("1.2.3");
  });

  it("reads the package.json one level above the entry file when the working directory has none", async () => {
    const root = folderWith(JSON.stringify({ version: "4.5.6" }));
    mkdirSync(path.join(root, "dist"));
    process.argv[1] = path.join(root, "dist", "server.cjs");
    expect(await freshRead()).toBe("4.5.6");
  });

  it("goes on to the second candidate when the first has no usable version", async () => {
    vi.spyOn(process, "cwd").mockReturnValue(folderWith(JSON.stringify({ version: "" })));
    const root = folderWith(JSON.stringify({ version: "7.8.9" }));
    mkdirSync(path.join(root, "dist"));
    process.argv[1] = path.join(root, "dist", "server.cjs");
    expect(await freshRead()).toBe("7.8.9");
  });

  it.each([
    ["has no version", JSON.stringify({ name: "x" })],
    ["has an empty version", JSON.stringify({ version: "" })],
    ["has a version that is not text", JSON.stringify({ version: 3 })],
    ["is not JSON", "{broken"],
    ["is empty", ""],
  ])("falls back to 0.0.0 when the package.json %s", async (_label, content) => {
    vi.spyOn(process, "cwd").mockReturnValue(folderWith(content));
    expect(await freshRead()).toBe("0.0.0");
  });

  it("falls back to 0.0.0 when there is no package.json at all, and without an entry file", async () => {
    expect(await freshRead()).toBe("0.0.0");
    process.argv[1] = "";
    expect(await freshRead()).toBe("0.0.0");
  });

  it("keeps the first answer for the rest of the process", async () => {
    const folder = folderWith(JSON.stringify({ version: "1.0.0" }));
    vi.spyOn(process, "cwd").mockReturnValue(folder);
    vi.resetModules();
    const { readPackageVersion } = await import("../src/version.js");
    expect(readPackageVersion()).toBe("1.0.0");
    writeFileSync(path.join(folder, "package.json"), JSON.stringify({ version: "2.0.0" }), "utf-8");
    expect(readPackageVersion()).toBe("1.0.0");
  });
});
