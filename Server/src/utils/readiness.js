exports.createReadinessProbe = (authenticate, { timeoutMs = 2000, cacheMs = 5000 } = {}) => {
  let inFlight, cachedUntil = 0, healthy = false;
  return async () => {
    if (Date.now() < cachedUntil) return healthy;
    if (!inFlight) {
      inFlight = Promise.resolve().then(authenticate).then(() => true, () => false)
        .then(result => { healthy = result; cachedUntil = Date.now() + cacheMs; return result; })
        .finally(() => { inFlight = null; });
    }
    let timer;
    try {
      return await Promise.race([inFlight, new Promise(resolve => { timer = setTimeout(() => resolve(false), timeoutMs); })]);
    } finally { clearTimeout(timer); }
  };
};
