import Conversation from "../models/Conversation.js";
import { runAgent } from "../services/aiAgent.js";

const MAX_HISTORY_MESSAGES = 20; // keep the last N messages as context for the model

// GET /api/chat/history
export const getHistory = async (req, res, next) => {
  try {
    const convo = await Conversation.findOne({ user: req.user.id }).slice("messages", -100).lean();
    res.json({ messages: convo ? convo.messages : [] });
  } catch (err) {
    next(err);
  }
};

// POST /api/chat  { message }
export const sendMessage = async (req, res, next) => {
  try {
    const { message } = req.body;
    if (typeof message !== "string" || !message.trim() || message.length > 2000) {
      return res.status(400).json({ message: "Enter a message up to 2000 characters" });
    }

    const filter = { user: req.user.id };
    const convo = await Conversation.findOne(filter).slice("messages", -MAX_HISTORY_MESSAGES).lean();
    const history = (convo?.messages || []).map(({ role, content }) => ({ role, content }));
    const reply = await runAgent({ history, message, userId: req.user.id });
    const pair = [
      { role: "user", content: message },
      { role: "assistant", content: reply },
    ];
    await Conversation.updateOne(
      filter,
      {
        $push: { messages: { $each: pair, $slice: -100 } },
      },
      { upsert: true },
    );

    res.json({ reply });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/chat/history - lets a user reset their conversation context
export const clearHistory = async (req, res, next) => {
  try {
    await Conversation.findOneAndUpdate({ user: req.user.id }, { messages: [] }, { upsert: true });
    res.json({ message: "Conversation cleared" });
  } catch (err) {
    next(err);
  }
};
