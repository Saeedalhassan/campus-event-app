import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useTheme } from '../context/ThemeContext';
import {
  adminPendingStudents, adminVerifyStudent, adminRejectStudent,
  adminPendingOrganizers, adminApproveOrganizer, adminRejectOrganizer
} from '../services/api';

export default function PendingApprovals({ kind, onChange }) {
  const { colors } = useTheme();
  const [items, setItems] = useState([]);
  const [rejectingId, setRejectingId] = useState(null);
  const [reason, setReason] = useState('');
  const isStudents = kind === 'students';

  const load = async () => {
    try {
      const res = isStudents ? await adminPendingStudents() : await adminPendingOrganizers();
      setItems(res.data);
    } catch (err) {
      toast.error('Failed to load list');
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line
  }, [kind]);

  const idOf = (item) => (isStudents ? item.id : item.request_id);

  const approve = async (item) => {
    try {
      if (isStudents) await adminVerifyStudent(item.id);
      else await adminApproveOrganizer(item.request_id);
      toast.success(isStudents ? 'Student verified!' : 'Organizer approved!');
      await load();
      if (onChange) onChange();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  const reject = async (item) => {
    if (!reason.trim()) return toast.error('Please write a reason');
    try {
      if (isStudents) await adminRejectStudent(item.id, reason);
      else await adminRejectOrganizer(item.request_id, reason);
      toast.success('Rejected and the person has been notified');
      setRejectingId(null);
      setReason('');
      await load();
      if (onChange) onChange();
    } catch (err) {
      toast.error('Action failed');
    }
  };

  return (
    <div>
      <h3 style={{ color: colors.text, marginBottom: '1rem' }}>
        {isStudents ? 'Pending Students' : 'Pending Organizers'} ({items.length})
      </h3>

      {items.length === 0 && (
        <p style={{ color: colors.subtext, textAlign: 'center', padding: '2rem' }}>
          Nothing waiting for approval 🎉
        </p>
      )}

      {items.map(item => (
        <div key={idOf(item)} style={{ background: colors.card, padding: '1rem', borderRadius: '10px', marginBottom: '0.8rem' }}>
          <strong style={{ color: colors.text }}>{item.name}</strong>
          <p style={{ color: colors.subtext, margin: '0.2rem 0', fontSize: '0.85rem' }}>{item.email}</p>
          <p style={{ color: colors.subtext, margin: '0.2rem 0', fontSize: '0.85rem' }}>
            {item.faculty} — {item.department}
          </p>
          <p style={{ color: colors.subtext, margin: '0.2rem 0', fontSize: '0.85rem' }}>
            Level {item.level} — Index: <strong style={{ color: colors.text }}>{item.index_number}</strong>
          </p>

          {!isStudents && (
            <div style={{ background: colors.background, padding: '0.7rem', borderRadius: '8px', margin: '0.5rem 0' }}>
              <p style={{ color: '#4CAF50', margin: 0, fontWeight: 'bold', fontSize: '0.9rem' }}>
                Wants to represent: {item.body_value} ({item.body_type})
              </p>
              <p style={{ color: colors.subtext, margin: '0.3rem 0 0', fontSize: '0.85rem' }}>
                Note: {item.note || 'No note provided'}
              </p>
              <p style={{ color: item.verification_status === 'verified' ? '#4CAF50' : '#f39c12', margin: '0.3rem 0 0', fontSize: '0.8rem' }}>
                Student verification: {item.verification_status}
              </p>
            </div>
          )}

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem', flexWrap: 'wrap' }}>
            <button onClick={() => approve(item)}
              style={{ padding: '0.5rem 1rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              ✅ {isStudents ? 'Verify' : 'Approve'}
            </button>
            <button onClick={() => setRejectingId(rejectingId === idOf(item) ? null : idOf(item))}
              style={{ padding: '0.5rem 1rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
              ❌ Reject
            </button>
          </div>

          {rejectingId === idOf(item) && (
            <div style={{ marginTop: '0.7rem' }}>
              <textarea placeholder="Write the reason..." value={reason}
                onChange={evt => setReason(evt.target.value)}
                style={{ width: '100%', padding: '0.7rem', borderRadius: '8px', border: '1px solid', borderColor: colors.border, background: colors.input, color: colors.text, boxSizing: 'border-box', height: '70px' }} />
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.3rem' }}>
                <button onClick={() => reject(item)}
                  style={{ padding: '0.5rem 1rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                  Send Rejection
                </button>
                <button onClick={() => { setRejectingId(null); setReason(''); }}
                  style={{ padding: '0.5rem 1rem', background: '#999', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}