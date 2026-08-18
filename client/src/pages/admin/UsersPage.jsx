import React, { useEffect, useState } from 'react';
import Sidebar from '../../components/Sidebar';
import Navbar from '../../components/Navbar';
import { userAPI } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { RefreshCw, Search } from 'lucide-react';

const DEPARTMENTS = ['All', 'Computer Engineering', 'Information Technology', 'Electronics & Telecom', 'Mechanical Engineering'];

export default function UsersPage() {
  const { socketService } = useSocket();
  const [users, setUsers] = useState([]);
  const [onlineIds, setOnlineIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersRes, onlineRes] = await Promise.all([
        userAPI.getUsers({ role: 'STUDENT' }),
        userAPI.getOnlineUsers()
      ]);
      setUsers(usersRes.data.users || []);
      const ids = new Set((onlineRes.data.onlineUsers || []).map(u => u.user_id || u.id));
      setOnlineIds(ids);
    } catch (err) {
      console.error('Users fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const unsubOn = socketService.on('USER_ONLINE', fetchData);
    const unsubOff = socketService.on('USER_OFFLINE', fetchData);
    return () => { unsubOn(); unsubOff(); };
  }, [socketService]);

  const filtered = users.filter(u => {
    const matchesDept = deptFilter === 'All' || u.department === deptFilter;
    const searchTerm = search.toLowerCase();
    const matchesSearch = !search ||
      u.name?.toLowerCase().includes(searchTerm) ||
      u.username?.toLowerCase().includes(searchTerm) ||
      u.department?.toLowerCase().includes(searchTerm);
    return matchesDept && matchesSearch;
  });

  const onlineCount = users.filter(u => onlineIds.has(u.id)).length;

  return (
    <div className="app-shell">
      <Sidebar />
      <div className="main-wrapper">
        <Navbar title="Users Directory" />
        <main className="page-content">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h1 style={{ fontSize: '1.6rem', marginBottom: '0.25rem' }}>Student Directory</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                {users.length} registered students · <span style={{ color: 'var(--accent-emerald)' }}>{onlineCount} online now</span>
              </p>
            </div>
            <button onClick={fetchData} className="btn btn-outline">
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="glass-card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem', display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1', minWidth: '200px' }}>
              <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }} />
              <input
                type="text"
                className="form-control"
                placeholder="Search by name, username, department..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
            <select className="form-select" value={deptFilter} onChange={e => setDeptFilter(e.target.value)} style={{ width: 'auto', minWidth: '200px' }}>
              {DEPARTMENTS.map(d => <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>)}
            </select>
          </div>

          <div className="glass-card">
            {loading ? (
              <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading users...</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Username</th>
                      <th>Department</th>
                      <th>Year</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(u => {
                      const isOnline = onlineIds.has(u.id);
                      return (
                        <tr key={u.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                              <div style={{
                                width: '32px', height: '32px', borderRadius: '50%',
                                background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: '0.8rem', fontWeight: 700, color: 'white', flexShrink: 0
                              }}>
                                {u.name ? u.name[0].toUpperCase() : 'S'}
                              </div>
                              <span style={{ fontWeight: 600 }}>{u.name}</span>
                            </div>
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            {u.username}
                          </td>
                          <td style={{ fontSize: '0.85rem' }}>{u.department || '—'}</td>
                          <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                            {u.year ? `Year ${u.year}` : '—'}
                          </td>
                          <td>
                            <span style={{
                              display: 'inline-flex', alignItems: 'center', gap: '0.4rem',
                              fontSize: '0.75rem', fontWeight: 600, padding: '0.2rem 0.6rem',
                              borderRadius: '12px',
                              background: isOnline ? 'rgba(16,185,129,0.15)' : 'rgba(107,114,128,0.15)',
                              color: isOnline ? '#34d399' : 'var(--text-dim)',
                              border: `1px solid ${isOnline ? 'rgba(16,185,129,0.3)' : 'rgba(107,114,128,0.2)'}`
                            }}>
                              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'currentColor', display: 'inline-block' }} />
                              {isOnline ? 'Online' : 'Offline'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>No students found matching filters.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
