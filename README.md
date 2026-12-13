# SentinelAI — AI Cybersecurity Threat Detector

SentinelAI is a security operations center (SOC) web app powered by your trained **UNSW-NB15** intrusion detection model (`models/threat_detector.joblib`, exported to `models/threat_detector_model.json`).

## Trained Model Integration

- **Inference Engine (`src/server/modelEngine.ts` + `server.ts`)**: Loads the exact trained `HistGradientBoostingClassifier` binary (300 trees) and 10-class multiclass (250 trees) pipelines plus `OrdinalEncoder` category mappings directly on the Express backend (`port 3000`).
- **Endpoints**:
  - `GET /api/health` — Returns model status and tree counts.
  - `GET /api/metrics` — Serves `models/metrics.json` (`90.3%` accuracy, `0.917` F1, `[[30335, 6665], [1338, 43994]]` confusion matrix).
  - `POST /api/predict` — Accepts a JSON array of 42-feature UNSW-NB15 flow records and returns `row`, `attack_probability`, `is_attack`, `attack_type`, and `severity`.
- **Sample Dataset (`public/sample_traffic.csv`)**: 500 real UNSW-NB15 flows covering Normal traffic and attack categories (`Generic`, `Exploits`, `Fuzzers`, `DoS`, `Reconnaissance`, `Shellcode`, `Backdoor`, `Analysis`).

## Environment Variables

By default, `src/lib/api.ts` targets the built-in Express `/api/*` routes on the same origin. To point to an external Flask server instead, set `VITE_API_URL` in `.env`:

```env
VITE_API_URL="http://127.0.0.1:5000"
```

## Running Locally

```bash
npm install
npm run dev
```

For production:

```bash
npm run build
npm start
```
