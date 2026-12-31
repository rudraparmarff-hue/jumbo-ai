export async function checkApiHealth() {
  const response = await fetch('/api/health');
  if (!response.ok) throw new Error('Could not reach the Jumbo AI server.');
  return response.json();
}

export async function streamChat(messages, { signal, onDelta }) {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal,
  });

  if (!response.ok) {
    let message = 'Jumbo AI could not start the response. Please try again.';
    try {
      const data = await response.json();
      if (data?.error) message = data.error;
    } catch { /* Use the fallback message. */ }
    throw new Error(message);
  }

  if (!response.body) throw new Error('Streaming is not available in this browser.');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finished = false;

  const processBlock = (block) => {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trim())
      .join('\n');
    if (!data) return;
    if (data === '[DONE]') {
      finished = true;
      return;
    }
    let payload;
    try { payload = JSON.parse(data); } catch { return; }
    if (payload.error) throw new Error(payload.error);
    if (typeof payload.delta === 'string') onDelta(payload.delta);
    if (payload.done) finished = true;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() || '';
      for (const block of blocks) processBlock(block);
    }
    buffer += decoder.decode();
    if (buffer.trim()) processBlock(buffer);
    return { finished };
  } finally {
    reader.releaseLock();
  }
}
