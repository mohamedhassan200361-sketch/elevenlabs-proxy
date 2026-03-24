const express = require('express');
const app = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, xi-api-key, Accept');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

app.use(express.raw({ type: '*/*', limit: '10mb' }));

const ELEVEN_KEY = process.env.ELEVEN_KEY || 'sk_3bc8c3e1050d13b3a0dbdc93e348bd437a879c72eac6fe34';

app.all('/v1/*', async (req, res) => {
  try {
    const targetUrl = 'https://api.elevenlabs.io' + req.path;

    const headers = {
      'xi-api-key': ELEVEN_KEY,
      'Accept': req.headers['accept'] || 'audio/mpeg',
    };

    if (req.body && req.body.length > 0) {
      headers['Content-Type'] = req.headers['content-type'] || 'application/json';
    }

    const fetchOptions = {
      method: req.method,
      headers,
    };

    if (req.body && req.body.length > 0) {
      fetchOptions.body = req.body;
    }

    const upstream = await fetch(targetUrl, fetchOptions);

    const contentType = upstream.headers.get('Content-Type') || 'application/json';
    res.status(upstream.status);
    res.set('Content-Type', contentType);

    const buffer = await upstream.arrayBuffer();
    res.send(Buffer.from(buffer));

  } catch (e) {
    console.error('Proxy error:', e.message);
    res.status(502).json({ error: 'Proxy failed', details: e.message });
  }
});

app.get('/', (req, res) => res.json({ status: 'ok' }));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ ElevenLabs proxy running on port ${PORT}`));
