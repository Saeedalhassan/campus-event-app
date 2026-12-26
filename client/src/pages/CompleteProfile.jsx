import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import { FACULTIES, LEVELS } from '../data/uds';

export default function CompleteProfile() {
  const { user, refreshUser } = useAuth();
  const { colors } = useTheme();
  const navigate = useNavigate();
  const [form, setForm] = useState({ faculty: '', department: '', level: '', index_number: '', phone: '' });

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) navigate('/login');
    else if (user.profile_complete && user.verification_status !== 'rejected') navigate('/');
    // eslint-disable-next-line
  }, [user]);

  const departments = FACULTIES.find(f => f.name === form.faculty)?.departments || [];
  const field = { width: '100%', padding: '0.9rem', margin: '0.4rem 0', borderRadius: '8px', border: '1px solid', fontSize: '1rem', boxSizing: 'border-box', background: colors.input, color: colors.text, borderColor: colors.border };

  const handleSubmit = async () => {
    try {
      await API.put('/auth/complete-profile', form);
      await refreshUser();
      toast.success('Profile completed!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save profile');
    }
  };

  return (
    <div style={{ minHeight: '100vh', padding: '2rem 1rem', background: colors.background }}>
      <div style={{ maxWidth: '450px', margin: '0 auto', background: colors.card, padding: '2rem', borderRadius: '15px' }}>
        <h2 style={{ color: colors.text }}>Complete Your Profile</h2>
        <p style={{ color: colors.subtext, marginBottom: '1rem' }}>
          We use this to send you the right event notifications.
        </p>
        <select style={field} value={form.faculty}
          onChange={e => setForm({ ...form, faculty: e.target.value, department: '' })}>
          <option value="">Select Faculty / School</option>
          {FACULTIES.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
        </select>
        <select style={field} value={form.department} disabled={!form.faculty}
          onChange={e => setForm({ ...form, department: e.target.value })}>
          <option value="">Select Department</option>
          {departments.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select style={field} value={form.level}
          onChange={e => setForm({ ...form, level: e.target.value })}>
          <option value="">Select Level</option>
          {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
        </select>
        <input placeholder="Index Number" style={field} value={form.index_number}
          onChange={e => setForm({ ...form, index_number: e.target.value })} />
        <input placeholder="Phone Number (optional)" style={field} value={form.phone}
          onChange={e => setForm({ ...form, phone: e.target.value })} />
        <button onClick={handleSubmit}
          style={{ width: '100%', padding: '0.9rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', marginTop: '0.8rem' }}>
          Save Profile
        </button>
      </div>
    </div>
  );
}