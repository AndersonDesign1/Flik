import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.daily(
  "forget old store visits",
  { hourUTC: 3, minuteUTC: 20 },
  internal.live.purge,
  {}
);

export default crons;
