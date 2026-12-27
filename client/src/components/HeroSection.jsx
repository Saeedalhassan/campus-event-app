import { useNavigate } from 'react-router-dom';
import { Calendar, PlusCircle, Shield, Info, Rocket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const LOGO = 'https://res.cloudinary.com/difjtbnve/image/upload/v1782196514/uds-logo_ewm8w2.jpg';
const PHOTO = 'https://res.cloudinary.com/difjtbnve/image/upload/v1782196731/uds-campus_pywq83.jpg';

export default function HeroSection() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const canCreate = user && (user.role === 'organizer' || user.role === 'admin');

  const browse = () =>
    document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth' });

  const button = (label, Icon, onClick, main) => (
    <button onClick={onClick} style={{ ...styles.btn, background: main ? '#28a745' : 'transparent', borderColor: main ? '#28a745' : '#fff' }}>
      <Icon size={16} /> {label}
    </button>
  );

  return (
    <div style={styles.hero}>
      <img src={LOGO} alt="UDS" style={styles.logo} />
      <h1 style={styles.title}>Discover & Join <span style={{ color: '#5fd37a' }}>Campus Events</span></h1>
      <p style={styles.text}>Stay connected with everything happening at University for Development Studies.</p>
      <div style={styles.buttons}>
        {!user && button('Get Started', Rocket, () => navigate('/login'), true)}
        {button('Browse Events', Calendar, browse, !!user)}
        {canCreate && button('Create Event', PlusCircle, () => navigate('/create-event'))}
        {user?.role === 'admin' && button('Admin Panel', Shield, () => navigate('/admin'))}
        {button('About', Info, () => navigate('/about'))}
      </div>
    </div>
  );
}

const styles = {
  hero: { backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(20,80,35,0.65)), url(${PHOTO})`, backgroundSize: 'cover', backgroundPosition: 'center', minHeight: '70vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: '2rem 1rem', color: '#fff' },
  logo: { width: 72, height: 72, borderRadius: '50%', objectFit: 'cover', marginBottom: '1rem' },
  title: { fontSize: 'clamp(1.6rem, 5vw, 2.8rem)', fontWeight: 700, marginBottom: '0.6rem' },
  text: { fontSize: '0.95rem', maxWidth: 460, marginBottom: '1.4rem', opacity: 0.9 },
  buttons: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0.6rem', maxWidth: 360 },
  btn: { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', flex: '1 1 150px', padding: '0.6rem 1rem', color: '#fff', border: '1px solid', borderRadius: 8, fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }
};