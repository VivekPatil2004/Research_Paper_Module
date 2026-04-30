require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { query } = require('./db');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const multer = require('multer');
const { parse } = require('csv-parse/sync');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// ─── In-memory live data (null = use mock/DB) ────────────────────────────
let liveData = null; // { radiation, birds, towers, hatching, skipped, filename }

// ─── Mock fallback data ──────────────────────────────────────────────────
const MOCK_RADIATION = [
  { year: 2018, signal_strength: 1.2 }, { year: 2019, signal_strength: 2.1 },
  { year: 2020, signal_strength: 3.5 }, { year: 2021, signal_strength: 4.8 },
  { year: 2022, signal_strength: 6.0 },
];
const MOCK_BIRDS = [
  { year: 2018, population_count: 5000, species: 'House Sparrow' },
  { year: 2019, population_count: 4200, species: 'House Sparrow' },
  { year: 2020, population_count: 3100, species: 'House Sparrow' },
  { year: 2021, population_count: 2400, species: 'House Sparrow' },
  { year: 2022, population_count: 1800, species: 'House Sparrow' },
  { year: 2018, population_count: 3000, species: 'White Stork' },
  { year: 2022, population_count: 2500, species: 'White Stork' },
];
const MOCK_TOWERS = [
  { id: 1, lat: 50.8503, lng: 4.3517, frequency_type: 'GSM 900',  tower_height: 30 },
  { id: 2, lat: 28.6139, lng: 77.209, frequency_type: 'GSM 1800', tower_height: 40 },
  { id: 3, lat: 40.4168, lng: -3.7038, frequency_type: '5G',      tower_height: 25 },
];
const MOCK_HATCHING = [
  { near_tower: true,  hatching_success_rate: 65 },
  { near_tower: true,  hatching_success_rate: 55 },
  { near_tower: false, hatching_success_rate: 85 },
  { near_tower: false, hatching_success_rate: 80 },
];

// ─── Column alias map ────────────────────────────────────────────────────
// Maps any known variant → our internal key
const ALIAS = {
  signal_strength:     [
    'signal_strength', 'signal_strength_dbm', 'signal_dbm', 'emr', 'radiation',
    // House Sparrow dataset
    'emr_total_gsm_v_per_m', 'emr_900mhz_v_per_m', 'emr_1800mhz_v_per_m',
    'emr_900mhz', 'emr_1800mhz', 'emr_total',
  ],
  frequency_mhz:       [
    'frequency_mhz', 'frequency', 'freq_mhz', 'freq',
    'num_nearby_towers',  // fallback
  ],
  distance_from_tower: [
    'distance_from_tower_m', 'distance_m', 'distance', 'dist_m',
    'distance_to_nearest_tower_m', 'distance_to_tower_m',
  ],
  species:             [
    'species', 'bird_species', 'species_name', 'district', 'location', 'region',
  ],
  population_count:    [
    'population_count', 'bird_count', 'count', 'num_birds', 'pop_count',
    // House Sparrow dataset
    'male_sparrow_count', 'sparrow_count', 'bird_population',
  ],
  hatching_success:    [
    'hatching_success_rate', 'hatching_success_pct', 'hatch_rate', 'hatch_pct', 'hatching_pct',
  ],
  year:                ['year', 'yr'],
  lat:                 ['lat', 'latitude'],
  lng:                 ['lng', 'lon', 'longitude'],
  location:            ['location', 'region', 'area', 'site', 'district'],
  country:             ['country'],
  near_tower:          ['near_tower', 'near_cell_tower'],
};

function resolveCol(headers, key) {
  const aliases = ALIAS[key] || [key];
  const lc = headers.map(h => h.toLowerCase().trim());
  for (const alias of aliases) {
    const idx = lc.indexOf(alias.toLowerCase());
    if (idx !== -1) return headers[idx];
  }
  return null;
}

function num(val, fallback = null) {
  const n = parseFloat(val);
  return isNaN(n) ? fallback : n;
}

// ─── Required column groups (at least one per group must resolve) ─────────
const REQUIRED_GROUPS = {
  'signal strength':    'signal_strength',
  'species':            'species',
  'bird count OR hatching success': null, // special: bird_count OR hatching_success
};

// ─── Required column validation ─────────────────────────────────────────
// Only two things are truly required:
//   1. Some form of signal / EMR measurement
//   2. Some form of count data (birds OR hatching)
function validateColumns(headers) {
  const missing = [];
  if (!resolveCol(headers, 'signal_strength')) {
    missing.push('signal_strength / signal_strength_dbm / EMR_Total_GSM_V_per_m');
  }
  const hasBirds    = !!resolveCol(headers, 'population_count');
  const hasHatching = !!resolveCol(headers, 'hatching_success');
  if (!hasBirds && !hasHatching) {
    missing.push('bird_count / population_count / Male_Sparrow_Count OR hatching_success_pct / hatching_success_rate');
  }
  return missing;
}

// ─── Transform CSV rows → 4 internal datasets ────────────────────────────
function transformCSV(records) {
  const headers = Object.keys(records[0]);

  // resolve column names once
  const colSignal  = resolveCol(headers, 'signal_strength');
  const colFreq    = resolveCol(headers, 'frequency_mhz');
  const colDist    = resolveCol(headers, 'distance_from_tower');
  const colSpecies = resolveCol(headers, 'species');
  const colCount   = resolveCol(headers, 'population_count');
  const colHatch   = resolveCol(headers, 'hatching_success');
  const colYear    = resolveCol(headers, 'year');
  const colLat     = resolveCol(headers, 'lat');
  const colLng     = resolveCol(headers, 'lng');
  const colLoc     = resolveCol(headers, 'location');
  const colCountry = resolveCol(headers, 'country');
  const colNear    = resolveCol(headers, 'near_tower');

  const radiation = [], birds = [], hatching = [], towers = [];
  let skipped = 0;

  records.forEach((row, i) => {
    try {
      const signal  = num(row[colSignal]);
      // species is optional — fall back to district, location, or 'House Sparrow'
      const species  = colSpecies && row[colSpecies]
        ? String(row[colSpecies]).trim()
        : 'House Sparrow';
      if (signal === null) { skipped++; return; }

      const year      = num(row[colYear], 2020);
      const freq      = num(row[colFreq], 900);
      const dist      = num(row[colDist], null);
      const count     = num(row[colCount], null);
      const hatch     = num(row[colHatch], null);
      const lat       = num(row[colLat], null);
      const lng       = num(row[colLng], null);
      const location  = row[colLoc]     ? String(row[colLoc]).trim()     : `Row ${i + 1}`;
      const country   = row[colCountry] ? String(row[colCountry]).trim() : 'Unknown';

      // radiation row
      radiation.push({ year, signal_strength: signal, frequency_mhz: freq, location, country });

      // bird population row
      if (count !== null) {
        birds.push({ year, species, population_count: count, location, country });
      }

      // hatching row
      if (hatch !== null) {
        let near = null;
        if (colNear && row[colNear] !== undefined) {
          near = String(row[colNear]).toLowerCase() === 'true' || row[colNear] === '1';
        } else if (dist !== null) {
          near = dist < 200;
        }
        hatching.push({ near_tower: near ?? (signal > 3), hatching_success_rate: hatch, species, year });
      }

      // tower row (only if lat/lng present)
      if (lat !== null && lng !== null) {
        towers.push({
          id: towers.length + 1, lat, lng, country,
          frequency_type: freq >= 1800 ? 'GSM 1800' : freq >= 900 ? 'GSM 900' : '5G',
          tower_height: 30,
        });
      }
    } catch {
      skipped++;
    }
  });

  return { radiation, birds, hatching, towers, skipped };
}

// ═══════════════════════════════════════════════════════════════════════════
// EXISTING ENDPOINTS — updated to serve liveData when available
// ═══════════════════════════════════════════════════════════════════════════

app.get('/api/radiation', async (req, res) => {
  if (liveData) return res.json(liveData.radiation);
  try {
    const result = await query('SELECT * FROM radiation_data ORDER BY year ASC');
    res.json(result.rows);
  } catch { res.json(MOCK_RADIATION); }
});

app.get('/api/birds', async (req, res) => {
  if (liveData) return res.json(liveData.birds);
  try {
    const result = await query('SELECT * FROM bird_population ORDER BY year ASC');
    res.json(result.rows);
  } catch { res.json(MOCK_BIRDS); }
});

app.get('/api/towers', async (req, res) => {
  if (liveData) {
    // If CSV had no lat/lng, fall back to mock towers so map doesn't go blank
    return res.json(liveData.towers.length > 0 ? liveData.towers : MOCK_TOWERS);
  }
  try {
    const result = await query('SELECT * FROM tower_locations');
    res.json(result.rows);
  } catch { res.json(MOCK_TOWERS); }
});

app.get('/api/hatching', async (req, res) => {
  if (liveData) return res.json(liveData.hatching);
  try {
    const result = await query('SELECT * FROM hatching_data ORDER BY year ASC');
    res.json(result.rows);
  } catch { res.json(MOCK_HATCHING); }
});

// ─── Summary stats (new — used by stat cards) ───────────────────────────
app.get('/api/stats', async (req, res) => {
  const radiation = liveData ? liveData.radiation : MOCK_RADIATION;
  const birds     = liveData ? liveData.birds     : MOCK_BIRDS;
  const hatching  = liveData ? liveData.hatching  : MOCK_HATCHING;

  const signals = radiation.map(r => parseFloat(r.signal_strength)).filter(Boolean);
  const counts  = birds.map(b => parseInt(b.population_count)).filter(Boolean);

  const nearHatch = hatching.filter(h => h.near_tower).map(h => parseFloat(h.hatching_success_rate));
  const farHatch  = hatching.filter(h => !h.near_tower).map(h => parseFloat(h.hatching_success_rate));
  const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : null;

  res.json({
    signal:  { min: Math.min(...signals).toFixed(2), max: Math.max(...signals).toFixed(2), avg: avg(signals) },
    birds:   { min: Math.min(...counts), max: Math.max(...counts), total: counts.reduce((a,b)=>a+b,0) },
    hatch:   { nearAvg: avg(nearHatch), farAvg: avg(farHatch) },
    species: [...new Set(birds.map(b => b.species))],
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// NEW: CSV UPLOAD
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/upload-csv', upload.single('file'), (req, res) => {
  try {
    // File presence
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });

    // MIME / extension check
    const filename = req.file.originalname || '';
    if (!filename.toLowerCase().endsWith('.csv')) {
      return res.status(400).json({ error: 'Only .csv files are accepted. Please upload a CSV file.' });
    }

    // Parse
    let records;
    try {
      records = parse(req.file.buffer.toString('utf-8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch (e) {
      return res.status(400).json({ error: `CSV parse error: ${e.message}` });
    }

    if (!records.length) {
      return res.status(400).json({ error: 'CSV file is empty or has no data rows.' });
    }

    // Column validation
    const headers = Object.keys(records[0]);
    const missing = validateColumns(headers);
    if (missing.length) {
      return res.status(422).json({
        error: `Missing required columns: ${missing.join(', ')}`,
        detected_columns: headers,
        hint: `Detected columns in your file: ${headers.join(', ')}. Required: any EMR/signal column + any bird count column (e.g. Male_Sparrow_Count, bird_count).`,
      });
    }

    // Transform
    const transformed = transformCSV(records);
    liveData = { ...transformed, filename, uploadedAt: new Date().toISOString() };

    // ── Forward raw CSV to Flask ML server for retraining (fire-and-forget) ──
    try {
      const csvBuffer = req.file.buffer;
      const boundary  = '----MLForwardBoundary';
      const bodyParts = [
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: text/csv\r\n\r\n`,
        csvBuffer,
        `\r\n--${boundary}--`,
      ];
      const bodyBuffer = Buffer.concat(bodyParts.map(p => Buffer.isBuffer(p) ? p : Buffer.from(p)));

      const options = {
        hostname: '127.0.0.1', port: 5001,
        path: '/api/ml/upload-dataset', method: 'POST',
        headers: {
          'Content-Type': `multipart/form-data; boundary=${boundary}`,
          'Content-Length': bodyBuffer.length,
        },
      };
      const mlReq = http.request(options, mlRes => {
        let data = '';
        mlRes.on('data', chunk => data += chunk);
        mlRes.on('end', () => console.log(`[ML] retrained on ${filename}:`, data.slice(0, 120)));
      });
      mlReq.on('error', e => console.warn('[ML] forward failed (server may be offline):', e.message));
      mlReq.write(bodyBuffer);
      mlReq.end();
    } catch (fwdErr) {
      console.warn('[ML] forward error:', fwdErr.message);
    }

    res.json({
      success: true,
      filename,
      rows: records.length,
      skipped: transformed.skipped,
      parsed: {
        radiation: transformed.radiation.length,
        birds: transformed.birds.length,
        hatching: transformed.hatching.length,
        towers: transformed.towers.length,
      },
    });
  } catch (err) {
    console.error('Upload error:', err);
    res.status(500).json({ error: err.message || 'Internal server error during CSV processing.' });
  }
});

// ─── Data status ─────────────────────────────────────────────────────────
app.get('/api/data-status', (req, res) => {
  if (!liveData) return res.json({ mode: 'sample', liveData: null });
  res.json({
    mode: 'live',
    filename: liveData.filename,
    uploadedAt: liveData.uploadedAt,
    skipped: liveData.skipped,
    counts: {
      radiation: liveData.radiation.length,
      birds: liveData.birds.length,
      hatching: liveData.hatching.length,
      towers: liveData.towers.length,
    },
  });
});

// ─── Reset to sample data ────────────────────────────────────────────────
app.post('/api/reset-data', (req, res) => {
  liveData = null;
  res.json({ success: true, mode: 'sample' });
});

// ═══════════════════════════════════════════════════════════════════════════
// EXISTING: Chat + Analyze CSV (unchanged)
// ═══════════════════════════════════════════════════════════════════════════

app.post('/api/chat', async (req, res) => {
  try {
    if (!genAI) return res.status(500).json({ error: 'Gemini API not configured' });
    const { message, history } = req.body;
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash', systemInstruction: 'You are an expert ornithologist and EMR researcher. Answer questions based on this research: GSM radiation at 900/1800 MHz negatively correlates with House Sparrow breeding populations in Belgium. Birds lose magnetoreception ability near towers. Hatching success drops 22-37% near towers. Keep answers concise and student-friendly.' });
    const chatSession = model.startChat({ history: history || [] });
    const result = await chatSession.sendMessage(message);
    res.json({ reply: result.response.text() });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Gemini error' });
  }
});

app.post('/api/analyze-csv', upload.single('file'), async (req, res) => {
  try {
    if (!genAI) return res.status(500).json({ error: 'Gemini API not configured' });
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const fileContent = req.file.buffer.toString('utf-8');
    const records = parse(fileContent, { columns: true, skip_empty_lines: true });
    if (!records.length) return res.status(400).json({ error: 'Empty CSV file' });
    const columns = Object.keys(records[0]);
    const first5Rows = records.slice(0, 5);
    const summaryStats = {};
    columns.forEach(col => {
      const numericValues = records.map(r => parseFloat(r[col])).filter(n => !isNaN(n));
      if (numericValues.length > 0) {
        summaryStats[col] = {
          min: Math.min(...numericValues),
          max: Math.max(...numericValues),
          avg: (numericValues.reduce((a, b) => a + b, 0) / numericValues.length).toFixed(2),
        };
      }
    });
    const prompt = `Analyze this bird population / radiation dataset.\nColumns: ${columns.join(', ')}\nFirst 5 rows: ${JSON.stringify(first5Rows, null, 2)}\nSummary Stats (Numeric): ${JSON.stringify(summaryStats, null, 2)}\n\nProvide a short, insightful ecological analysis (1-2 paragraphs) about what this data suggests regarding EMR impact on birds.`;
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    const result = await model.generateContent(prompt);
    res.json({ insight: result.response.text(), columns, data: records, summaryStats });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
