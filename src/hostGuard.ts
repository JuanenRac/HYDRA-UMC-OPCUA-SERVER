// =============================================================================
// HYDRA-UMC-OPCUA-SERVER - src/hostGuard.ts
// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// =============================================================================
// Refuse a request that reached an open service on loopback under somebody else's name.
//
// A service that listens on loopback with no token trusts that only this machine calls it. A browser on this machine breaks that: any web page
// can point its own domain at 127.0.0.1 (DNS rebinding) and then read and post to the service as if it were part of that site. The browser
// still says which name it asked for, in the Host header, and where the page came from, in Origin. So, while no credential is configured and
// the service listens on loopback, a request is served only when those headers name this machine (localhost, a loopback address, or a name
// listed in the environment variable HYDRA_UMC_OPCUA_SERVER_ALLOWED_HOSTS, comma separated); anything else gets 421. A service with a token, or one that listens on
// another address, is not affected.

import type { IncomingHttpHeaders, IncomingMessage, Server, ServerResponse } from "node:http";

export const ALLOWED_HOSTS_ENV = "HYDRA_UMC_OPCUA_SERVER_ALLOWED_HOSTS";

/** The name of a Host header or of the authority of an origin, without the port and the brackets, in lower case ("" when unreadable). */
function hostName(authority: string): string {
  const match = /^(?:\[([0-9a-fA-F:.]+)\]|([^\[\]:@/\\?#\s]*))(?::\d*)?$/.exec(authority.trim());
  return (match?.[1] ?? match?.[2] ?? "").toLowerCase().replace(/\.+$/, "");
}

function isLoopbackName(name: string): boolean {
  return name === "localhost" || name === "::1" || /^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(name);
}

/** "Host" or "Origin" when that header names something other than this machine, or null. A request without them is not a browser's. */
export function foreignHeader(headers: IncomingHttpHeaders, allowed: string = process.env[ALLOWED_HOSTS_ENV] ?? ""): "Host" | "Origin" | null {
  const listed = new Set(allowed.split(",").map(hostName).filter(Boolean));
  const ours = (name: string) => name !== "" && (isLoopbackName(name) || listed.has(name));
  if (headers.host !== undefined && !ours(hostName(headers.host))) return "Host";
  if (headers.origin !== undefined) {
    const authority = /^[a-z][a-z0-9+.-]*:\/\/([^/]*)/i.exec(headers.origin.trim())?.[1] ?? "";
    if (!ours(hostName(authority))) return "Origin";
  }
  return null;
}

/** Puts the check in front of every request of `server` when it listens on loopback (`listenHost`) and asks callers for no credential. */
export function guardServer(server: Server, listenHost: string, hasCredential: boolean): void {
  if (hasCredential || !isLoopbackName(listenHost.toLowerCase())) return;
  const handlers = server.listeners("request") as ((req: IncomingMessage, res: ServerResponse) => void)[];
  server.removeAllListeners("request");
  server.on("request", (req: IncomingMessage, res: ServerResponse) => {
    const header = foreignHeader(req.headers);
    if (header === null) {
      for (const handler of handlers) handler.call(server, req, res);
      return;
    }
    const body = JSON.stringify({ error: `the ${header} header does not name this machine (see ${ALLOWED_HOSTS_ENV})` });
    res.writeHead(421, { "content-type": "application/json", "content-length": Buffer.byteLength(body), connection: "close" });
    res.end(body);
  });
}
