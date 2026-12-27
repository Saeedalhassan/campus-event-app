import { askConfirm } from '../components/ConfirmBox';
import PendingApprovals from '../components/PendingApprovals';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import { BarChart3, Calendar, GraduationCap, Megaphone, Users, Clock, CheckCircle, MessageCircle } from 'lucide-react';
import {
  adminGetStats, adminGetUsers, adminGetEvents,
  adminApproveEvent, adminRejectEvent,
  adminDeleteEvent, adminDeleteUser, adminChangeRole
} from '../services/api';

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
    if (user === undefined) return;
    if (!user || user.role !== 'admin') return navigate('/');
    loadStats();
    // eslint-disable-next-line
  }, [user]);

  const loadStats = async () => {
  try {
    const res = await adminGetStats();
    setStats(res.data);
  } catch (err) {
    console.log('Stats error:', err);
  }
};

  const loadUsers = async () => {
    try {
      const res = await adminGetUsers();
      setUsers(res.data);
    } catch (err) {
      console.log('Users error:', err);
      toast.error('Failed to load users');
    }
  };

  const loadEvents = async () => {
  try {
    const res = await adminGetEvents();
    setEvents(res.data);
  } catch (err) {
    console.log('Events error:', err);
  }
};

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === 'users') loadUsers();
    if (tab === 'events') loadEvents();
  };

  const handleRoleChange = async (id, role) => {
    try {
      await adminChangeRole(id, role);
      toast.success('Role updated!');
      loadUsers();
    } catch (err) {
      toast.error('Failed to update role');
    }
  };

  const handleDeleteUser = (id) => askConfirm({
  title: 'Delete user', message: `Delete ${users.find(u => u.id === id)?.name}? This cannot be undone.`,
  confirmText: 'Delete', busyText: 'Deleting…', danger: true,
  onConfirm: async () => {
    try {
      await adminDeleteUser(id);
      setUsers(users.filter(u => u.id !== id));
      toast.success('User deleted!');
    } catch (err) { toast.error('Failed to delete user'); }
  }
});

const handleApprove = (id) => askConfirm({
  title: 'Approve event', message: `Do you want to approve "${events.find(e => e.id === id)?.title}"?`,
  confirmText: 'Approve', busyText: 'Approving…',
  onConfirm: async () => {
    try {
      await adminApproveEvent(id);
      toast.success('Event approved!');
      await loadEvents();
      await loadStats();
    } catch (err) { toast.error('Failed to approve event'); }
  }
});

const handleReject = (id) => askConfirm({
  title: 'Reject event', message: `Reject "${events.find(e => e.id === id)?.title}"?`,
  confirmText: 'Reject', busyText: 'Rejecting…', danger: true, needsReason: true,
  onConfirm: async (text) => {
    try {
      await adminRejectEvent(id, text);
      toast.success('Event rejected!');
      await loadEvents();
      await loadStats();
    } catch (err) { toast.error('Failed to reject event'); }
  }
});

const handleDeleteEvent = (id) => askConfirm({
  title: 'Delete event', message: `Delete "${events.find(e => e.id === id)?.title}"? This cannot be undone.`,
  confirmText: 'Delete', busyText: 'Deleting…', danger: true,
  onConfirm: async () => {
    try {
      await adminDeleteEvent(id);
      setEvents(events.filter(e => e.id !== id));
      toast.success('Event deleted!');
    } catch (err) { toast.error('Failed to delete event'); }
  }
});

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
          {['stats', 'events', 'students', 'organizers', 'users'].map(tab => (
            <button key={tab} onClick={() => handleTabChange(tab)}
              style={{
                ...styles.tab,
                background: activeTab === tab ? '#2E7D32' : colors.card,
                color: activeTab === tab ? '#fff' : colors.text
              }}>
              {tab === 'stats' ? <><BarChart3 size={14} /> Stats</> : tab === 'events' ? <><Calendar size={14} /> Events</> : tab === 'students' ? <><GraduationCap size={14} /> Students</> : tab === 'organizers' ? <><Megaphone size={14} /> Organizers</> : <><Users size={14} /> Users</>}
              {tab === 'students' && stats.pendingStudents > 0 && (
              <span style={styles.badge}>{stats.pendingStudents}</span>
              )}
              {tab === 'organizers' && stats.pendingOrganizers > 0 && (
              <span style={styles.badge}>{stats.pendingOrganizers}</span>
              )}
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
              { label: 'Total Users', value: stats.totalUsers,icon: <Users /> , color: '#3498db' },
              { label: 'Total Events', value: stats.totalEvents, icon: <Calendar />, color: '#2E7D32' },
              { label: 'Pending Events', value: stats.pendingEvents, icon: <Clock />, color: '#f39c12' },
              { label: 'Total RSVPs', value: stats.totalRsvps, icon: <CheckCircle />, color: '#9b59b6' },
              { label: 'Total Comments', value: stats.totalComments, icon: <MessageCircle />, color: '#1abc9c' }
            ].map(s => (
              <div key={s.label} style={{ ...styles.statCard, background: colors.card }}>
                <span style={{ fontSize: '1.3rem' }}>{s.icon}</span>
                <strong style={{ color: s.color, fontSize: '1.3rem' }}>{s.value || 0}</strong>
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
                <span style={{ ...styles.badge, marginLeft: '0.5rem', fontSize: '0.9rem', padding: '3px 10px', borderRadius: '10px' }}>
                  {stats.pendingEvents} pending
                </span>
              )}
            </h3>
            {events.length === 0 && (
              <p style={{ color: colors.subtext, textAlign: 'center', padding: '2rem' }}>
                No events found
              </p>
            )}
            {events.map(ev => {
              const badge = getStatusBadge(ev.status);
              return (
                <div key={ev.id} style={{ ...styles.row, background: colors.card }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <strong style={{ color: colors.text }}>{ev.title}</strong>
                      <span style={{ ...styles.statusBadge, background: badge.color }}>
                        {badge.label}
                      </span>
                    </div>
                    <p style={{ color: colors.subtext, margin: '0.2rem 0', fontSize: '0.85rem' }}>
                      By {ev.organizer_name} — 📍 {ev.location}
                    </p>
                    <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>
                      🗓 {new Date(ev.start_time).toLocaleDateString()}
                    </p>
                    {ev.status === 'rejected' && ev.rejection_reason && (
                      <p style={{ color: '#e74c3c', margin: '0.3rem 0 0', fontSize: '0.8rem' }}>
                        Reason: {ev.rejection_reason}
                      </p>
                    )}
                  </div>

                  <div style={styles.rowActions}>
                    {ev.status === 'pending' && (
                      <>
                        <button style={styles.approveBtn}
                          onClick={() => handleApprove(ev.id)}>
                          ✅ Approve
                        </button>
                        <button style={styles.rejectBtn}
                          onClick={() => handleReject(ev.id)}>
                          ❌ Reject
                        </button>
                      </>
                    )}
                    {ev.status === 'approved' && (
                      <button style={styles.viewBtn}
                        onClick={() => navigate(`/events/${ev.id}`)}>
                        View
                      </button>
                    )}
                    <button style={styles.deleteBtn}
                      onClick={() => handleDeleteEvent(ev.id)}>
                      🗑
                    </button>
                  </div>

                  {rejectingId === ev.id && (
                    <div style={{ width: '100%', marginTop: '0.8rem' }}>
                      <textarea
                        placeholder="Write rejection reason for the organizer..."
                        style={{
                          ...styles.rejectInput,
                          background: colors.input,
                          color: colors.text,
                          borderColor: colors.border
                        }}
                        value={rejectReason}
                        onChange={evt => setRejectReason(evt.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.3rem' }}>
                        <button style={styles.rejectBtn}
                          onClick={() => handleReject(ev.id)}>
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
        {activeTab === 'students' && (
        <PendingApprovals kind="students" onChange={loadStats} />
        )}
        {activeTab === 'organizers' && (
        <PendingApprovals kind="organizers" onChange={loadStats} />
        )}
        {activeTab === 'users' && (
          <div>
            <h3 style={{ color: colors.text, marginBottom: '1rem' }}>
              All Users ({users.length})
            </h3>
            {users.map(u => (
              <div key={u.id} style={{ ...styles.row, background: colors.card }}>
                <div style={{ flex: 1 }}>
                  <strong
                    style={{ color: '#4CAF50', cursor: 'pointer' }}
                    onClick={() => navigate(`/profile/${u.id}`)}>
                    {u.name}
                  </strong>
                  <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>
                    {u.email}
                  </p>
                  <p style={{ color: colors.subtext, margin: 0, fontSize: '0.85rem' }}>
                    Joined: {new Date(u.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div style={styles.rowActions}>
                  <select value={u.role}
                    onChange={evt => handleRoleChange(u.id, evt.target.value)}
                    style={{ ...styles.select, background: colors.input, color: colors.text }}>
                    <option value="student">Student</option>
                    <option value="organizer">Organizer</option>
                    <option value="admin">Admin</option>
                  </select>
                  <button style={styles.deleteBtn}
                    onClick={() => handleDeleteUser(u.id)}>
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
  approveBtn: { padding: '0.5rem 1rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' },
  rejectBtn: { padding: '0.5rem 1rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' },
  viewBtn: { padding: '0.5rem 1rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' },
  deleteBtn: { padding: '0.5rem 1rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' },
  rejectInput: { width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1px solid', fontSize: '0.9rem', boxSizing: 'border-box', height: '80px', resize: 'vertical' },
  select: { padding: '0.4rem', borderRadius: '5px', border: '1px solid #ddd', cursor: 'pointer' }
};

// Compact admin panel
Object.assign(styles.page, { padding: '1rem 0.75rem' });
Object.assign(styles.header, { marginBottom: '0.8rem' });
Object.assign(styles.tabs, { flexWrap: 'nowrap', overflowX: 'auto', gap: '0.4rem', paddingBottom: '0.3rem', marginBottom: '1rem' });
Object.assign(styles.tab, { flexShrink: 0, display: 'flex', alignItems: 'center', gap: '0.3rem', padding: '0.4rem 0.8rem', fontSize: '0.8rem' });
Object.assign(styles.statsGrid, { gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', gap: '0.6rem' });
Object.assign(styles.statCard, { padding: '0.8rem', alignItems: 'center', gap: '0.1rem' });
Object.assign(styles.row, { padding: '0.7rem', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.85rem' });
[styles.approveBtn, styles.rejectBtn, styles.viewBtn, styles.deleteBtn].forEach(b =>
  Object.assign(b, { padding: '0.35rem 0.7rem', fontSize: '0.78rem' }));