
const SYSTEM_PROMPT = `You are Jumbo AI, a helpful, thoughtful and reliable general-purpose assistant. Be friendly, clear and accurate. Match the user's language. Explain things in simple steps when useful. Never invent facts. Respect privacy and safety.`;

const MODEL = "@cf/zai-org/glm-4.7-flash";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health" && request.method === "GET") {
      return Response.json({
        ok: true,
        configured: Boolean(env.AI),
        model: MODEL
      });
    }

    if (url.pathname === "/api/chat" && request.method === "POST") {
      if (!env.AI) {
        return Response.json(
          { error: "AI binding is not configured." },
          { status: 503 }
        );
      }

      try {
        const body = await request.json();
        const messages = body.messages;

        if (!Array.isArray(messages) || messages.length === 0) {
          return Response.json(
            { error: "Please enter a message." },
            { status: 400 }
          );
        }

        const normalized = messages
          .filter(m =>
            m &&
            ["user", "assistant"].includes(m.role) &&
            typeof m.content === "string"
          )
          .slice(-30)
          .map(m => ({
            role: m.role,
            content: m.content.slice(0, 16000)
          }));

        if (
          !normalized.length ||
          normalized.at(-1).role !== "user" ||
          !normalized.at(-1).content.trim()
        ) {
          return Response.json(
            { error: "Please send a valid message." },
            { status: 400 }
          );
        }

        const result = await env.AI.run(MODEL, {
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            ...normalized
          ],
          max_tokens: 2048,
          temperature: 0.7
        });

        const answer = result?.response;

        if (typeof answer !== "string" || !answer.length) {
          throw new Error("The AI returned an empty response.");
        }

        const stream =
          `data: ${JSON.stringify({ delta: answer })}\n\n` +
          `data: ${JSON.stringify({ done: true })}\n\n` +
          "data: [DONE]\n\n";

        return new Response(stream, {
          headers: {
            "Content-Type": "text/event-stream; charset=utf-8",
            "Cache-Control": "no-cache, no-transform"
          }
        });

      } catch (error) {
        console.error("Jumbo AI error:", error);

        return Response.json(
          { error: "Jumbo AI could not complete the request. Please try again." },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
