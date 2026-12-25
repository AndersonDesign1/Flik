/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as auth from "../auth.js";
import type * as authEmail from "../authEmail.js";
import type * as authOptions from "../authOptions.js";
import type * as crons from "../crons.js";
import type * as dashboard from "../dashboard.js";
import type * as demo from "../demo.js";
import type * as feedback from "../feedback.js";
import type * as http from "../http.js";
import type * as lib_bachs from "../lib/bachs.js";
import type * as lib_demo_auth from "../lib/demo/auth.js";
import type * as lib_demo_data from "../lib/demo/data.js";
import type * as lib_demo_live from "../lib/demo/live.js";
import type * as lib_demo_payouts from "../lib/demo/payouts.js";
import type * as lib_directory from "../lib/directory.js";
import type * as lib_functions from "../lib/functions.js";
import type * as lib_people from "../lib/people.js";
import type * as lib_realm from "../lib/realm.js";
import type * as lib_roles from "../lib/roles.js";
import type * as live from "../live.js";
import type * as notifications from "../notifications.js";
import type * as payments from "../payments.js";
import type * as platform from "../platform.js";
import type * as products from "../products.js";
import type * as profiles from "../profiles.js";
import type * as stores from "../stores.js";
import type * as users from "../users.js";
import type * as validation from "../validation.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  auth: typeof auth;
  authEmail: typeof authEmail;
  authOptions: typeof authOptions;
  crons: typeof crons;
  dashboard: typeof dashboard;
  demo: typeof demo;
  feedback: typeof feedback;
  http: typeof http;
  "lib/bachs": typeof lib_bachs;
  "lib/demo/auth": typeof lib_demo_auth;
  "lib/demo/data": typeof lib_demo_data;
  "lib/demo/live": typeof lib_demo_live;
  "lib/demo/payouts": typeof lib_demo_payouts;
  "lib/directory": typeof lib_directory;
  "lib/functions": typeof lib_functions;
  "lib/people": typeof lib_people;
  "lib/realm": typeof lib_realm;
  "lib/roles": typeof lib_roles;
  live: typeof live;
  notifications: typeof notifications;
  payments: typeof payments;
  platform: typeof platform;
  products: typeof products;
  profiles: typeof profiles;
  stores: typeof stores;
  users: typeof users;
  validation: typeof validation;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  betterAuth: import("../betterAuth/_generated/component.js").ComponentApi<"betterAuth">;
  resend: import("@convex-dev/resend/_generated/component.js").ComponentApi<"resend">;
};
