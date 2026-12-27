import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyEvents, getSavedEvents, deleteEvent } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import { askConfirm } from '../components/ConfirmBox';
import { Calendar, Bookmark, CheckCircle, PlusCircle, BarChart3, Inbox, MapPin } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigate = useNavigate();
  const [myEvents, setMyEvents] = useState([]);
  const [savedEvents, setSavedEvents] = useState([]);
  const [activeTab, setActiveTab] = useState(
    user?.role === 'student' ? 'rsvps' : 'my-events'
  );

  useEffect(() => {
    if (!user) return navigate('/login');
    if (user.role !== 'student') {
      getMyEvents().then(res => setMyEvents(res.data));
    }
    getSavedEvents().then(res => setSavedEvents(res.data));
    // eslint-disable-next-line
  }, [user]);

  const handleDelete = (id) => askConfirm({
  title: 'Delete event', message: `Delete "${myEvents.find(e => e.id === id)?.title}"?`,
  confirmText: 'Delete', busyText: 'Deleting…', danger: true,
  onConfirm: async () => {
    try {
      await deleteEvent(id);
      setMyEvents(myEvents.filter(e => e.id !== id));
      toast.success('Event deleted!');
    } catch (err) { toast.error('Failed to delete event'); }
  }
});

  const getStatusBadge = (status) => {
    if (status === 'approved') return { label: 'Approved', color: '#2E7D32' };
    if (status === 'pending') return { label: 'Pending Approval', color: '#f39c12' };
    if (status === 'rejected') return { label: 'Rejected', color: '#e74c3c' };
    return { label: status, color: '#999' };
  };

  return (
    <div style={{ ...styles.page, background: colors.background }}>
      <div style={styles.container}>
        <div style={styles.header}>
          <h2 style={{ color: colors.text }}>
            {user?.role === 'student' ? ' Student Dashboard' :
              user?.role === 'organizer' ? 'Organizer Dashboard' :
                '<Shield size={14} />Admin Dashboard'}
          </h2>
          <p style={{ color: colors.subtext }}>
            Welcome back, <strong style={{ color: '#4CAF50' }}>{user?.name}</strong>
          </p>
        </div>

        {/* TABS */}
        <div style={styles.tabs}>
          {user?.role === 'student' ? (
            <>
              <button onClick={() => setActiveTab('rsvps')}
                style={{ ...styles.tab, background: activeTab === 'rsvps' ? '#2E7D32' : colors.card, color: activeTab === 'rsvps' ? '#fff' : colors.text }}>
                <CheckCircle size={14} /> My RSVPs
              </button>
              <button onClick={() => setActiveTab('saved')}
                style={{ ...styles.tab, background: activeTab === 'saved' ? '#2E7D32' : colors.card, color: activeTab === 'saved' ? '#fff' : colors.text }}>
                <Bookmark size={14} /> Saved Events
              </button>
            </>
          ) : (
            <>
              <button onClick={() => setActiveTab('my-events')}
                style={{ ...styles.tab, background: activeTab === 'my-events' ? '#2E7D32' : colors.card, color: activeTab === 'my-events' ? '#fff' : colors.text }}>
                <Calendar size={14} /> My Events
              </button>
              <button onClick={() => setActiveTab('saved')}
                style={{ ...styles.tab, background: activeTab === 'saved' ? '#2E7D32' : colors.card, color: activeTab === 'saved' ? '#fff' : colors.text }}>
                <Bookmark size={14} /> Saved Events
              </button>
            </>
          )}
        </div>

        {/* STUDENT — MY RSVPs */}
        {activeTab === 'rsvps' && user?.role === 'student' && (
          <div>
            {savedEvents.length === 0 ? (
              <div style={styles.empty}>
                <p style={{ fontSize: '3rem' }}><Inbox size={32} /></p>
                <p style={{ color: colors.subtext }}>You haven't RSVPed to any events yet</p>
                <button style={styles.browseBtn} onClick={() => navigate('/')}>
                  Browse Events
                </button>
              </div>
            ) : (
              savedEvents.map(e => (
                <div key={e.id} style={{ ...styles.eventRow, background: colors.card }}>
                  <div>
                    <strong style={{ color: colors.text }}>{e.title}</strong>
                    <p style={{ color: colors.subtext, margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
                      <MapPin size={14} /> {e.location} — 🗓 {new Date(e.start_time).toLocaleDateString()}
                    </p>
                  </div>
                  <button style={styles.viewBtn} onClick={() => navigate(`/events/${e.id}`)}>
                    View
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* ORGANIZER — MY EVENTS */}
        {activeTab === 'my-events' && user?.role !== 'student' && (
          <div>
            <button style={styles.createBtn} onClick={() => navigate('/create-event')}>
              <PlusCircle size={14} /> Create New Event
            </button>
            {myEvents.length === 0 ? (
              <div style={styles.empty}>
                <p style={{ fontSize: '3rem' }}><Inbox size={32} /></p>
                <p style={{ color: colors.subtext }}>You haven't created any events yet</p>
              </div>
            ) : (
              myEvents.map(e => {
                const badge = getStatusBadge(e.status);
                return (
                  <div key={e.id} style={{ ...styles.eventRow, background: colors.card }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong style={{ color: colors.text }}>{e.title}</strong>
                        <span style={{ ...styles.statusBadge, background: badge.color }}>
                          {badge.label}
                        </span>
                      </div>
                      <p style={{ color: colors.subtext, margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
                        <MapPin size={14} /> {e.location} — 🗓 {new Date(e.start_time).toLocaleDateString()}
                      </p>
                      {e.status === 'rejected' && e.rejection_reason && (
                        <p style={{ color: '#e74c3c', margin: '0.3rem 0 0', fontSize: '0.85rem' }}>
                          Reason: {e.rejection_reason}
                        </p>
                      )}
                    </div>
                    <div style={styles.rowActions}>
                      <button style={styles.viewBtn} onClick={() => navigate(`/events/${e.id}`)}>View</button>
                      <button style={styles.analyticsBtn} onClick={() => navigate(`/analytics/${e.id}`)}><BarChart3 size={14} /></button>
                      <button style={styles.deleteBtn} onClick={() => handleDelete(e.id)}>Delete</button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* SAVED EVENTS */}
        {activeTab === 'saved' && (
          <div>
            {savedEvents.length === 0 ? (
              <div style={styles.empty}>
                <p style={{ fontSize: '3rem' }}><Bookmark size={14} /></p>
                <p style={{ color: colors.subtext }}>No saved events yet</p>
                <button style={styles.browseBtn} onClick={() => navigate('/')}>
                  Browse Events
                </button>
              </div>
            ) : (
              savedEvents.map(e => (
                <div key={e.id} style={{ ...styles.eventRow, background: colors.card }}>
                  <div>
                    <strong style={{ color: colors.text }}>{e.title}</strong>
                    <p style={{ color: colors.subtext, margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
                      <MapPin size={14} /> {e.location} — 🗓 {new Date(e.start_time).toLocaleDateString()}
                    </p>
                  </div>
                  <button style={styles.viewBtn} onClick={() => navigate(`/events/${e.id}`)}>View</button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', padding: '1.5rem 1rem' },
  container: { maxWidth: '900px', margin: '0 auto' },
  header: { marginBottom: '1.5rem' },
  tabs: { display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', flexWrap: 'wrap' },
  tab: { padding: '0.7rem 1.2rem', border: 'none', borderRadius: '25px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' },
  createBtn: { background: '#2E7D32', color: '#fff', border: 'none', padding: '0.8rem 1.5rem', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', marginBottom: '1rem', fontSize: '0.95rem' },
  eventRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem', borderRadius: '10px', marginBottom: '0.8rem', gap: '1rem', flexWrap: 'wrap' },
  statusBadge: { color: '#fff', padding: '2px 8px', borderRadius: '10px', fontSize: '0.75rem', fontWeight: 'bold' },
  rowActions: { display: 'flex', gap: '0.5rem' },
  viewBtn: { padding: '0.4rem 0.8rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  analyticsBtn: { padding: '0.4rem 0.8rem', background: '#3498db', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  deleteBtn: { padding: '0.4rem 0.8rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer' },
  empty: { textAlign: 'center', padding: '3rem' },
  browseBtn: { background: '#2E7D32', color: '#fff', border: 'none', padding: '0.8rem 1.5rem', borderRadius: '10px', cursor: 'pointer', fontWeight: 'bold', marginTop: '1rem' }
};

// Compact dashboard
Object.assign(styles.page, { padding: '1rem 0.75rem' });
Object.assign(styles.header, { marginBottom: '0.8rem' });
Object.assign(styles.tab, { padding: '0.4rem 0.8rem', fontSize: '0.8rem' });
Object.assign(styles.createBtn, { padding: '0.45rem 0.9rem', fontSize: '0.8rem', borderRadius: '8px' });
Object.assign(styles.eventRow, { padding: '0.65rem', marginBottom: '0.5rem', gap: '0.5rem', fontSize: '0.85rem' });
[styles.viewBtn, styles.analyticsBtn, styles.deleteBtn].forEach(b =>
  Object.assign(b, { padding: '0.3rem 0.65rem', fontSize: '0.75rem' }));