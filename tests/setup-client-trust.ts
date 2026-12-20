// Copyright (C) 2026 JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
// GPL-3.0-or-later - see LICENSE
// The OPC UA clients of these tests connect to servers the tests start themselves, each with a self-signed certificate made on the spot.
// Newer releases of node-opcua refuse a server certificate the client does not trust yet (BadCertificateUntrusted), so every client the
// tests create gets a certificate store of its own (in the temporary folder) that accepts an unknown certificate. This is only in the
// tests: the server of this project keeps its own store, whose setting is the one chosen by `OPCUA_AUTO_ACCEPT` and is checked in hardening.test.ts.
import os from "node:os";
import path from "node:path";
import { OPCUACertificateManager, OPCUAClient, type OPCUAClientOptions } from "node-opcua";

const clientCertificateManager = new OPCUACertificateManager({
  name: "TestClientPKI",
  rootFolder: path.join(os.tmpdir(), `hydra-opcua-test-client-pki-${process.pid}`),
  automaticallyAcceptUnknownCertificate: true,
});
await clientCertificateManager.initialize();

const create = OPCUAClient.create.bind(OPCUAClient);
(OPCUAClient as unknown as { create: (options: OPCUAClientOptions) => OPCUAClient }).create = (options: OPCUAClientOptions) =>
  create({ clientCertificateManager, ...options });
