import { useState, useEffect } from 'react';
import { useTheme } from '../context/ThemeContext';

let openBox = () => {};
export const askConfirm = (options) => openBox(options);

export default function ConfirmBox() {
  const { colors } = useTheme();
  const [box, setBox] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    openBox = (options) => { setText(''); setBusy(false); setBox(options); };
  }, []);

  if (!box) return null;
  const color = box.danger ? '#e74c3c' : '#2E7D32';
  const blocked = busy || (box.needsReason && !text.trim());

  const confirm = async () => {
    setBusy(true);
    try { await box.onConfirm(text.trim()); }
    finally { setBox(null); }
  };

  const btn = { padding: '0.6rem 1.2rem', border: 'none', borderRadius: '8px', color: '#fff', fontWeight: 'bold', cursor: 'pointer' };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
      <div style={{ background: colors.card, color: colors.text, borderTop: `5px solid ${color}`, borderRadius: '14px', padding: '1.5rem', width: '100%', maxWidth: '400px' }}>
        <h3 style={{ marginBottom: '0.6rem' }}>{box.title}</h3>
        <p style={{ color: colors.subtext, marginBottom: '1rem' }}>{box.message}</p>
        {box.needsReason && (
          <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Write the reason..."
            style={{ width: '100%', height: '80px', padding: '0.7rem', marginBottom: '1rem', borderRadius: '8px', background: colors.input, color: colors.text, border: `1px solid ${colors.border}` }} />
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
          <button onClick={() => setBox(null)} disabled={busy} style={{ ...btn, background: '#888' }}>Cancel</button>
          <button onClick={confirm} disabled={blocked} style={{ ...btn, background: color, opacity: blocked ? 0.6 : 1 }}>
            {busy ? <><span className="spinner" />{box.busyText}</> : box.confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}