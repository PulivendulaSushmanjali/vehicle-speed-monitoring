import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Gauge,
  Loader2,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import AboutDemo from '../components/AboutDemo';
import SpeedTrendChart from '../components/SpeedTrendChart';
import { fetchReadings } from '../services/readingService';

const STATUS_FILTERS = [
  'All',
  'Normal',
  'Overspeeding',
  'Pending Review',
  'Approved',
  'Rejected',
];

function getStatusBadgeClass(status) {
  switch (status) {
    case 'Normal':
      return 'status-normal';
    case 'Overspeeding':
      return 'status-overspeeding';
    case 'Pending Review':
      return 'status-pending-review';
    case 'Approved':
      return 'status-approved';
    case 'Rejected':
      return 'status-rejected';
    default:
      return 'status-rejected';
  }
}

export default function Dashboard({ onStatsSync }) {
  const [readings, setReadings] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    normal: 0,
    overspeeding: 0,
    pendingReview: 0,
    approved: 0,
    rejected: 0,
    speedThreshold: null,
  });
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const loadDashboardData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await fetchReadings();
        setReadings(data.readings || []);
        const nextSummary = data.summary || {
          total: 0,
          normal: 0,
          overspeeding: 0,
          pendingReview: 0,
          approved: 0,
          rejected: 0,
          speedThreshold: data.speedThreshold ?? null,
        };
        setSummary(nextSummary);
        if (onStatsSync) {
          onStatsSync(nextSummary.pendingReview || 0);
        }
      } catch (err) {
        setError(err.message || 'Failed to load dashboard data from backend.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onStatsSync]
  );

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const filteredReadings = useMemo(() => {
    if (statusFilter === 'All') {
      return readings;
    }
    return readings.filter((r) => r.status === statusFilter);
  }, [readings, statusFilter]);

  const speedMetrics = useMemo(() => {
    if (!readings.length) {
      return {
        latest: null,
        averageSpeed: 0,
        maxSpeed: 0,
        normalPercent: 0,
        overPercent: 0,
      };
    }

    const sum = readings.reduce((acc, item) => acc + Number(item.speed || 0), 0);
    const maxSpeed = Math.max(...readings.map((item) => Number(item.speed || 0)));
    const totalCount = summary.total || readings.length;
    const normalPercent = Math.round((summary.normal / totalCount) * 100);
    const overPercent = Math.round((summary.overspeeding / totalCount) * 100);

    return {
      latest: readings[0],
      averageSpeed: (sum / readings.length).toFixed(1),
      maxSpeed,
      normalPercent,
      overPercent,
    };
  }, [readings, summary]);

  const thresholdDisplay =
    summary.speedThreshold !== null && summary.speedThreshold !== undefined
      ? `${summary.speedThreshold} km/h`
      : 'Configured Limit';

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Vehicle Monitoring Dashboard</h1>
          <p className="page-description">
            Live overview of submitted vehicle speed readings, compliance ratios, and review queue status.
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadDashboardData({ silent: true })}
            disabled={loading || refreshing}
          >
            <RefreshCw size={16} className={refreshing ? 'spinner' : ''} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Data'}</span>
          </button>
          <Link to="/demo-controls" className="btn btn-primary">
            Open Demo Controls
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
          <div style={{ flex: 1 }}>
            <strong>Unable to load dashboard records:</strong> {error}
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => loadDashboardData()}
          >
            Retry
          </button>
        </div>
      )}

      {/* A. Dashboard Summary Cards */}
      <section className="summary-grid" aria-label="Dashboard summary cards">
        <article className="stat-card">
          <div>
            <div className="stat-label">Total Speed Readings</div>
            <div className="stat-value tabular-nums">{summary.total}</div>
            <div className="stat-meta">All recorded telemetry</div>
          </div>
          <span className="stat-icon stat-icon-blue" aria-hidden="true">
            <Activity size={20} />
          </span>
        </article>

        <article className="stat-card">
          <div>
            <div className="stat-label">Normal Readings</div>
            <div className="stat-value tabular-nums">{summary.normal}</div>
            <div className="stat-meta">Within {thresholdDisplay}</div>
          </div>
          <span className="stat-icon stat-icon-green" aria-hidden="true">
            <CheckCircle2 size={20} />
          </span>
        </article>

        <article className="stat-card">
          <div>
            <div className="stat-label">Overspeeding Readings</div>
            <div className="stat-value tabular-nums">{summary.overspeeding}</div>
            <div className="stat-meta">Exceeded {thresholdDisplay}</div>
          </div>
          <span className="stat-icon stat-icon-red" aria-hidden="true">
            <AlertTriangle size={20} />
          </span>
        </article>

        <article className="stat-card">
          <div>
            <div className="stat-label">Pending Review Cases</div>
            <div className="stat-value tabular-nums">{summary.pendingReview}</div>
            <div className="stat-meta">Awaiting inspection</div>
          </div>
          <span className="stat-icon stat-icon-amber" aria-hidden="true">
            <Clock size={20} />
          </span>
        </article>
      </section>

      {/* D. Review Queue Connection Banner */}
      <section className="review-banner" aria-label="Review queue connection">
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <ShieldAlert size={22} color="#b45309" />
          <div>
            <div style={{ fontWeight: 700, color: '#78350f' }}>
              Review Queue: {summary.pendingReview} Pending{' '}
              {summary.pendingReview === 1 ? 'Case' : 'Cases'}
            </div>
            <div style={{ fontSize: '0.86rem', color: '#92400e' }}>
              {summary.pendingReview > 0
                ? 'Overspeeding readings exceeding the threshold require inspection in the Review Queue.'
                : 'All overspeeding cases have been reviewed or no overspeeding readings are pending.'}
            </div>
          </div>
        </div>

        <Link to="/review-queue" className="btn btn-primary">
          Go to Review Queue ({summary.pendingReview})
          <ArrowRight size={16} />
        </Link>
      </section>

      {loading ? (
        <section className="card">
          <div className="empty-state">
            <Loader2 size={28} className="spinner" color="#2563eb" />
            <h3>Loading Vehicle Monitoring Data</h3>
            <p>Fetching speed readings and summary statistics from the backend...</p>
          </div>
        </section>
      ) : (
        <>
          {/* C. Speed Monitoring Section */}
          <section className="dashboard-grid" aria-label="Speed monitoring analysis">
            <article className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    <TrendingUp size={18} color="#2563eb" />
                    Speed Reading Trends
                  </h2>
                  <p className="card-subtitle">
                    Recent speed activity plotted against the {thresholdDisplay} limit
                  </p>
                </div>
              </div>
              <SpeedTrendChart
                readings={readings}
                speedThreshold={summary.speedThreshold}
              />
            </article>

            <article className="card">
              <div className="card-header">
                <div>
                  <h2 className="card-title">
                    <Gauge size={18} color="#2563eb" />
                    Speed Comparison
                  </h2>
                  <p className="card-subtitle">
                    Normal versus overspeeding readings and recent activity
                  </p>
                </div>
              </div>

              <div className="comparison-bars">
                <div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      marginBottom: '6px',
                    }}
                  >
                    <span style={{ color: '#15803d' }}>
                      Normal: {summary.normal} ({speedMetrics.normalPercent}%)
                    </span>
                    <span style={{ color: '#b91c1c' }}>
                      Overspeeding: {summary.overspeeding} ({speedMetrics.overPercent}%)
                    </span>
                  </div>
                  <div className="ratio-track" aria-label="Normal versus overspeeding ratio">
                    <div
                      className="ratio-normal"
                      style={{ width: `${speedMetrics.normalPercent}%` }}
                    />
                    <div
                      className="ratio-over"
                      style={{ width: `${speedMetrics.overPercent}%` }}
                    />
                  </div>
                </div>

                <div className="metric-pair-grid">
                  <div className="mini-metric">
                    <div className="mini-metric-label">Average Speed</div>
                    <div className="mini-metric-value tabular-nums">
                      {readings.length ? `${speedMetrics.averageSpeed} km/h` : '—'}
                    </div>
                  </div>
                  <div className="mini-metric">
                    <div className="mini-metric-label">Peak Speed</div>
                    <div className="mini-metric-value tabular-nums">
                      {readings.length ? `${speedMetrics.maxSpeed} km/h` : '—'}
                    </div>
                  </div>
                </div>

                <div className="mini-metric">
                  <div className="mini-metric-label">Latest Speed Activity</div>
                  {speedMetrics.latest ? (
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        marginTop: '6px',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span className="tabular-nums" style={{ fontWeight: 700 }}>
                        {speedMetrics.latest.vehicleId} · {speedMetrics.latest.speed} km/h
                      </span>
                      <span
                        className={`status-badge ${getStatusBadgeClass(
                          speedMetrics.latest.status
                        )}`}
                      >
                        {speedMetrics.latest.status}
                      </span>
                    </div>
                  ) : (
                    <div style={{ marginTop: '6px', fontSize: '0.86rem', color: '#64748b' }}>
                      No readings recorded yet.
                    </div>
                  )}
                </div>
              </div>
            </article>
          </section>

          {/* B. Recent Speed Readings Table */}
          <section className="card" aria-label="Recent speed readings">
            <div className="card-header">
              <div>
                <h2 className="card-title">Recent Speed Readings</h2>
                <p className="card-subtitle">
                  Showing {filteredReadings.length} of {readings.length} recorded readings
                </p>
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.85rem', fontWeight: 600 }}>
                <span>Filter Status:</span>
                <select
                  className="select-input"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  {STATUS_FILTERS.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {filteredReadings.length === 0 ? (
              <div className="empty-state">
                <Gauge size={32} color="#94a3b8" />
                <h3>No Speed Readings Available</h3>
                <p>
                  {readings.length === 0
                    ? 'Submit sample vehicle speeds from the Demo Controls page to populate the dashboard.'
                    : `No readings match the "${statusFilter}" status filter.`}
                </p>
                {readings.length === 0 && (
                  <Link to="/demo-controls" className="btn btn-primary">
                    Go to Demo Controls
                    <ArrowRight size={16} />
                  </Link>
                )}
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
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReadings.map((reading) => (
                      <tr key={reading.id}>
                        <td className="tabular-nums" style={{ fontWeight: 600 }}>
                          {reading.readingId}
                        </td>
                        <td>{reading.vehicleId}</td>
                        <td
                          className="tabular-nums"
                          style={{
                            fontWeight: 700,
                            color: reading.isOverspeeding ? '#b91c1c' : '#0f172a',
                          }}
                        >
                          {reading.speed} km/h
                        </td>
                        <td className="tabular-nums">
                          {new Date(reading.timestamp).toLocaleString()}
                        </td>
                        <td>
                          <span
                            className={`status-badge ${getStatusBadgeClass(
                              reading.status
                            )}`}
                          >
                            {reading.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}

      {/* Avinash's About This Demo Card */}
      <AboutDemo />
    </div>
  );
}
