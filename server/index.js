import express from 'express';
import cors from 'cors';
import { SERVER_CONFIG } from './config.js';
import readingsRouter from './routes/readings.js';

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    project: SERVER_CONFIG.projectName,
    speedThreshold: SERVER_CONFIG.speedThresholdKmh,
  });
});

app.use('/api', readingsRouter);

app.use((err, _req, res, _next) => {
  res.status(500).json({ error: 'Unexpected server error.', details: err.message });
});

app.listen(SERVER_CONFIG.port, () => {
  console.log(`${SERVER_CONFIG.projectName} backend running on http://localhost:${SERVER_CONFIG.port}`);
});
