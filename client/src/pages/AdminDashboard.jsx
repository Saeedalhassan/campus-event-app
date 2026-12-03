import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import axios from 'axios';
const API = axios.create({ baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api' });
API.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default function AdminDashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('stats');
  const [stats, setStats] = useState({});
  const [users, setUsers] = useState([]);
  const [events, setEvents] = useState([]);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingId, setRejectingId] = useState(null);

  useEffect(() => {
    if (!user || user.role !== 'admin') return navigate('/');
    loadStats();
    // eslint-disable-next-line
  }, [user]);

  const loadStats = async () => {
    const res = await API.get('/admin/stats');
    setStats(res.data);
  };

  const loadUsers = async () => {
    const res = await API.get('/admin/users');
    setUsers(res.data);
  };

  const loadEvents = async () => {
    const res = await API.get('/admin/events');
    setEvents(res.data);
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'users') loadUsers();
    if (tab === 'events') loadEvents();
  };

  const handleRoleChange = async (id, role) => {
    await API.put(`/admin/users/${id}/role`, { role });
    toast.success('Role updated!');
    loadUsers();
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Delete this user?')) return;
    await API.delete(`/admin/users/${id}`);
    setUsers(users.filter(u => u.id !== id));
    toast.success('User deleted!');
  };

  const handleApprove = async (id) => {
    await API.put(`/admin/events/${id}/approve`);
    toast.success('Event approved and organizer notified!');
    loadEvents();
    loadStats();
  };

  const handleReject = async (id) => {
    if (!rejectReason.trim()) return toast.error('Please write a reason');
    await API.put(`/admin/events/${id}/reject`, { reason: rejectReason });
    toast.success('Event rejected and organizer notified!');
    setRejectingId(null);
    setRejectReason('');
    loadEvents();
    loadStats();
  };

  const handleDeleteEvent = async (id) => {
    if (!window.confirm('Delete this event?')) return;
    await API.delete(`/admin/events/${id}`);
    setEvents(events.filter(e => e.id !== id));
    toast.success('Event deleted!');
  };

  const getStatusBadge = (status) => {
    if (status === 'approved') return { label: '✅ Approved', color: '#2E7D32' };
    if (status === 'pending') return { label: '⏳ Pending', color: '#f39c12' };
    if (status === 'rejected') return { label: '❌ Rejected', color: '#e74c3c' };
    return { label: status, color: '#999' };
  };

  return (
    <div style={{ ...styles.page, background: colors.background }}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h2 style={{ color: colors.text }}>🛡️ Admin Dashboard</h2>
          <p style={{ color: colors.subtext }}>Manage CampusEvents UDS</p>
        </div>

        {/* TABS */}
        <div style={styles.tabs}>
          {['stats', 'events', 'users'].map(tab => (
            <button key={tab} onClick={() => handleTabChange(tab)}
              style={{ ...styles.tab, background: activeTab === tab ? '#2E7D32' : colors.card, color: activeTab === tab ? '#fff' : colors.text }}>
              {tab === 'stats' ? '📊 Stats' : tab === 'events' ? '📅 Events' : '👥 Users'}
              {tab === 'events' && stats.pendingEvents > 0 && (
                <span style={styles.badge}>{stats.pendingEvents}</span>
              )}
            </button>
          ))}
        </div>

        {/* STATS TAB */}
        {activeTab === 'stats' && (
          <div style={styles.statsGrid}>
            {[
              { label: 'Total Users', value: stats.totalUsers, icon: '👥', color: '#3498db' },
              { label: 'Total Events', value: stats.totalEvents, icon: '📅', color: '#2E7D32' },
              { label: 'Pending Events', value: stats.pendingEvents, icon: '⏳', color: '#f39c12' },
              { label: 'Total RSVPs', value: stats.totalRsvps, icon: '✅', color: '#9b59b6' },
              { label: 'Total Comments', value: stats.totalComments, icon: '💬', color: '#1abc9c' }
            ].map(s => (
              <div key={s.label} style={{ ...styles.statCard, background: colors.card }}>
                <span style={{ fontSize: '2rem' }}>{s.icon}</span>
                <strong style={{ color: s.color, fontSize: '2rem' }}>{s.value || 0}</strong>
                <span style={{ color: colors.subtext, fontSize: '0.85rem' }}>{s.label}</span>
              </div>
            ))}
          </div>
        )}

        {/* EVENTS TAB */}
        {activeTab === 'events' && (
          <div>
            <h3 style={{ color: colors.text, marginBottom: '1rem' }}>
              All Events ({events.length})
              {stats.pendingEvents > 0 && (
                <span style={{ ...styles.badge, marginLeft: '0.5rem', fontSize: '0.9rem' }}>
                  {stats.pendingEvents} pending
                </span>
              )}
            </h3>
            {events.map(e => {
              const badge = getStatusBadge(e.status);
              return (
                <div key={e.id} style={{ ...styles.row, background: colors.card }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: colors.text }}>{e.title}</strong>
                      <span style={{ ...styles.statusBadge, background: badge.color }}>
                        {badge.label}
                      </span>
                    </div>
                    <p style={{ color: colors.subtext, margin: '0.2rem 0', fontSize: '0.85rem' }}>
                      By {e.organizer_name} — 📍 {e.location}
                    </p>
                    <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>
                      🗓 {new Date(e.start_time).toLocaleDateString()}
                    </p>
                    {e.status === 'rejected' && e.rejection_reason && (
                      <p style={{ color: '#e74c3c', margin: '0.3rem 0 0', fontSize: '0.8rem' }}>
                        Reason: {e.rejection_reason}
                      </p>
                    )}
                  </div>
                  <div style={styles.rowActions}>
                    {e.status === 'pending' && (
                      <>
                        <button style={styles.approveBtn} onClick={() => handleApprove(e.id)}>
                          ✅ Approve
                        </button>
                        <button style={styles.rejectBtn}
                          onClick={() => setRejectingId(rejectingId === e.id ? null : e.id)}>
                          ❌ Reject
                        </button>
                      </>
                    )}
                    {e.status === 'approved' && (
                      <button style={styles.viewBtn} onClick={() => navigate(`/events/${e.id}`)}>
                        View
                      </button>
                    )}
                    <button style={styles.deleteBtn} onClick={() => handleDeleteEvent(e.id)}>
                      🗑
                    </button>
                  </div>

                  {rejectingId === e.id && (
                    <div style={{ width: '100%', marginTop: '0.5rem' }}>
                      <textarea
                        placeholder="Write rejection reason..."
                        style={{ ...styles.rejectInput, background: colors.input, color: colors.text, borderColor: colors.border }}
                        value={rejectReason}
                        onChange={evt => setRejectReason(evt.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.3rem' }}>
                        <button style={styles.rejectBtn} onClick={() => handleReject(e.id)}>
                          Send Rejection
                        </button>
                        <button style={{ ...styles.rejectBtn, background: '#999' }}
                          onClick={() => { setRejectingId(null); setRejectReason(''); }}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div>
            <h3 style={{ color: colors.text, marginBottom: '1rem' }}>All Users ({users.length})</h3>
            {users.map(u => (
              <div key={u.id} style={{ ...styles.row, background: colors.card }}>
                <div style={{ flex: 1 }}>
                  <strong style={{ color: '#4CAF50', cursor: 'pointer' }}
                    onClick={() => navigate(`/profile/${u.id}`)}>
                    {u.name}
                  </strong>
                  <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>{u.email}</p>
                  <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>
                    Joined: {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div style={styles.rowActions}>
                  <select value={u.role}
                    onChange={e => handleRoleChange(u.id, e.target.value)}
                    style={{ ...styles.select, background: colors.input, color: colors.text }}>
                    <option value="student">Student</option>
                    <option value="organizer">Organizer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button style={styles.deleteBtn} onClick={() => handleDeleteUser(u.id)}>
                    🗑 Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', padding: '1.5rem 1rem' },
  container: { maxWidth: '1000px', margin: '0 auto' },
  header: { marginBottom: '1.5rem' },
  tabs: { display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  tab: { padding: '0.7rem 1.2rem', border: 'none', borderRadius: '25px', cursor: 'pointer', fontWeight: 'bold', position: 'relative' },
  badge: { background: '#e74c3c', color: '#fff', borderRadius: '50%', padding: '2px 7px', fontSize: '0.75rem', marginLeft: '0.3rem' },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '1rem' },
  statCard: { padding: '1.5rem', borderRadius: '12px', textAlign: 'center', display: 'flex', flexDirection: 'column', gap: '0.3rem', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' },
  row: { padding: '1rem', borderRadius: '10px', marginBottom: '0.8rem', display: 'flex', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap' },
  rowActions: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' },
  statusBadge: { color: '#fff', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 'bold' },
  approveBtn: { padding: '0.4rem 0.8rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' },
  rejectBtn: { padding: '0.4rem 0.8rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: 'bold' },
  viewBtn: { padding: '0.4rem 0.8rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  deleteBtn: { padding: '0.4rem 0.8rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  rejectInput: { width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1px solid', fontSize: '0.9rem', boxSizing: 'border-box', height: '80px', resize: 'vertical' },
  select: { padding: '0.4rem', borderRadius: '5px', border: '1px solid #ddd', cursor: 'pointer' }
};