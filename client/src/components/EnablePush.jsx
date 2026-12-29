import { useState, useEffect } from 'react';
import { BellRing } from 'lucide-react';
import { toast } from 'react-toastify';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';

const toBytes = key => Uint8Array.from(
  atob((key + '='.repeat((4 - key.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')),
  c => c.charCodeAt(0));

export default function EnablePush() {
  const { user } = useAuth();
  const [key, setKey] = useState(null);
  const [show, setShow] = useState(false);

  const subscribe = async publicKey => {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() ||
      await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: toBytes(publicKey) });
    await API.post('/push/subscribe', sub.toJSON());
  };

  useEffect(() => {
    if (!user || !('PushManager' in window) || !('Notification' in window)) return;
    API.get('/push/key').then(res => {
      if (!res.data.key) return;
      setKey(res.data.key);
      if (Notification.permission === 'granted') subscribe(res.data.key).catch(() => {});
      else setShow(Notification.permission === 'default');
    }).catch(() => {});
  }, [user]);

  if (!user || !show) return null;

  const enable = async () => {
    try {
      if (await Notification.requestPermission() === 'granted') {
        await subscribe(key);
        toast.success('Phone alerts turned on');
      }
      setShow(false);
    } catch { toast.error('Could not turn on alerts'); }
  };

  return (
    <div style={{ textAlign: 'center', padding: '0.5rem' }}>
      <button onClick={enable} style={{ background: '#28a745', color: '#fff', border: 'none', borderRadius: 8, padding: '0.45rem 0.9rem', cursor: 'pointer' }}>
        <BellRing size={15} /> Turn on phone alerts
      </button>
    </div>
  );
}