import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ShieldAlert,
  LayoutDashboard,
  Send,
  History,
  Users,
  Network,
  Bell,
  User,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar() {
  const { user } = useAuth();
  if (!user) return null;

  const isAdmin = user.role === 'ADMIN';

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo-icon">
          <ShieldAlert size={24} />
        </div>
        <div className="sidebar-brand">
          <h2>CampusCast</h2>
          <p>{isAdmin ? 'Admin Console' : 'Student Terminal'}</p>
        </div>
      </div>

      <nav className="sidebar-nav">
        {isAdmin ? (
          <>
            <NavLink to="/admin" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/admin/create-alert" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Send size={18} />
              <span>Create Alert</span>
            </NavLink>
            <NavLink to="/admin/alerts" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <History size={18} />
              <span>Alert History</span>
            </NavLink>
            <NavLink to="/admin/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Users size={18} />
              <span>Users Directory</span>
            </NavLink>
            <NavLink to="/admin/connections" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Network size={18} />
              <span>Network Connections</span>
            </NavLink>
          </>
        ) : (
          <>
            <NavLink to="/student" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/student/active-alerts" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Bell size={18} />
              <span>Active Alerts</span>
            </NavLink>
            <NavLink to="/student/history" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <History size={18} />
              <span>Alert History</span>
            </NavLink>
            <NavLink to="/student/profile" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <User size={18} />
              <span>Student Profile</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', textAlign: 'center' }}>
          Computer Networks Project <br />
          TCP / WebSocket Stream
        </div>
      </div>
    </aside>
  );
}
