import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createEvent, uploadImage, getAllowedAudiences } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import { LEVELS, FACULTIES } from '../data/uds';

const CATEGORIES = ['Tech', 'Sports', 'Arts', 'Music', 'Academic', 'Social'];

export default function CreateEvent() {
  const navigate = useNavigate();
  const { colors } = useTheme();
  const { user } = useAuth();
  const [form, setForm] = useState({
    title: '', description: '', location: '', start_time: '',
    end_time: '', category: 'Tech', image_url: ''
  });
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [scope, setScope] = useState({ all: false, options: [] });
  const [audience, setAudience] = useState({ type: 'campus', value: '', facultyPick: '' });

  useEffect(() => {
    if (user === undefined) return;
    if (user === null) return navigate('/login');
    if (user.role === 'student') return navigate('/');
    // eslint-disable-next-line
  }, [user]);

  useEffect(() => {
    getAllowedAudiences().then(res => {
      setScope(res.data);
      if (!res.data.all && res.data.options.length > 0) {
        setAudience({
          type: res.data.options[0].type,
          value: res.data.options[0].value,
          facultyPick: ''
        });
      }
    }).catch(() => {});
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImageFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async () => {
    if (user?.role === 'student') {
      return toast.error('Only approved organizers can create events.');
    }
    if (!form.title || !form.location || !form.start_time) {
      return toast.error('Please fill in all required fields');
    }
    if (['faculty', 'department', 'level'].includes(audience.type) && !audience.value) {
      return toast.error('Please select who this event is for');
    }
    try {
      setUploading(true);
      let image_url = form.image_url;
      if (imageFile) {
        const formData = new FormData();
        formData.append('image', imageFile);
        const res = await uploadImage(formData);
        image_url = res.data.url;
     }
     const res = await createEvent({
       ...form,
       image_url,
       audience_type: audience.type,
       audience_value: audience.value
    });
    toast.success(
      user?.role === 'admin'
        ? 'Event created!'
        : 'Event submitted! It is waiting for admin approval.'
    );
     navigate(user?.role === 'admin' ? `/events/${res.data.id}` : '/dashboard');
    } catch (err) {
      setUploading(false);
      toast.error(err.response?.data?.message || 'Failed to create event');
    }
  };

  const field = {
    ...styles.input,
    background: colors.input,
    color: colors.text,
    borderColor: colors.border
  };

  return (
    <div style={styles.page}>
      <div style={styles.overlay}>
        <div style={{ ...styles.card, background: colors.card }}>
          <div style={styles.cardHeader}>
            <img
              src="https://res.cloudinary.com/difjtbnve/image/upload/v1782196514/uds-logo_ewm8w2.jpg"
              alt="UDS" style={styles.headerLogo} />
            <div>
              <h2 style={{ color: colors.text, margin: 0 }}>📅 Create New Event</h2>
              <p style={{ color: '#4CAF50', margin: '0.2rem 0 0', fontSize: '0.85rem' }}>
                CampusEvents UDS
              </p>
            </div>
          </div>

          <label style={{ ...styles.label, color: colors.text }}>Event Title *</label>
          <input style={field} value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="Enter event title" />

          <label style={{ ...styles.label, color: colors.text }}>Location *</label>
          <input style={field} value={form.location}
            onChange={e => setForm({ ...form, location: e.target.value })}
            placeholder="Enter location" />

          <label style={{ ...styles.label, color: colors.text }}>Start Time *</label>
          <input type="datetime-local" style={field} value={form.start_time}
            onChange={e => setForm({ ...form, start_time: e.target.value })} />

          <label style={{ ...styles.label, color: colors.text }}>End Time</label>
          <input type="datetime-local" style={field} value={form.end_time}
            onChange={e => setForm({ ...form, end_time: e.target.value })} />

          <label style={{ ...styles.label, color: colors.text }}>Category</label>
          <select style={field} value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value })}>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <label style={{ ...styles.label, color: colors.text }}>Event Image</label>
          <input type="file" accept="image/*" style={field} onChange={handleImageChange} />
          {preview && <img src={preview} alt="preview" style={styles.preview} />}

          <label style={{ ...styles.label, color: colors.text }}>Who is this event for?</label>
          {scope.all ? (
            <>
              <select style={field} value={audience.type}
                onChange={e => setAudience({ type: e.target.value, value: '', facultyPick: '' })}>
                <option value="campus">Whole Campus</option>
                <option value="faculty">A Faculty / School</option>
                <option value="department">A Department</option>
                <option value="level">A Level</option>
              </select>

              {audience.type === 'level' && (
                <select style={{ ...field, marginTop: '0.5rem' }}
                  value={audience.value}
                  onChange={e => setAudience({ ...audience, value: e.target.value })}>
                  <option value="">Select level</option>
                  {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
                </select>
              )}

              {audience.type === 'faculty' && (
                <select style={{ ...field, marginTop: '0.5rem' }}
                  value={audience.value}
                  onChange={e => setAudience({ ...audience, value: e.target.value })}>
                  <option value="">Select faculty / school</option>
                  {FACULTIES.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
                </select>
              )}

              {audience.type === 'department' && (
                <>
                  <select style={{ ...field, marginTop: '0.5rem' }}
                    value={audience.facultyPick || ''}
                    onChange={e => setAudience({ ...audience, facultyPick: e.target.value, value: '' })}>
                    <option value="">Select faculty / school first</option>
                    {FACULTIES.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
                  </select>
                  <select style={{ ...field, marginTop: '0.5rem' }}
                    value={audience.value} disabled={!audience.facultyPick}
                    onChange={e => setAudience({ ...audience, value: e.target.value })}>
                    <option value="">Select department</option>
                    {(FACULTIES.find(f => f.name === audience.facultyPick)?.departments || []).map(d => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </>
              )}
            </>
                    ) : (scope.options || []).length === 0 ? (
            <p style={{ color: '#e74c3c', fontSize: '0.9rem' }}>
              Your organizer account has no approved body yet. Please contact the admin.
            </p>
          ) : (
            <select style={field}
              value={`${audience.type}|${audience.value}`}
              onChange={e => {
                const [type, ...rest] = e.target.value.split('|');
                setAudience({ type, value: rest.join('|'), facultyPick: '' });
              }}>
              {(scope.options || []).map(o => (
                <option key={o.type + o.value} value={`${o.type}|${o.value}`}>
                  {o.type === 'union' ? `${o.value} members` : o.value}
                </option>
              ))}
            </select>
          )}
          <p style={{ color: colors.subtext, fontSize: '0.8rem', marginTop: '0.3rem' }}>
            Everyone can still see and RSVP to the event. Only this audience gets the alert.
          </p>

          <label style={{ ...styles.label, color: colors.text }}>Description</label>
          <textarea
            style={{ ...field, height: '120px', resize: 'vertical' }}
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="Describe your event..." />

          <button style={{ ...styles.btn, opacity: uploading ? 0.7 : 1 }}
            onClick={handleSubmit} disabled={uploading}>
            {uploading ? <><span className="spinner" />Publishing…</> : '🚀 Publish Event'}
          </button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    backgroundImage: `url(https://res.cloudinary.com/difjtbnve/image/upload/v1782196731/uds-campus_pywq83.jpg)`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    backgroundAttachment: 'fixed'
  },
  overlay: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(27,94,32,0.75) 100%)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'flex-start',
    padding: '2rem 1rem'
  },
  card: { maxWidth: '600px', width: '100%', padding: '1.5rem', borderRadius: '15px', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem', paddingBottom: '1rem', borderBottom: '1px solid rgba(76,175,80,0.3)' },
  headerLogo: { width: '50px', height: '50px', borderRadius: '50%', border: '2px solid #4CAF50', objectFit: 'cover' },
  label: { display: 'block', marginBottom: '0.3rem', fontWeight: 'bold', marginTop: '1rem', fontSize: '0.9rem' },
  input: { width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid', fontSize: '1rem', boxSizing: 'border-box' },
  preview: { width: '100%', borderRadius: '8px', marginTop: '0.5rem', maxHeight: '200px', objectFit: 'cover' },
  btn: { width: '100%', padding: '1rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1rem', cursor: 'pointer', marginTop: '1.5rem', fontWeight: 'bold' }
};