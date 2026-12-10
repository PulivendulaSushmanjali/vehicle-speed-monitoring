import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Gauge,
  Loader2,
  Send,
  ShieldAlert,
} from 'lucide-react';
import AboutDemo from '../components/AboutDemo';
import { fetchSystemConfig, submitSpeedReading } from '../services/readingService';

const PRESET_SPEEDS = [
  {
    speed: 48,
    label: 'Send 48 km/h',
    caption: 'Cruising urban speed sample',
    variant: 'speed-preset-normal',
  },
  {
    speed: 60,
    label: 'Send 60 km/h',
    caption: 'Steady highway boundary sample',
    variant: 'speed-preset-limit',
  },
  {
    speed: 75,
    label: 'Send 75 km/h',
    caption: 'High-speed alert sample',
    variant: 'speed-preset-over',
  },
];

const VEHICLE_OPTIONS = ['VH-101', 'VH-102', 'VH-103', 'VH-104', 'VH-105'];

export default function DemoControls({ onReadingSubmitted }) {
  const [selectedVehicle, setSelectedVehicle] = useState('VH-101');
  const [configuredThreshold, setConfiguredThreshold] = useState(null);
  const [configError, setConfigError] = useState(null);
  const [submittingSpeed, setSubmittingSpeed] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [recentSubmissions, setRecentSubmissions] = useState([]);

  useEffect(() => {
    let active = true;
    async function loadConfig() {
      try {
        const config = await fetchSystemConfig();
        if (active) {
          setConfiguredThreshold(config.speedThreshold);
          setConfigError(null);
        }
      } catch (err) {
        if (active) {
          setConfigError(err.message || 'Unable to load backend configuration.');
        }
      }
    }
    loadConfig();
    return () => {
      active = false;
    };
  }, []);

  async function handleSendSpeed(speed) {
    if (submittingSpeed !== null) {
      return;
    }

    setSubmittingSpeed(speed);
    setFeedback(null);

    try {
      const result = await submitSpeedReading({
        speed,
        vehicleId: selectedVehicle,
      });

      if (typeof result.threshold === 'number') {
        setConfiguredThreshold(result.threshold);
      }

      const saved = result.reading;
      setRecentSubmissions((prev) => [saved, ...prev].slice(0, 6));

      setFeedback({
        type: saved.isOverspeeding ? 'warning' : 'success',
        title: saved.isOverspeeding
          ? `Overspeeding Reading Submitted (${saved.speed} km/h)`
          : `Normal Speed Reading Submitted (${saved.speed} km/h)`,
        message: result.message,
        reading: saved,
      });

      if (onReadingSubmitted) {
        onReadingSubmitted();
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        title: `Failed to Submit ${speed} km/h Reading`,
        message: err.message || 'Backend request failed. Ensure the server is running.',
      });
    } finally {
      setSubmittingSpeed(null);
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1 className="page-title">Demo Controls</h1>
          <p className="page-description">
            Simulate vehicle speed readings and submit them to the vehicle monitoring system.
          </p>
        </div>

        <div className="header-actions">
          <Link to="/" className="btn btn-secondary">
            View Dashboard
            <ArrowRight size={16} />
          </Link>
          <Link to="/review-queue" className="btn btn-primary">
            Review Queue
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <section className="card" aria-label="Speed reading simulator">
        <div className="control-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Gauge size={18} color="#2563eb" />
            <span style={{ fontWeight: 600, fontSize: '0.92rem' }}>
              Backend Speed Threshold:{' '}
              {configuredThreshold !== null ? (
                <span className="tabular-nums">{configuredThreshold} km/h</span>
              ) : (
                <span>Loading...</span>
              )}
            </span>
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem', fontWeight: 600 }}>
            <span>Vehicle ID:</span>
            <select
              className="select-input"
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              disabled={submittingSpeed !== null}
            >
              {VEHICLE_OPTIONS.map((veh) => (
                <option key={veh} value={veh}>
                  {veh}
                </option>
              ))}
            </select>
          </label>
        </div>

        {configError && (
          <div className="alert alert-error" style={{ marginTop: '16px', marginBottom: 0 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              <strong>Backend Configuration Error:</strong> {configError}
            </div>
          </div>
        )}

        <div className="demo-controls-grid">
          {PRESET_SPEEDS.map(({ speed, label, caption, variant }) => {
            const isLoading = submittingSpeed === speed;
            const isDisabled = submittingSpeed !== null;
            const exceedsThreshold =
              configuredThreshold !== null && speed > configuredThreshold;

            return (
              <button
                key={speed}
                type="button"
                className={`speed-preset-btn ${variant}`}
                onClick={() => handleSendSpeed(speed)}
                disabled={isDisabled}
                aria-busy={isLoading}
              >
                <div className="speed-preset-top">
                  <span className="speed-preset-title">{label}</span>
                  {isLoading ? (
                    <Loader2 size={18} className="spinner" />
                  ) : (
                    <Send size={18} color={exceedsThreshold ? '#dc2626' : '#2563eb'} />
                  )}
                </div>
                <span className="speed-preset-desc">{caption}</span>
                {configuredThreshold !== null && (
                  <span
                    className={`status-badge ${
                      exceedsThreshold ? 'status-pending-review' : 'status-normal'
                    }`}
                  >
                    {exceedsThreshold ? 'Exceeds Limit → Review Queue' : 'Within Speed Limit'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {submittingSpeed !== null && (
          <div className="alert alert-info" role="status">
            <Loader2 size={18} className="spinner" style={{ flexShrink: 0, marginTop: '2px' }} />
            <div>
              Submitting <strong>{submittingSpeed} km/h</strong> reading for vehicle{' '}
              <strong>{selectedVehicle}</strong> to the backend...
            </div>
          </div>
        )}

        {feedback && (
          <div
            className={`alert ${
              feedback.type === 'error'
                ? 'alert-error'
                : feedback.type === 'warning'
                ? 'alert-warning'
                : 'alert-success'
            }`}
            role="status"
          >
            {feedback.type === 'error' ? (
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            ) : feedback.type === 'warning' ? (
              <ShieldAlert size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            ) : (
              <CheckCircle2 size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
            )}
            <div>
              <div style={{ fontWeight: 700 }}>{feedback.title}</div>
              <div style={{ marginTop: '2px' }}>{feedback.message}</div>
              {feedback.reading && (
                <div style={{ marginTop: '6px', fontSize: '0.82rem' }} className="tabular-nums">
                  Reading ID: <strong>{feedback.reading.readingId}</strong> · Vehicle:{' '}
                  <strong>{feedback.reading.vehicleId}</strong> · Status:{' '}
                  <strong>{feedback.reading.status}</strong>
                </div>
              )}
            </div>
          </div>
        )}

        {recentSubmissions.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <h2 className="card-title" style={{ marginBottom: '12px' }}>
              Session Submissions ({recentSubmissions.length})
            </h2>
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
                  {recentSubmissions.map((item) => (
                    <tr key={item.id}>
                      <td className="tabular-nums" style={{ fontWeight: 600 }}>
                        {item.readingId}
                      </td>
                      <td>{item.vehicleId}</td>
                      <td className="tabular-nums">{item.speed} km/h</td>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      <AboutDemo />
    </div>
  );
}
