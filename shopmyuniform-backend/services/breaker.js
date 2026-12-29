// Only one probe can enter during recovery. Never retry mutations here.
export function circuit({ threshold = 3, cooldown = 15000, now = Date.now } = {}) {
  let failures = 0,
    until = 0,
    probing = false;
  return async function run(operation) {
    if (probing || now() < until) throw new Error("Dependency cooling down");
    const probe = until !== 0;
    if (probe) probing = true;
    try {
      const result = await operation();
      if (probe || !until) {
        failures = 0;
        until = 0;
      }
      return result;
    } catch (error) {
      if (++failures >= threshold) until = now() + cooldown;
      throw error;
    } finally {
      if (probe) probing = false;
    }
  };
}
