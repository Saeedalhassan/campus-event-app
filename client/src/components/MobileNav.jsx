import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Home, Calendar, Trophy, Info, LayoutDashboard, Users, PlusCircle, User, Shield, LogOut, LogIn, Menu, X, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import NotificationBell from './NotificationBell';

const GREEN = '#28a745';
const LOGO = 'https://res.cloudinary.com/difjtbnve/image/upload/v1782196514/uds-logo_ewm8w2.jpg';

export default function MobileNav() {
  const { user, logout } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);s

  useEffect(() => setOpen(false), [pathname]);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/login');
  };

  const item = (to, Icon, label) => (
    <Link to={to} onClick={() => setOpen(false)}
      style={{ ...styles.item, background: pathname === to ? GREEN : 'transparent' }}>
      <Icon size={18} /> {label}
    </Link>
  );

  return (
    <>
      <nav style={styles.bar}>
        <button style={styles.icon} onClick={() => setOpen(true)} aria-label="Open menu">
          <Menu size={22} />
        </button>
        <Link to="/" style={styles.brand}>
          <img src={LOGO} alt="UDS" style={styles.logo} />
          CampusEvents UDS
        </Link>
        {user && <NotificationBell />}
        <button style={styles.icon} onClick={toggleTheme} aria-label="Change theme">
          {darkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </nav>

      <div onClick={() => setOpen(false)}
        style={{ ...styles.overlay, opacity: open ? 1 : 0, pointerEvents: open ? 'auto' : 'none' }} />

      <aside style={{ ...styles.drawer, transform: open ? 'translateX(0)' : 'translateX(-100%)', visibility: open ? 'visible' : 'hidden' }}>
        <div style={styles.header}>
          <img src={LOGO} alt="UDS" style={styles.logo} />
          <span style={{ flex: 1 }}>CampusEvents UDS</span>
          <button style={styles.icon} onClick={() => setOpen(false)} aria-label="Close menu">
            <X size={20} />
          </button>
        </div>

        {user && <div style={styles.name}>{user.name}<br /><small style={{ color: '#9ccc9c' }}>{user.role}</small></div>}

        <p style={styles.group}>MAIN</p>
        {item('/', Home, 'Home')}
        {item('/calendar', Calendar, 'Calendar')}
        {item('/leaderboard', Trophy, 'Leaderboard')}
        {item('/about', Info, 'About')}

        {user ? (
          <>
            <p style={styles.group}>MY ACCOUNT</p>
            {item('/dashboard', LayoutDashboard, 'Dashboard')}
            {item('/unions', Users, 'Unions')}
            {user.role !== 'student' && item('/create-event', PlusCircle, 'Create Event')}
            {item(`/profile/${user.id}`, User, 'My Profile')}
            {user.role === 'admin' && item('/admin', Shield, 'Admin Panel')}
            <button style={styles.item} onClick={handleLogout}>
              <LogOut size={18} /> Logout
            </button>
          </>
        ) : (
          item('/login', LogIn, 'Login / Register')
        )}
      </aside>
    </>
  );
}

const styles = {
  bar: { position: 'sticky', top: 0, zIndex: 1000, display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 0.75rem', background: GREEN, color: '#fff' },
  brand: { flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#fff', textDecoration: 'none', fontWeight: 600, fontSize: '0.95rem' },
  logo: { width: 32, height: 32, borderRadius: '50%', objectFit: 'cover' },
  icon: { background: 'transparent', border: 'none', color: '#fff', padding: '0.35rem', cursor: 'pointer', display: 'flex' },
  overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1001, transition: 'opacity 0.3s ease' },
  drawer: { position: 'fixed', top: 0, bottom: 0, left: 0, width: 260, maxWidth: '80%', overflowY: 'auto', background: '#343a40', color: '#fff', zIndex: 1002, transition: 'transform 0.3s ease, visibility 0.3s' },
  header: { display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.6rem 0.75rem', background: GREEN, fontWeight: 600, fontSize: '0.95rem' },
  name: { padding: '0.8rem 1rem', borderBottom: '1px solid #4b545c', fontSize: '0.9rem' },
  group: { padding: '0.8rem 1rem 0.3rem', color: '#8a939b', fontSize: '0.7rem', letterSpacing: 1 },
  item: { display: 'flex', alignItems: 'center', gap: '0.75rem', width: '100%', padding: '0.65rem 1rem', color: '#fff', textDecoration: 'none', border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.9rem', textAlign: 'left' }
};