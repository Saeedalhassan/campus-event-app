import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function VerificationBanner() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [navHeight, setNavHeight] = useState(0);

  // Measure the nav bar so the message sits right below it
  useEffect(() => {
    const measure = () => {
      const nav = document.querySelector('nav');
      if (nav) setNavHeight(nav.offsetHeight);
    };
    const later = () => setTimeout(measure, 100);
    measure();
    const timer = later();
    window.addEventListener('resize', later);
    window.addEventListener('scroll', measure);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', later);
      window.removeEventListener('scroll', measure);
    };
  }, [user]);

  if (!user || user.role === 'admin') return null;

  let message = null;
  let color = '#f39c12';
  let action = null;

  if (!user.profile_complete) {
    message = 'Please complete your profile (faculty, department, level and index number).';
    action = { label: 'Complete Profile', to: '/complete-profile' };
  } else if (user.verification_status === 'rejected') {
    message = `Your verification was rejected${user.verification_reason ? ': ' + user.verification_reason : '.'}`;
    color = '#e74c3c';
    action = { label: 'Fix and Resubmit', to: '/complete-profile' };
  }
  else if (user.verification_status === 'pending') {
    message = 'Verification pending. You can browse events. RSVP, comments and ratings unlock once the admin verifies you.';
  } else if (user.organizer_status === 'pending') {
    message = 'Your organizer request is awaiting admin approval. Create Event unlocks once approved.';
  } else if (user.organizer_status === 'rejected') {
    message = 'Your organizer request was rejected.';
    color = '#e74c3c';
  }

  if (!message) return null;

  return (
    <div style={{ position: 'sticky', top: navHeight, zIndex: 999, background: color, color: '#fff', padding: '0.7rem 1rem', textAlign: 'center', fontSize: '0.9rem' }}>
      {message}
      {action && (
        <button onClick={() => navigate(action.to)}
          style={{ marginLeft: '0.8rem', background: '#fff', color: color, border: 'none', borderRadius: '15px', padding: '0.3rem 0.9rem', cursor: 'pointer', fontWeight: 'bold' }}>
          {action.label}
        </button>
      )}
    </div>
  );
}