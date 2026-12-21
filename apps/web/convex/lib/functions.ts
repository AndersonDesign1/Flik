/**
 * The only place Convex functions are built. Every query, mutation and action
 * in this app comes from here, never from `../_generated/server`, so each one
 * runs with a database, file storage and people lookup that are fenced to the
 * caller's realm (see `./realm`). A test fails the build if a module imports
 * the raw builders, and a table with no realm rules can't be read at all.
 *
 * What the fence guarantees, whatever the function body does:
 * - reads only return rows from the caller's realm, so `get` on a row from the
 *   other realm gives null and queries skip those rows;
 * - inserts are stamped with the caller's realm;
 * - patch, replace and delete fail on rows from the other realm, and no write
 *   can change a row's realm;
 * - demo callers can't upload, store or delete files.
 */

import type {
  GenericDatabaseReader,
  GenericDatabaseWriter,
  StorageActionWriter,
  StorageWriter,
  TableNamesInDataModel,
} from "convex/server";
import {
  customAction,
  customCtx,
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import type { Rules } from "convex-helpers/server/rowLevelSecurity";
import {
  wrapDatabaseReader,
  wrapDatabaseWriter,
} from "convex-helpers/server/rowLevelSecurity";
import type { DataModel } from "../_generated/dataModel";
import type {
  ActionCtx as RawActionCtx,
  MutationCtx as RawMutationCtx,
  QueryCtx as RawQueryCtx,
} from "../_generated/server";
import {
  action as rawAction,
  internalAction as rawInternalAction,
  internalMutation as rawInternalMutation,
  internalQuery as rawInternalQuery,
  mutation as rawMutation,
  query as rawQuery,
} from "../_generated/server";
import { authComponent } from "../auth";
import schema from "../schema";
import type { Realm } from "./realm";
import { demoOff, inRealm, realmForEmail, realmTag } from "./realm";

type TableName = TableNamesInDataModel<DataModel>;

/** Every app table. Tables added to the schema join this list by themselves. */
export const REALM_TABLES = Object.keys(schema.tables) as TableName[];

function realmRules(realm: Realm): Rules<unknown, DataModel> {
  const own = async (_ctx: unknown, doc: { realm?: "demo" }) =>
    inRealm(doc, realm);
  const rules: Rules<unknown, DataModel> = {};
  for (const table of REALM_TABLES) {
    rules[table] = { insert: own, modify: own, read: own };
  }
  return rules;
}

const RLS_CONFIG = { defaultPolicy: "deny" } as const;

export function scopeReader(
  db: GenericDatabaseReader<DataModel>,
  realm: Realm
): GenericDatabaseReader<DataModel> {
  return wrapDatabaseReader({}, db, realmRules(realm), RLS_CONFIG);
}

function hasRealmKey(value: unknown): value is { realm?: unknown } {
  return typeof value === "object" && value !== null && "realm" in value;
}

export function scopeWriter(
  db: GenericDatabaseWriter<DataModel>,
  realm: Realm
): GenericDatabaseWriter<DataModel> {
  const fenced = wrapDatabaseWriter({}, db, realmRules(realm), RLS_CONFIG);
  const tag = realmTag(realm);

  function stamp<T>(value: T): T {
    if (hasRealmKey(value) && value.realm !== tag) {
      throw new Error("A row can't move between live and demo.");
    }
    return tag ? { ...value, realm: tag } : value;
  }

  // Keep every other method of the fenced writer, and route the three that
  // take a new value through the realm stamp.
  const scoped = Object.create(fenced) as GenericDatabaseWriter<DataModel>;
  scoped.insert = (async (table: TableName, value: never) =>
    fenced.insert(table, stamp(value))) as typeof fenced.insert;
  scoped.patch = (async (...args: unknown[]) => {
    if (hasRealmKey(args.at(-1))) {
      throw new Error("A row can't move between live and demo.");
    }
    return await (fenced.patch as (...a: unknown[]) => Promise<void>)(...args);
  }) as typeof fenced.patch;
  scoped.replace = (async (...args: unknown[]) => {
    const values = [...args];
    values[values.length - 1] = stamp(values.at(-1));
    return await (fenced.replace as (...a: unknown[]) => Promise<void>)(
      ...values
    );
  }) as typeof fenced.replace;
  return scoped;
}

function scopeStorage<S extends StorageWriter | StorageActionWriter>(
  storage: S,
  realm: Realm
): S {
  if (realm === "live") {
    return storage;
  }
  const scoped = Object.create(storage) as S & Partial<StorageActionWriter>;
  scoped.generateUploadUrl = () => Promise.reject(demoOff("Uploading"));
  // Demo rows can still be deleted; the files behind them stay put, since
  // they were made by the seed and nothing in the demo may remove a file.
  scoped.delete = () => Promise.resolve();
  if ("store" in storage) {
    scoped.store = () => Promise.reject(demoOff("Uploading"));
  }
  return scoped;
}

/** Works out who is calling and which realm that puts them in. */
async function resolveCaller(
  ctx: Parameters<typeof authComponent.safeGetAuthUser>[0]
) {
  const viewer = await authComponent.safeGetAuthUser(ctx);
  const realm: Realm = viewer ? realmForEmail(viewer.email) : "live";
  return { realm, viewer: viewer ?? null };
}

export const query = customQuery(
  rawQuery,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return { db: scopeReader(ctx.db, realm), realm, viewer };
  })
);

export const internalQuery = customQuery(
  rawInternalQuery,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return { db: scopeReader(ctx.db, realm), realm, viewer };
  })
);

export const mutation = customMutation(
  rawMutation,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return {
      db: scopeWriter(ctx.db, realm),
      realm,
      storage: scopeStorage(ctx.storage, realm),
      viewer,
    };
  })
);

export const internalMutation = customMutation(
  rawInternalMutation,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return {
      db: scopeWriter(ctx.db, realm),
      realm,
      storage: scopeStorage(ctx.storage, realm),
      viewer,
    };
  })
);

export const action = customAction(
  rawAction,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return { realm, storage: scopeStorage(ctx.storage, realm), viewer };
  })
);

export const internalAction = customAction(
  rawInternalAction,
  customCtx(async (ctx) => {
    const { realm, viewer } = await resolveCaller(ctx);
    return { realm, storage: scopeStorage(ctx.storage, realm), viewer };
  })
);

/**
 * For `convex/demo.ts` only: functions that always work on demo rows, whoever
 * runs them, so the seed and reset can never touch live data. They are
 * internal, so only someone with deploy access can run them.
 */
export const demoInternalMutation = customMutation(
  rawInternalMutation,
  customCtx((ctx) => ({
    db: scopeWriter(ctx.db, "demo"),
    realm: "demo" as const,
    viewer: null,
  }))
);

export const demoInternalQuery = customQuery(
  rawInternalQuery,
  customCtx((ctx) => ({
    db: scopeReader(ctx.db, "demo"),
    realm: "demo" as const,
    viewer: null,
  }))
);

/** The demo seed's action. It may store generated cover images. */
export const demoInternalAction = customAction(
  rawInternalAction,
  customCtx(() => ({ realm: "demo" as const, viewer: null }))
);

interface Caller {
  realm: Realm;
  viewer: Awaited<ReturnType<typeof authComponent.safeGetAuthUser>> | null;
}

/** Context types for helpers that take a fenced ctx. */
export type QueryCtx = RawQueryCtx & Caller;
export type MutationCtx = RawMutationCtx & Caller;
export type ActionCtx = RawActionCtx & Caller;
