import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getMapsServerKey(): string | null {
  const key =
    process.env.GOOGLE_MAPS_API_KEY || process.env.VITE_GOOGLE_MAPS_API_KEY;
  if (!key || key.trim() === '') return null;
  return key.trim();
}

async function fetchWeatherEndpoint(
  endpointPath: string,
  lat: number,
  lng: number,
  apiKey: string,
  extraParams: Record<string, string> = {},
): Promise<{ ok: boolean; status: number; data?: unknown; error?: string }> {
  const url = new URL(`https://weather.googleapis.com/v1/${endpointPath}`);
  url.searchParams.set('key', apiKey);
  url.searchParams.set('location.latitude', String(lat));
  url.searchParams.set('location.longitude', String(lng));
  for (const [k, v] of Object.entries(extraParams)) {
    url.searchParams.set(k, v);
  }

  const resp = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      'X-Goog-Maps-Solution-ID': 'gmp_mcp_codeassist_v1_aistudio',
    },
  });

  if (!resp.ok) {
    const text = await resp.text().catch(() => resp.statusText);
    return {
      ok: false,
      status: resp.status,
      error: text || `Weather API error ${resp.status}`,
    };
  }

  const json = await resp.json();
  return { ok: true, status: 200, data: json };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '256kb' }));

  // Server-side proxy for Google Maps Platform Weather API (with free local seasonal fallback)
  app.get('/api/weather', async (req: Request, res: Response) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      res.status(400).json({ error: 'Valid lat and lng query params required.' });
      return;
    }

    const mapsKey = getMapsServerKey();
    if (!mapsKey) {
      res.status(200).json({
        source: 'seasonal-guide',
        configured: false,
        message:
          'Using local Moroccan seasonal climate guide (zero external cost).',
      });
      return;
    }

    try {
      const [current, daily, hourly] = await Promise.all([
        fetchWeatherEndpoint('currentConditions:lookup', lat, lng, mapsKey),
        fetchWeatherEndpoint('forecast/days:lookup', lat, lng, mapsKey, {
          days: '7',
          pageSize: '7',
        }),
        fetchWeatherEndpoint('forecast/hours:lookup', lat, lng, mapsKey, {
          hours: '24',
          pageSize: '24',
        }),
      ]);

      if (!current.ok) {
        res.status(200).json({
          source: 'seasonal-guide',
          configured: true,
          apiErrorStatus: current.status,
          message: 'Using local Moroccan seasonal climate guide.',
        });
        return;
      }

      res.json({
        source: 'google-weather-api',
        configured: true,
        current: current.data,
        daily: daily.ok ? daily.data : null,
        hourly: hourly.ok ? hourly.data : null,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(200).json({
        source: 'seasonal-guide',
        configured: true,
        message: msg,
      });
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      engine: 'local-threejs-webgl',
      hasMapsKey: Boolean(getMapsServerKey()),
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Morocco AI Tour Local 3D Explorer listening on http://0.0.0.0:${PORT}`,
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
