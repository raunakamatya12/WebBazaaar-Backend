import chatService from "../services/chatService.js";

export const chat = async (req, res) => {
  try {
    const { message, conversationId, products } = req.body;
    if (!message) return res.status(400).json({ error: "Message is required" });

    const reply = await chatService.getReply({ message, conversationId, user: req.user, products });

    return res.json({ reply });
  } catch (err) {
    console.error("chatController error:", err?.message || err);
    return res.status(500).json({ error: "Failed to get reply" });
  }
};

export default { chat };
