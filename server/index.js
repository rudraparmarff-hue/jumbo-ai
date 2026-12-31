import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import OpenAI from 'openai';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getSystemPrompt } from './systemPrompt.js';

const app = express();
const PORT = Number(process.env.PORT || 8787);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(here, '..');
const clientDist = resolve(projectRoot, 'client', 'dist');

app.disable('x-powered-by');
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
    },
  },
}));
app.use(cors({
  origin: CLIENT_ORIGIN.split(',').map((origin) => origin.trim()),
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type'],
}));
app.use(express.json({ limit: '1mb' }));

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'You are sending messages too quickly. Please wait a moment and try again.' },
});

const client = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    configured: Boolean(client),
    model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
  });
});

app.post('/api/chat', chatLimiter, async (req, res) => {
  if (!client) {
    return res.status(503).json({ error: 'The AI service is not configured yet. Add OPENAI_API_KEY to your server .env file and restart Jumbo AI.' });
  }

  const { messages } = req.body ?? {};
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Please enter a message before sending.' });
  }

  const normalizedMessages = messages
    .filter((message) => message && ['user', 'assistant'].includes(message.role) && typeof message.content === 'string')
    .slice(-30)
    .map((message) => ({ role: message.role, content: message.content.slice(0, 16000) }));

  if (!normalizedMessages.length || normalizedMessages.at(-1)?.role !== 'user' || !normalizedMessages.at(-1)?.content.trim()) {
    return res.status(400).json({ error: 'The latest message must contain some text.' });
  }

  const controller = new AbortController();
  let clientDisconnected = false;
  const timeout = setTimeout(() => controller.abort(new Error('The request timed out. Please try again.')), 90_000);

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.on('close', () => {
    if (!res.writableEnded) {
      clientDisconnected = true;
      controller.abort();
    }
  });

  const send = (payload) => {
    if (!clientDisconnected && !res.destroyed) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    const stream = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
      messages: [{ role: 'system', content: getSystemPrompt() }, ...normalizedMessages],
      stream: true,
      max_completion_tokens: 2048,
    }, { signal: controller.signal });

    for await (const chunk of stream) {
      const delta = chunk.choices?.[0]?.delta?.content;
      if (typeof delta === 'string' && delta.length) send({ delta });
      if (clientDisconnected || controller.signal.aborted) break;
    }

    if (!clientDisconnected && !res.destroyed) {
      send({ done: true });
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (error) {
    if (!clientDisconnected && !res.destroyed) {
      const message = controller.signal.aborted
        ? 'The response took too long or was stopped. Please try again.'
        : (error?.status === 429
          ? 'The AI service is busy or its usage limit was reached. Please try again shortly.'
          : 'Jumbo AI could not complete that request. Check your connection and try again.');
      send({ error: message });
      res.end();
    }
    if (error?.name !== 'AbortError' && !controller.signal.aborted) {
      console.error('Chat completion error:', error?.message || error);
    }
  } finally {
    clearTimeout(timeout);
  }
});

// Serve the built React app when running the production server.
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/.*/, (_req, res) => res.sendFile(resolve(clientDist, 'index.html')));
}

app.use((error, _req, res, _next) => {
  console.error('Unhandled server error:', error?.message || error);
  if (res.headersSent) return res.end();
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

app.listen(PORT, () => {
  console.log(`Jumbo AI server listening at http://localhost:${PORT}`);
  if (!client) console.warn('OPENAI_API_KEY is missing. Add it to .env to enable AI responses.');
});
