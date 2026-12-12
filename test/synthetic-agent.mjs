// Only for a newly-created, disposable personal test space.
const state = process.argv[2] || "blocked";
if (!["blocked", "working", "done", "idle"].includes(state))
  throw new Error("Invalid synthetic state");
process.stdout.write(`\x1b]7501;state=${state}:app=fay-demo\x1b\\`);
console.log("Synthetic agent: select the map unit. No real task is running.");
process.stdin.resume();
