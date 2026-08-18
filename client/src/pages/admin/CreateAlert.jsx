import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { alertAPI } from '../../services/api';
import { Send, AlertOctagon } from 'lucide-react';

const DEPARTMENTS = [
  'Computer Engineering',
  'Information Technology',
  'Electronics & Telecom',
  'Mechanical Engineering',
  'Civil Engineering'
];

const YEARS = [1, 2, 3, 4];

export default function CreateAlert() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    message: '',
    priority: 'NORMAL',
    target_type: 'ALL',
    target_dept: '',
    target_year: ''
  });
  const [status, setStatus] = useState(null); // { type: 'success'|'error', message, alertId }
  const [loading, setLoading] = useState(false);

  const handleChange = (field, value) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      // Reset dept/year if target_type changes
      if (field === 'target_type') {
        next.target_dept = '';
        next.target_year = '';
      }
      return next;
    });
    setStatus(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus(null);

    const payload = { ...form };
    if (payload.target_type === 'ALL') {
      payload.target_dept = null;
      payload.target_year = null;
    } else if (payload.target_type === 'DEPARTMENT') {
      payload.target_year = null;
    } else if (payload.target_type === 'YEAR') {
      payload.target_dept = null;
      payload.target_year = parseInt(payload.target_year, 10) || null;
    } else if (payload.target_type === 'DEPT_YEAR') {
      payload.target_year = parseInt(payload.target_year, 10) || null;
    }

    try {
      const res = await alertAPI.createAlert(payload);
      const { alert, targetedCount } = res.data;
      setStatus({
        type: 'success',
        message: `Alert broadcast successfully! Targeted ${targetedCount} student(s). Alert ID: #${alert.id}`,
        alertId: alert.id
      });
      setForm({ title: '', message: '', priority: 'NORMAL', target_type: 'ALL', target_dept: '', target_year: '' });
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create alert. Please check inputs.';
      setStatus({ type: 'error', message: msg });
    } finally {
      setLoading(false);
    }
  };

  const needsDept = ['DEPARTMENT', 'DEPT_YEAR'].includes(form.target_type);
  const needsYear = ['YEAR', 'DEPT_YEAR'].includes(form.target_type);

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Create Alert" />
        <main className="page-content">
          <div style={{ maxWidth: '720px' }}>
            <div style={{ marginBottom: '1.75rem' }}>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Broadcast New Alert</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                Alert will be pushed via WebSocket to all targeted connected students in real time.
              </p>
            </div>

            {status && (
              <div style={{
                padding: '1rem 1.25rem',
                borderRadius: '10px',
                marginBottom: '1.5rem',
                border: `1px solid ${status.type === 'success' ? 'rgba(16,185,129,0.5)' : 'rgba(239,68,68,0.5)'}`,
                background: status.type === 'success' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                color: status.type === 'success' ? '#34d399' : '#fca5a5',
                fontSize: '0.9rem'
              }}>
                {status.message}
                {status.alertId && (
                  <button
                    onClick={() => navigate(`/admin/alerts/${status.alertId}`)}
                    style={{ marginLeft: '1rem', background: 'none', border: 'none', color: '#93c5fd', cursor: 'pointer', textDecoration: 'underline', fontSize: '0.9rem' }}
                  >
                    View Details →
                  </button>
                )}
              </div>
            )}

            <div className="glass-card">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="alert-title">Alert Title *</label>
                  <input
                    id="alert-title"
                    type="text"
                    className="form-control"
                    value={form.title}
                    onChange={e => handleChange('title', e.target.value)}
                    placeholder="e.g. CAMPUS EMERGENCY - FIRE DRILL"
                    required
                    maxLength={200}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="alert-message">Alert Message *</label>
                  <textarea
                    id="alert-message"
                    className="form-control"
                    value={form.message}
                    onChange={e => handleChange('message', e.target.value)}
                    placeholder="Provide full alert details and instructions..."
                    required
                    rows={5}
                    maxLength={2000}
                    style={{ resize: 'vertical', minHeight: '100px' }}
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label htmlFor="alert-priority">Priority Level *</label>
                    <select
                      id="alert-priority"
                      className="form-select"
                      value={form.priority}
                      onChange={e => handleChange('priority', e.target.value)}
                    >
                      <option value="EMERGENCY">🔴 EMERGENCY</option>
                      <option value="IMPORTANT">🟡 IMPORTANT</option>
                      <option value="NORMAL">🔵 NORMAL</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label htmlFor="alert-target-type">Target Group *</label>
                    <select
                      id="alert-target-type"
                      className="form-select"
                      value={form.target_type}
                      onChange={e => handleChange('target_type', e.target.value)}
                    >
                      <option value="ALL">All Students</option>
                      <option value="DEPARTMENT">By Department</option>
                      <option value="YEAR">By Academic Year</option>
                      <option value="DEPT_YEAR">Department + Year</option>
                    </select>
                  </div>
                </div>

                {needsDept && (
                  <div className="form-group">
                    <label htmlFor="alert-dept">Target Department *</label>
                    <select
                      id="alert-dept"
                      className="form-select"
                      value={form.target_dept}
                      onChange={e => handleChange('target_dept', e.target.value)}
                      required
                    >
                      <option value="">— Select Department —</option>
                      {DEPARTMENTS.map(d => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                )}

                {needsYear && (
                  <div className="form-group">
                    <label htmlFor="alert-year">Target Academic Year *</label>
                    <select
                      id="alert-year"
                      className="form-select"
                      value={form.target_year}
                      onChange={e => handleChange('target_year', e.target.value)}
                      required
                    >
                      <option value="">— Select Year —</option>
                      {YEARS.map(y => (
                        <option key={y} value={y}>Year {y}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Priority preview */}
                {form.priority === 'EMERGENCY' && (
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.75rem 1rem', borderRadius: '8px',
                    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                    color: '#fca5a5', fontSize: '0.85rem', marginBottom: '1rem'
                  }}>
                    <AlertOctagon size={16} />
                    Emergency alerts will trigger a full-screen modal overlay on student browsers.
                  </div>
                )}

                <button
                  type="submit"
                  className="btn btn-danger"
                  style={{ width: '100%', padding: '0.85rem', fontSize: '1rem', marginTop: '0.5rem' }}
                  disabled={loading}
                >
                  <Send size={18} />
                  <span>{loading ? 'Broadcasting Alert...' : 'Send Alert Broadcast'}</span>
                </button>
              </form>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
