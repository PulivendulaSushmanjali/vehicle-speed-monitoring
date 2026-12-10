import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { fetchReviewQueue, submitReviewDecision } from '../services/readingService';

const QUEUE_FILTERS = ['All', 'Pending Review', 'Approved', 'Rejected'];

export default function ReviewQueue({ onQueueUpdated }) {
  const [cases, setCases] = useState([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [speedThreshold, setSpeedThreshold] = useState(null);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchReviewQueue(statusFilter);
      setCases(data.cases || []);
      setPendingCount(data.pendingCount ?? 0);
      setSpeedThreshold(data.speedThreshold ?? null);
      if (onQueueUpdated) {
        onQueueUpdated(data.pendingCount ?? 0);
      }
    } catch (err) {
      setError(err.message || 'Failed to load review queue.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, onQueueUpdated]);

  useEffect(() => {
    loadQueue();
  }, [loadQueue]);

  async function handleDecision(id, decision) {
    if (processingId !== null) {
      return;
    }

    setProcessingId(id);
    setNotice(null);
    setError(null);

    try {
      const result = await submitReviewDecision(id, { decision });
      setNotice(result.message);
      await loadQueue();
    } catch (err) {
      setError(err.message || 'Failed to update review case.');
    } finally {
      setProcessingId(null);
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Review Queue</h1>
          <p className="page-description">
            Inspect overspeeding readings exceeding{' '}
            {speedThreshold !== null ? `${speedThreshold} km/h` : 'the configured limit'} and approve or reject flagged cases.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={loadQueue}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'spinner' : ''} />
            <span>Refresh Queue</span>
          </button>
          <Link to="/" className="btn btn-secondary">
            <ArrowLeft size={16} />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>{error}</div>
        </div>
      )}

      {notice && (
        <div className="alert alert-success" role="status">
          <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>{notice}</div>
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ShieldAlert size={18} color="#b45309" />
              Flagged Overspeeding Cases ({pendingCount} Pending)
            </h2>
            <p className="card-subtitle">
              Cases enter this queue automatically when submitted speeds exceed the backend threshold.
            </p>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
            <span>Filter:</span>
            <select
              className="select-input"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {QUEUE_FILTERS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        </div>

        {loading ? (
          <div className="empty-state">
            <Loader2 size={28} className="spinner" color="#2563eb" />
            <h3>Loading Review Queue</h3>
            <p>Fetching overspeeding cases from the backend...</p>
          </div>
        ) : cases.length === 0 ? (
          <div className="empty-state">
            <ShieldAlert size={32} color="#94a3b8" />
            <h3>No Overspeeding Cases Found</h3>
            <p>
              Submit a reading exceeding the speed threshold (such as 75 km/h) from Demo Controls to generate a review case.
            </p>
            <Link to="/demo-controls" className="btn btn-primary">
              Open Demo Controls
            </Link>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reading ID</th>
                  <th>Vehicle ID</th>
                  <th>Speed (km/h)</th>
                  <th>Timestamp</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {cases.map((item) => {
                  const isPending = item.status === 'Pending Review';
                  const isBusy = processingId === item.id;

                  return (
                    <tr key={item.id}>
                      <td className="tabular-nums" style={{ fontWeight: 600 }}>
                        {item.readingId}
                      </td>
                      <td>{item.vehicleId}</td>
                      <td className="tabular-nums" style={{ fontWeight: 700, color: '#b91c1c' }}>
                        {item.speed} km/h
                      </td>
                      <td className="tabular-nums">
                        {new Date(item.timestamp).toLocaleString()}
                      </td>
                      <td>
                        <span
                          className={`status-badge status-${item.status
                            .toLowerCase()
                            .replace(/\s+/g, '-')}`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td>
                        {isPending ? (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-success"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              disabled={processingId !== null}
                              onClick={() => handleDecision(item.id, 'Approved')}
                            >
                              <CheckCircle2 size={14} />
                              <span>{isBusy ? 'Saving...' : 'Approve'}</span>
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger"
                              style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                              disabled={processingId !== null}
                              onClick={() => handleDecision(item.id, 'Rejected')}
                            >
                              <XCircle size={14} />
                              <span>{isBusy ? 'Saving...' : 'Reject'}</span>
                            </button>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                            Reviewed {item.reviewedAt ? new Date(item.reviewedAt).toLocaleString() : ''}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
