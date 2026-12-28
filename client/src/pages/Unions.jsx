import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getUnions, joinUnion, leaveUnion, createUnion, updateUnion, deleteUnion } from '../services/api';
import { askConfirm } from '../components/ConfirmBox';

export default function Unions() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const navigate = useNavigate();
  const [unions, setUnions] = useState([]);
  const [form, setForm] = useState({ name: '', description: '' });
  const [editingId, setEditingId] = useState(null);
  const isAdmin = user?.role === 'admin';

  const load = async () => {
    try {
      const res = await getUnions();
      setUnions(res.data);
    } catch (err) {
      toast.error('Failed to load unions');
    }
  };

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) return navigate('/login');
    load();
    // eslint-disable-next-line
  }, [user]);

  const toggle = async (u) => {
    try {
      if (u.joined) await leaveUnion(u.id);
      else await joinUnion(u.id);
      toast.success(u.joined ? `Left ${u.name}` : `Joined ${u.name}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed');
    }
  };

  const save = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    try {
      if (editingId) await updateUnion(editingId, form);
      else await createUnion(form);
      toast.success(editingId ? 'Union updated' : 'Union created');
      setForm({ name: '', description: '' });
      setEditingId(null);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const remove = (u) => askConfirm({
  title: 'Delete union', message: `Delete ${u.name}?`,
  confirmText: 'Delete', busyText: 'Deleting…', danger: true,
  onConfirm: async () => {
    try {
      await deleteUnion(u.id);
      toast.success('Union deleted');
      await load();
    } catch (err) { toast.error('Failed to delete'); }
  }
});

  const field = { width: '100%', padding: '0.8rem', margin: '0.3rem 0', borderRadius: '8px', border: '1px solid', borderColor: colors.border, background: colors.input, color: colors.text, boxSizing: 'border-box', fontSize: '1rem' };

  return (
    <div style={{ minHeight: '100vh', padding: '1.5rem 1rem', background: colors.background }}>
      <div style={{ maxWidth: '800px', margin: '0 auto' }}>
        <h2 style={{ color: colors.text }}>Unions & Groups</h2>
        <p style={{ color: colors.subtext, marginBottom: '1.5rem' }}>
          Join the unions you belong to so you receive their event alerts.
        </p>

        {isAdmin && (
          <div style={{ background: colors.card, padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem' }}>
            <h3 style={{ color: colors.text, marginBottom: '0.5rem' }}>
              {editingId ? 'Edit Union' : 'Create Union'}
            </h3>
            <input placeholder="Union name" style={field} value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })} />
            <input placeholder="Description (optional)" style={field} value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })} />
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.5rem' }}>
              <button onClick={save}
                style={{ padding: '0.6rem 1.2rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer' }}>
                {editingId ? 'Save Changes' : 'Create'}
              </button>
              {editingId && (
                <button onClick={() => { setEditingId(null); setForm({ name: '', description: '' }); }}
                  style={{ padding: '0.6rem 1.2rem', background: '#999', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}

        {unions.map(u => (
          <div key={u.id} style={{ background: colors.card, padding: '1rem', borderRadius: '12px', marginBottom: '0.8rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: '180px' }}>
              <strong style={{ color: colors.text, fontSize: '1.05rem' }}>{u.name}</strong>
              {u.description && (
                <p style={{ color: colors.subtext, margin: '0.2rem 0 0', fontSize: '0.85rem' }}>{u.description}</p>
              )}
              <p style={{ color: '#4CAF50', margin: '0.3rem 0 0', fontSize: '0.8rem' }}>
                {u.member_count} members
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {u.is_automatic ? (
                <span style={{ color: '#4CAF50', fontWeight: 'bold', fontSize: '0.85rem' }}>
                  ✓ Member automatically
                </span>
              ) : (
                <button onClick={() => toggle(u)}
                  style={{ padding: '0.5rem 1.2rem', background: u.joined ? '#999' : '#2E7D32', color: '#fff', border: 'none', borderRadius: '20px', fontWeight: 'bold', cursor: 'pointer' }}>
                  {u.joined ? '✓ Joined (Leave)' : '+ Join'}
                </button>
              )}
              {isAdmin && !u.is_automatic && (
                <>
                  <button onClick={() => { setEditingId(u.id); setForm({ name: u.name, description: u.description || '' }); window.scrollTo(0, 0); }}
                    style={{ padding: '0.5rem 0.8rem', background: '#3498db', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button onClick={() => remove(u)}
                    style={{ padding: '0.5rem 0.8rem', background: '#e74c3c', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}