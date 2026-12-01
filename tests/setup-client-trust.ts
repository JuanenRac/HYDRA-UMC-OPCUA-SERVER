// The OPC UA clients of these tests connect to servers the tests start themselves, each with a self-signed certificate made on the spot.
// Newer releases of node-opcua refuse a server certificate the client does not trust yet (BadCertificateUntrusted), so the default
// certificate store the test clients share is told to accept an unknown certificate. This is only in the tests: the server of this
// project keeps its own store, whose setting is the one chosen by `autoAcceptCertificates` and is checked in hardening.test.ts.
import { getDefaultCertificateManager } from "node-opcua";

getDefaultCertificateManager("PKI").automaticallyAcceptUnknownCertificate = true;
