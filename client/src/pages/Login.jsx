import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginUser, registerUser } from '../services/api';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import { FACULTIES, LEVELS } from '../data/uds';

const EMPTY = {
  name: '', email: '', password: '', role: 'student',
  faculty: '', department: '', level: '', index_number: '', phone: '',
  body_type: '', body_value: '', note: ''
};

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [unions, setUnions] = useState([]);
  const [loading, setLoading] = useState(false);
  const { login, refreshUser } = useAuth();
  const { colors } = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    API.get('/auth/unions-list').then(res => setUnions(res.data)).catch(() => {});
  }, []);

  const departments = FACULTIES.find(f => f.name === form.faculty)?.departments || [];
  const field = { ...styles.input, background: colors.input, color: colors.text, borderColor: colors.border };
  const set = (key, value) => setForm({ ...form, [key]: value });

  const handleBodyType = (type) => {
    let value = '';
    if (type === 'src') value = 'SRC';
    if (type === 'faculty') value = form.faculty;
    if (type === 'department') value = form.department;
    setForm({ ...form, body_type: type, body_value: value });
  };

  const handleSubmit = async () => {
    if (loading) return;
    setLoading(true);
    try {
      const payload = { ...form };
      if (payload.role === 'organizer') {
        if (payload.body_type === 'faculty') payload.body_value = payload.faculty;
        if (payload.body_type === 'department') payload.body_value = payload.department;
      }
      payload.email = payload.email.trim().toLowerCase();
if (!isLogin) {
  const res = await registerUser(payload);
  toast.success(res.data.message, { autoClose: 10000 });
  setIsLogin(true);
  setLoading(false);
  return;
}
const res = await loginUser(payload);
login(res.data.token, res.data.user);
await refreshUser();
toast.success('Welcome back!');
navigate('/');
    } catch (err) { setLoading(false);
      toast.error(err.response?.data?.message || 'Something went wrong');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundImage: `linear-gradient(135deg, rgba(0,0,0,0.85) 0%, rgba(27,94,32,0.75) 100%), url(https://res.cloudinary.com/difjtbnve/image/upload/v1782196731/uds-campus_pywq83.jpg)`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '1rem'
    }}>
      <div style={{ ...styles.card, background: colors.card }}>
        <div style={styles.logoSection}>
          <img
            src="https://res.cloudinary.com/difjtbnve/image/upload/v1782196514/uds-logo_ewm8w2.jpg"
            alt="UDS Logo" style={styles.logo} />
          <h2 style={{ color: colors.text, margin: '0.5rem 0 0' }}>CampusEvents UDS</h2>
          <p style={{ color: '#4CAF50', margin: '0.2rem 0 1rem', fontSize: '0.85rem' }}>
            University for Development Studies
          </p>
          <p style={{ color: colors.subtext, margin: 0 }}>
            {isLogin ? 'Welcome back!' : 'Create your account'}
          </p>
        </div>

        {!isLogin && (
          <input placeholder="Full Name" style={field}
            value={form.name} onChange={e => set('name', e.target.value)} />
        )}
        <input placeholder="Email" type="email" style={field}
          value={form.email} onChange={e => set('email', e.target.value)} />
        <input placeholder="Password" type="password" style={field}
          value={form.password} onChange={e => set('password', e.target.value)} />

        {!isLogin && (
          <>
            <select style={field} value={form.faculty}
              onChange={e => setForm({ ...form, faculty: e.target.value, department: '' })}>
              <option value="">Select Faculty / School</option>
              {FACULTIES.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
            </select>
            <select style={field} value={form.department} disabled={!form.faculty}
              onChange={e => set('department', e.target.value)}>
              <option value="">Select Department</option>
              {departments.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <select style={field} value={form.level} onChange={e => set('level', e.target.value)}>
              <option value="">Select Level</option>
              {LEVELS.map(l => <option key={l} value={l}>Level {l}</option>)}
            </select>
            <input placeholder="Index Number" style={field}
              value={form.index_number} onChange={e => set('index_number', e.target.value)} />
            <input placeholder="Phone Number (optional)" style={field}
              value={form.phone} onChange={e => set('phone', e.target.value)} />
            <select style={field} value={form.role} onChange={e => set('role', e.target.value)}>
              <option value="student">Student</option>
              <option value="organizer">Organizer (needs admin approval)</option>
            </select>

            {form.role === 'organizer' && (
              <>
                <select style={field} value={form.body_type}
                  onChange={e => handleBodyType(e.target.value)}>
                  <option value="">Which body do you represent?</option>
                  <option value="src">SRC</option>
                  <option value="faculty">My Faculty Association</option>
                  <option value="department">My Department Association</option>
                  <option value="union">A Union / Group</option>
                </select>
                {form.body_type === 'union' && (
                  <select style={field} value={form.body_value}
                    onChange={e => set('body_value', e.target.value)}>
                    <option value="">Select Union</option>
                    {unions.map(u => <option key={u.id} value={u.name}>{u.name}</option>)}
                  </select>
                )}
                <textarea placeholder="Short note: your position and how the admin can confirm it"
                  style={{ ...field, height: '80px', resize: 'vertical' }}
                  value={form.note} onChange={e => set('note', e.target.value)} />
              </>
            )}
          </>
        )}

        <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }}
          onClick={handleSubmit} disabled={loading}>
          {loading ? (
            <><span className="spinner" />{isLogin ? 'Logging in…' : 'Creating account…'}</>
          ) : (
            isLogin ? 'Login' : 'Register'
          )}
        </button>
        {isLogin && (
          <p style={{ ...styles.toggle, color: colors.subtext, fontSize: '0.85rem' }}
            onClick={() => navigate('/forgot-password')}>
            Forgot password?
        </p>
        )}
      
       {isLogin && (
          <p style={{ ...styles.toggle, color: colors.subtext, fontSize: '0.85rem' }}
          onClick={async () => {
          if (!form.email) return toast.error('Type your email first');
          const res = await API.post('/auth/resend-verification', { email: form.email });
          toast.info(res.data.message);
       }}>
           Resend verification email
        </p>
      )}
        
        <p style={{ ...styles.toggle, color: '#4CAF50' }}
          onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Don't have an account? Register" : 'Already have an account? Login'}
        </p>
      </div>
    </div>
  );
}

const styles = {
  card: { padding: '2rem', borderRadius: '15px', boxShadow: '0 8px 32px rgba(0,0,0,0.3)', width: '100%', maxWidth: '420px' },
  logoSection: { textAlign: 'center', marginBottom: '1.5rem' },
  logo: { width: '80px', height: '80px', borderRadius: '50%', border: '3px solid #4CAF50', objectFit: 'cover' },
  input: { width: '100%', padding: '0.9rem', margin: '0.4rem 0', borderRadius: '8px', border: '1px solid', fontSize: '1rem', boxSizing: 'border-box' },
  btn: { width: '100%', padding: '0.9rem', background: '#2E7D32', color: '#fff', border: 'none', borderRadius: '8px', fontSize: '1rem', cursor: 'pointer', marginTop: '0.5rem', fontWeight: 'bold' },
  toggle: { textAlign: 'center', cursor: 'pointer', marginTop: '1rem', fontSize: '0.9rem' }
};