/** Gateway configuration: gateway.config.yaml (or GATEWAY_CONFIG) + environment overrides. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";

export interface Interpretation {
  includeCoreInfrastructure: boolean;
  typeIds: "short" | "nsu";
  schemaInheritance: "resolved" | "allOf";
  int64: "string" | "number";
  enums: "number" | "name";
  relationshipsShape: "arrays" | "mixed";
  infoEnvelope: "wrapped" | "bare";
  synthesizeFlow: boolean;
  quality: "detailed" | "base";
  componentsShape: "flat" | "nested";
  /** NodeId (nsu= form) of the Object to present as the single i3X root; "" = off (every child of Objects is a root). */
  singleRoot: string;
  /** Display name of the gateway ObjectType the single root is re-typed to (gateway:<name>). */
  singleRootType: string;
  /** How one parent is chosen among several hierarchical paths: wg = the WG "Choosing a Parent" steps (determining-opc-relationship-mapping-proposal.md) | ranked = composition > non-folder > depth > NodeId. */
  parentSelection: "wg" | "ranked";
  /** wg only: inline marker added to the namespace prefix of secondary-parent relationships (UA-parent:OrganizedBy); "" = metadata only. */
  secondaryParentMarker: string;
}
export interface Config {
  opcua: { endpoint: string };
  http: { port: number; host: string; basePath: string; serverName: string; readOnly?: boolean };
  subscriptions: { ttlSeconds: number; queueLimit: number; samplingMs: number; maxSubscriptions: number; maxStreamBufferBytes: number };
  /** Server limits that keep one client from exhausting memory (shared public endpoints). */
  limits: { historyMaxValues: number };
  interpretation: Interpretation;
}

const here = path.dirname(fileURLToPath(import.meta.url));
export const GATEWAY_VERSION = "0.5.0";

export function loadConfig(): Config {
  const file = process.env.GATEWAY_CONFIG ?? path.join(here, "../gateway.config.yaml");
  const c = parse(fs.readFileSync(file, "utf8")) as Config;
  const env = process.env;
  if (env.OPCUA_ENDPOINT) c.opcua.endpoint = env.OPCUA_ENDPOINT;
  if (env.GATEWAY_PORT) c.http.port = Number(env.GATEWAY_PORT);
  if (env.GATEWAY_HOST) c.http.host = env.GATEWAY_HOST;
  if (env.GATEWAY_BASE_PATH !== undefined) c.http.basePath = env.GATEWAY_BASE_PATH;
  if (env.GATEWAY_READ_ONLY !== undefined) c.http.readOnly = env.GATEWAY_READ_ONLY === "1" || env.GATEWAY_READ_ONLY === "true";
  c.http.readOnly = !!c.http.readOnly;
  // limits: defaults if the YAML predates them, then environment overrides (positive integers only)
  c.subscriptions.maxSubscriptions ??= 1000;
  c.subscriptions.maxStreamBufferBytes ??= 1024 * 1024;
  c.limits ??= { historyMaxValues: 100_000 };
  c.limits.historyMaxValues ??= 100_000;
  const int = (name: string, set: (n: number) => void) => {
    const v = env[name];
    if (v === undefined || v === "") return;
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0) throw new Error(`${name} must be a positive integer, got "${v}"`);
    set(n);
  };
  int("GATEWAY_SUB_TTL_SECONDS", (n) => (c.subscriptions.ttlSeconds = n));
  int("GATEWAY_SUB_QUEUE_LIMIT", (n) => (c.subscriptions.queueLimit = n));
  int("GATEWAY_MAX_SUBSCRIPTIONS", (n) => (c.subscriptions.maxSubscriptions = n));
  int("GATEWAY_STREAM_BUFFER_BYTES", (n) => (c.subscriptions.maxStreamBufferBytes = n));
  int("GATEWAY_HISTORY_MAX_VALUES", (n) => (c.limits.historyMaxValues = n));
  c.http.basePath = (c.http.basePath ?? "").replace(/\/+$/, "");
  // interpretation switches: I3X_<KEY>=value, e.g. I3X_ENUMS=name
  for (const k of Object.keys(c.interpretation) as Array<keyof Interpretation>) {
    const v = env[`I3X_${k.replace(/[A-Z]/g, (m) => "_" + m).toUpperCase()}`];
    if (v !== undefined) (c.interpretation as any)[k] = typeof c.interpretation[k] === "boolean" ? v === "true" : v;
  }
  c.interpretation.singleRoot ??= "";
  c.interpretation.singleRootType ||= "Enterprise";
  c.interpretation.parentSelection ||= "wg";
  c.interpretation.secondaryParentMarker ??= "parent";
  return c;
}
