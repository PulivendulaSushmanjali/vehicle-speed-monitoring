import { NavLink } from 'react-router-dom';
import { Gauge, LayoutDashboard, ShieldAlert, SlidersHorizontal } from 'lucide-react';
import { PROJECT_INFO } from '../config/project';

export default function Navbar({ pendingReviewCount = 0 }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <NavLink to="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            <Gauge size={20} />
          </span>
          <span>
            {PROJECT_INFO.shortName}
            <span className="brand-sub">Vehicle Speed Monitoring</span>
          </span>
        </NavLink>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink
            to="/demo-controls"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <SlidersHorizontal size={16} />
            <span>Demo Controls</span>
          </NavLink>

          <NavLink
            to="/review-queue"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <ShieldAlert size={16} />
            <span>Review Queue</span>
            {pendingReviewCount > 0 && (
              <span className="nav-badge" aria-label={`${pendingReviewCount} pending review cases`}>
                {pendingReviewCount}
              </span>
            )}
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
