// Per-key async mutex. Serialises financial writes for the same customer inside one Node
// process so two concurrent payments cannot both pass the "does not exceed balance" check.
// For multi-instance deployments use MongoDB multi-document transactions (replica set)
// or a distributed lock; see README "Production deployment".
const tails = new Map();

export async function withLock(key, fn) {
  const prev = tails.get(key) || Promise.resolve();
  let release;
  const gate = new Promise((r) => { release = r; });
  const tail = prev.then(() => gate);
  tails.set(key, tail);
  await prev;
  try {
    return await fn();
  } finally {
    release();
    if (tails.get(key) === tail) tails.delete(key);
  }
}
