import express from 'express';
import path from 'path';
import rateLimit from 'express-rate-limit';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const app = express();
const __dirname = path.resolve();

// Simple rate limiter
const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: true }));

app.use(express.static(path.join(__dirname, 'public')));

app.get('/_health', (req, res) => res.json({ ok: true }));

const openaiKey = process.env.OPENAI_API_KEY || '';
if (!openaiKey) console.warn('OPENAI_API_KEY not set');

const client = new OpenAI({ apiKey: openaiKey });

app.post('/api/ai', async (req, res) => {
  try {
    const { prompt, temperature = 0.5, max_tokens = 400 } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || prompt.length < 3) return res.status(400).json({ error: 'Invalid prompt' });
    if (prompt.length > 6000) return res.status(400).json({ error: 'Prompt too long' });
    if (!openaiKey) return res.status(500).json({ error: 'Missing API key on server' });

    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: [
        { role: "user", content: prompt }
      ],
      max_output_tokens: max_tokens,
      temperature
    });

    // extract textual content
    let text = '';
    try {
      const out = response.output || response.output?.[0]?.content || response.output?.[0];
      if (Array.isArray(out)) {
        text = out.map(o => o.text || o.content || (o?.type==="output_text" && o?.text) || '').join('\n');
      } else if (typeof out === 'string') {
        text = out;
      } else {
        text = JSON.stringify(response);
      }
    } catch (err) {
      text = JSON.stringify(response);
    }

    res.json({ text });
  } catch (err) {
    console.error('AI proxy error', err);
    res.status(500).json({ error: 'AI error', detail: err?.message || String(err) });
  }
});

app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, 'public', 'index.html');
  if (fs.existsSync(indexPath)) return res.sendFile(indexPath);
  res.status(404).send('Not found');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Server running on port', PORT));
