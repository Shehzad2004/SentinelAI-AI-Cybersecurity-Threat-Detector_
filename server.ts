import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  getModelInfo,
  getModelMetrics,
  MissingColumnsError,
  predictWithTrainedModel,
} from './src/server/modelEngine.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();

  app.disable('x-powered-by');
  app.use(express.json({ limit: '50mb' }));

  // Verify model loads eagerly on boot so health check and predictions are instant
  const modelInfo = getModelInfo();
  const metrics = getModelMetrics();

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      engine: 'threat_detector.joblib',
      ...modelInfo,
    });
  });

  app.get('/api/metrics', (_req, res) => {
    res.json(metrics);
  });

  app.post('/api/predict', (req, res) => {
    const payload: unknown = req.body;
    if (!payload || (Array.isArray(payload) && payload.length === 0)) {
      res.status(400).json({ error: 'Send a non-empty JSON list of flow records.' });
      return;
    }

    const records = Array.isArray(payload)
      ? payload
      : typeof payload === 'object'
        ? [payload]
        : null;

    if (!records || records.some((item) => !item || typeof item !== 'object' || Array.isArray(item))) {
      res.status(400).json({ error: 'Each flow record must be a JSON object with 42 features.' });
      return;
    }

    if (records.length > 25000) {
      res.status(400).json({ error: 'Batch size exceeds 25,000 rows per request.' });
      return;
    }

    try {
      const predictions = predictWithTrainedModel(records as Record<string, unknown>[]);
      res.json(predictions);
    } catch (err) {
      if (err instanceof MissingColumnsError) {
        res.status(400).json({ error: err.message });
        return;
      }
      res.status(500).json({ error: 'Model inference failed.' });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `SentinelAI server running on http://0.0.0.0:${PORT} (model: ${modelInfo.binaryTrees} binary trees, ${modelInfo.multiclassTrees} multiclass trees)`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start SentinelAI server:', err);
  process.exit(1);
});
