import express from 'express';
import db from '../db.js';
import { SERVER_CONFIG } from '../config.js';

const router = express.Router();

const VALID_REVIEW_DECISIONS = new Set(['Approved', 'Rejected']);
const DEMO_VEHICLES = ['VH-101', 'VH-102', 'VH-103', 'VH-104', 'VH-105'];

function formatReadingRow(row) {
  return {
    id: row.id,
    readingId: row.reading_code,
    vehicleId: row.vehicle_id,
    speed: row.speed,
    timestamp: row.timestamp,
    isOverspeeding: Boolean(row.is_overspeeding),
    status: row.status,
    reviewNotes: row.review_notes || null,
    reviewedAt: row.reviewed_at || null,
  };
}

function getSummaryStats() {
  const row = db
    .prepare(
      `
      SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN is_overspeeding = 0 THEN 1 ELSE 0 END) AS normal,
        SUM(CASE WHEN is_overspeeding = 1 THEN 1 ELSE 0 END) AS overspeeding,
        SUM(CASE WHEN status = 'Pending Review' THEN 1 ELSE 0 END) AS pendingReview,
        SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) AS rejected
      FROM speed_readings
    `
    )
    .get();

  return {
    total: Number(row?.total || 0),
    normal: Number(row?.normal || 0),
    overspeeding: Number(row?.overspeeding || 0),
    pendingReview: Number(row?.pendingReview || 0),
    approved: Number(row?.approved || 0),
    rejected: Number(row?.rejected || 0),
    speedThreshold: SERVER_CONFIG.speedThresholdKmh,
  };
}

router.get('/config', (_req, res) => {
  res.json({
    projectName: SERVER_CONFIG.projectName,
    speedThreshold: SERVER_CONFIG.speedThresholdKmh,
    unit: SERVER_CONFIG.speedUnit,
  });
});

router.get('/readings/stats', (_req, res) => {
  try {
    res.json(getSummaryStats());
  } catch (err) {
    res.status(500).json({ error: 'Failed to load speed reading statistics.', details: err.message });
  }
});

router.get('/readings', (req, res) => {
  try {
    const { status, limit } = req.query;
    const params = [];
    let sql = 'SELECT * FROM speed_readings';

    if (status && typeof status === 'string' && status !== 'All') {
      sql += ' WHERE status = ?';
      params.push(status);
    }

    sql += ' ORDER BY id DESC';

    if (limit !== undefined) {
      const parsedLimit = Number(limit);
      if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
        sql += ' LIMIT ?';
        params.push(parsedLimit);
      }
    }

    const rows = db.prepare(sql).all(...params);
    res.json({
      readings: rows.map(formatReadingRow),
      summary: getSummaryStats(),
      speedThreshold: SERVER_CONFIG.speedThresholdKmh,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load speed readings.', details: err.message });
  }
});

router.post('/readings', (req, res) => {
  try {
    const rawSpeed = req.body?.speed;
    const speed = Number(rawSpeed);

    if (!Number.isFinite(speed) || speed <= 0 || speed > 350) {
      return res.status(400).json({
        error: 'Invalid speed value. Provide a positive number up to 350 km/h.',
      });
    }

    const requestedVehicle = typeof req.body?.vehicleId === 'string' ? req.body.vehicleId.trim() : '';
    const countRow = db.prepare('SELECT COUNT(*) AS count FROM speed_readings').get();
    const nextIndex = Number(countRow?.count || 0) + 1;
    const vehicleId = requestedVehicle || DEMO_VEHICLES[(nextIndex - 1) % DEMO_VEHICLES.length];

    const threshold = SERVER_CONFIG.speedThresholdKmh;
    const isOverspeeding = speed > threshold;
    const status = isOverspeeding ? 'Pending Review' : 'Normal';
    const timestamp = new Date().toISOString();
    const tempCode = `RD-${String(1000 + nextIndex)}`;

    const insertResult = db
      .prepare(
        `
        INSERT INTO speed_readings (reading_code, vehicle_id, speed, timestamp, is_overspeeding, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `
      )
      .run(tempCode, vehicleId, speed, timestamp, isOverspeeding ? 1 : 0, status);

    const insertedId = Number(insertResult.lastInsertRowid);
    const finalCode = `RD-${String(1000 + insertedId)}`;
    if (finalCode !== tempCode) {
      db.prepare('UPDATE speed_readings SET reading_code = ? WHERE id = ?').run(finalCode, insertedId);
    }

    const savedRow = db.prepare('SELECT * FROM speed_readings WHERE id = ?').get(insertedId);
    const reading = formatReadingRow(savedRow);

    return res.status(201).json({
      reading,
      threshold,
      message: isOverspeeding
        ? `Overspeeding detected (${speed} km/h > ${threshold} km/h). Saved and sent to the Review Queue.`
        : `Normal speed reading (${speed} km/h <= ${threshold} km/h) saved.`,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to save speed reading.', details: err.message });
  }
});

router.get('/review-queue', (req, res) => {
  try {
    const { status } = req.query;
    let sql = 'SELECT * FROM speed_readings WHERE is_overspeeding = 1';
    const params = [];

    if (status && typeof status === 'string' && status !== 'All') {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY id DESC';
    const rows = db.prepare(sql).all(...params);
    const summary = getSummaryStats();

    res.json({
      cases: rows.map(formatReadingRow),
      pendingCount: summary.pendingReview,
      speedThreshold: SERVER_CONFIG.speedThresholdKmh,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load review queue.', details: err.message });
  }
});

router.patch('/review-queue/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid reading ID.' });
    }

    const decision = req.body?.decision;
    if (!VALID_REVIEW_DECISIONS.has(decision)) {
      return res.status(400).json({ error: "Decision must be 'Approved' or 'Rejected'." });
    }

    const existing = db.prepare('SELECT * FROM speed_readings WHERE id = ?').get(id);
    if (!existing) {
      return res.status(404).json({ error: 'Review case not found.' });
    }
    if (!existing.is_overspeeding) {
      return res.status(400).json({ error: 'Only overspeeding readings can be reviewed.' });
    }

    const notes = typeof req.body?.notes === 'string' ? req.body.notes.trim() : null;
    const reviewedAt = new Date().toISOString();

    db.prepare(
      `
      UPDATE speed_readings
      SET status = ?, review_notes = ?, reviewed_at = ?
      WHERE id = ?
    `
    ).run(decision, notes || null, reviewedAt, id);

    const updated = db.prepare('SELECT * FROM speed_readings WHERE id = ?').get(id);
    return res.json({
      reading: formatReadingRow(updated),
      message: `Case ${updated.reading_code} marked as ${decision}.`,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to update review case.', details: err.message });
  }
});

router.delete('/readings', (_req, res) => {
  try {
    db.prepare('DELETE FROM speed_readings').run();
    db.prepare("DELETE FROM sqlite_sequence WHERE name = 'speed_readings'").run();
    return res.json({ message: 'All speed readings cleared.' });
  } catch (err) {
    return res.status(500).json({ error: 'Failed to clear speed readings.', details: err.message });
  }
});

export default router;
