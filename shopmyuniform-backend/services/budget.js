import { circuit } from "./breaker.js";
const modelCircuit = circuit({ cooldown: 30000 });
import Budget from "../models/Budget.js";
import { tokens } from "./metrics.js";

// Reserve conservatively before contacting Gemini. Include the retry in the allowance.
export async function generate(client, request, userId) {
  const day = Math.floor(Date.now() / 86400000);
  const _id = userId + ":" + day;
  const allowance = Number(process.env.AI_DAILY_TOKENS || 100000);
  const estimate = Buffer.byteLength(JSON.stringify(request)) + request.config.maxOutputTokens + 1024;
  const reserve = estimate * 2;
  if (reserve > allowance) return null;
  try {
    await Budget.updateOne(
      { _id, used: { $lte: allowance - reserve } },
      {
        $inc: { used: reserve },
        $setOnInsert: { expiresAt: new Date((day + 2) * 86400000) },
      },
      { upsert: true },
    );
  } catch (err) {
    if (err.code === 11000) return null;
    throw err;
  }
  const response = await modelCircuit(() => client.models.generateContent(request));
  const actual = response.usageMetadata?.totalTokenCount;
  if (Number.isSafeInteger(actual) && actual >= 0) {
    tokens.inc(actual);
    await Budget.updateOne({ _id }, { $inc: { used: actual - reserve } });
  }
  return response;
}
