import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getEvent, rsvpEvent, getEventRsvps, getComments, addComment, deleteComment, toggleLike, toggleSave, getLikeStatus } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { toast } from 'react-toastify';
import ImageGallery from '../components/ImageGallery';
import Announcements from '../components/Announcements';
import ExportAttendees from '../components/ExportAttendees';
import EventRating from '../components/EventRating';
import { askConfirm } from '../components/ConfirmBox';
import { Check, HelpCircle, X, Send, MapPin, Calendar, User, Heart, Bookmark, Share2 } from 'lucide-react';

export default function EventDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { colors } = useTheme();
  const [event, setEvent] = useState(null);
  const [rsvps, setRsvps] = useState([]);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [setLikeCount] = useState(0);

  useEffect(() => {
    getEvent(id).then(res => setEvent(res.data));
    getEventRsvps(id).then(res => setRsvps(res.data));
    getComments(id).then(res => setComments(res.data));
    if (user) {
      getLikeStatus(id).then(res => {
        setLiked(res.data.liked);
        setSaved(res.data.saved);
        setLikeCount(res.data.likeCount);
      });
    }
  }, [id, user, setLikeCount]);

  const handleRsvp = async (status) => {
    if (!user) return toast.error('Please login first');
    await rsvpEvent(id, status);
    toast.success(`You are ${status}!`);
    getEventRsvps(id).then(res => setRsvps(res.data));
  };

  const handleLike = async () => {
    if (!user) return toast.error('Please login first');
    const res = await toggleLike(id);
    setLiked(res.data.liked);
    setLikeCount(prev => res.data.liked ? prev + 1 : prev - 1);
    toast.success(res.data.liked ? '❤️ Liked!' : 'Like removed');
  };

  const handleSave = async () => {
    if (!user) return toast.error('Please login first');
    const res = await toggleSave(id);
    setSaved(res.data.saved);
    toast.success(res.data.saved ? '🔖 Event saved!' : 'Event unsaved');
  };

 const handleAddComment = async (content, parentId = null) => {
    if (!user) return toast.error('Please login first');
    if (!content.trim()) return toast.error('Comment cannot be empty');
    try {
      const res = await addComment(id, content, parentId);
      setComments(prev => [...prev, res.data]);
      if (!parentId) setNewComment('');
      toast.success('Comment added!');
    } catch (err) {
      toast.error('Failed to add comment');
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteComment(commentId);
      setComments(comments.filter(c => c.id !== commentId));
      toast.success('Comment deleted');
    } catch (err) {
      toast.error('Failed to delete comment');
    }
  };

  if (!event) return <p style={{ padding: '2rem' }}>Loading...</p>;

  return (
    <div style={{ ...styles.page, background: colors.background }}>
      <div style={{ ...styles.container, background: colors.card }}>
        {event.image_url && <img src={event.image_url} alt={event.title} style={styles.img} />}
        <div style={styles.content}>
          <div style={styles.topRow}>
            <span style={styles.category}>{event.category}</span>
            <div style={styles.actions}>
              <button style={{ ...styles.actionBtn, color: liked ? '#e94560' : colors.subtext }}
                onClick={handleLike}>
                <Heart size={14} fill={liked ? '#e74c3c' : 'none'} />
              </button>
              <button style={{ ...styles.actionBtn, color: saved ? '#f39c12' : colors.subtext }}
                onClick={handleSave}>
               <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} /> {saved ? 'Saved' : 'Save'}
              </button>
              <button style={{ ...styles.actionBtn, color: colors.subtext }}
                onClick={() => {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({
      title: event.title,
      text: `Check out this event: ${event.title}`,
      url: url
    }).catch(() => {});
  } else if (navigator.clipboard) {
    navigator.clipboard.writeText(url);
    toast.success('Link copied!');
  } else {
    const input = document.createElement('input');
    input.value = url;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    document.body.removeChild(input);
    toast.success('Link copied!');
  }
}}>
                
                <Share2 size={14} /> Share
              </button>
            </div>
          </div>

          <h1 style={{ color: colors.text, margin: '1rem 0' }}>{event.title}</h1>
          <p style={{ color: colors.subtext }}><MapPin size={14} /> {event.location}</p>
          <p style={{ color: colors.subtext }}><Calendar size={14} /> {new Date(event.start_time).toLocaleString()}</p>
          <p style={{ color: colors.subtext }}><User size={14} /> Organized by <strong style={{ color: colors.text }}>{event.organizer_name}</strong></p>
          <p style={{ ...styles.description, color: colors.subtext }}>{event.description}</p>

          <div style={styles.rsvpButtons}>
            <button style={{ ...styles.rsvpBtn, background: '#2ecc71' }} onClick={() => handleRsvp('going')}><Check size={14} /> Going</button>
            <button style={{ ...styles.rsvpBtn, background: '#f39c12' }} onClick={() => handleRsvp('maybe')}><HelpCircle size={14} /> Maybe</button>
            <button style={{ ...styles.rsvpBtn, background: '#e74c3c' }} onClick={() => handleRsvp('not_going')}><X size={14} /> Not Going</button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h3 style={{ color: colors.text }}>{rsvps.length} Attendees</h3>
            <ExportAttendees eventId={id} eventTitle={event.title} organizerId={event.organizer_id} />
          </div>
          {rsvps.map(r => <p key={r.id} style={{ color: colors.subtext }}><User size={14} /> {r.name} — {r.status}</p>)}

          {/* GALLERY */}
          <ImageGallery eventId={id} organizerId={event.organizer_id} />

          {/* ANNOUNCEMENTS */}
          <Announcements eventId={id} organizerId={event.organizer_id} />

         {/* RATINGS */}
          <EventRating eventId={id} />

          {/* COMMENTS */}
          <div style={{ ...styles.commentsSection, borderColor: colors.border }}>
            <h3 style={{ color: colors.text }}>💬 Comments ({comments.filter(c => !c.parent_id).length})</h3>

            {comments.filter(c => !c.parent_id).map(c => (
              <CommentItem
                key={c.id}
                comment={c}
                replies={comments.filter(r => r.parent_id === c.id)}
                user={user}
                colors={colors}
                onDelete={handleDeleteComment}
                onReply={(parentId, content) => handleAddComment(content, parentId)}
              />
            ))}

            {user ? (
              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.8rem' }}>
  <input value={newComment} onChange={e => setNewComment(e.target.value)}
    onKeyDown={e => e.key === 'Enter' && handleAddComment(newComment)}
    placeholder="Write a comment..."
    style={{ flex: 1, minWidth: 0, padding: '0.55rem 0.9rem', borderRadius: 20, border: `1px solid ${colors.border}`, background: colors.input, color: colors.text }} />
  <button onClick={() => handleAddComment(newComment)} aria-label="Send comment"
    style={{ background: 'none', border: 'none', color: '#28a745', cursor: 'pointer' }}>
    <Send size={22} />
  </button>
</div>
            ) : (
              <p style={{ color: colors.subtext }}>Login to leave a comment</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentItem({ comment, replies, user, colors, onDelete, onReply }) {
  const [showReply, setShowReply] = useState(false);
  const [text, setText] = useState('');

  const send = () => {
    if (!text.trim()) return;
    onReply(comment.id, text);
    setText('');
    setShowReply(false);
  };

  const link = { background: 'none', border: 'none', color: colors.subtext, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, padding: 0 };

  const row = (c, isReply) => (
    <div key={c.id} style={{ display: 'flex', gap: '0.5rem', marginTop: '0.6rem' }}>
      <img alt="" src={c.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=28a745&color=fff`}
        style={{ width: isReply ? 24 : 32, height: isReply ? 24 : 32, borderRadius: '50%', objectFit: 'cover' }} />
      <div style={{ minWidth: 0 }}>
        <div style={{ background: colors.background, borderRadius: 14, padding: '0.45rem 0.75rem' }}>
          <div style={{ color: colors.text, fontWeight: 600, fontSize: '0.8rem' }}>{c.name}</div>
          <div style={{ color: colors.text, fontSize: '0.85rem', overflowWrap: 'anywhere' }}>{c.content}</div>
        </div>
        <div style={{ display: 'flex', gap: '0.9rem', padding: '0.2rem 0.75rem' }}>
          <span style={{ color: colors.subtext, fontSize: '0.72rem' }}>{new Date(c.created_at).toLocaleDateString()}</span>
          {user && <button style={link} onClick={() => setShowReply(true)}>Reply</button>}
          {user && user.id === c.user_id && (
            <button style={link} onClick={() => askConfirm({ title: 'Delete comment', message: 'Delete this comment?', confirmText: 'Delete', busyText: 'Deleting…', danger: true, onConfirm: () => onDelete(c.id) })}>Delete</button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {row(comment, false)}
      <div style={{ marginLeft: 40 }}>
        {replies.map(r => row(r, true))}
        {showReply && (
          <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.4rem' }}>
            <input autoFocus value={text} onChange={e => setText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && send()} placeholder={`Reply to ${comment.name}...`}
              style={{ flex: 1, minWidth: 0, padding: '0.45rem 0.8rem', borderRadius: 20, border: `1px solid ${colors.border}`, background: colors.input, color: colors.text }} />
            <button onClick={send} aria-label="Send reply" style={{ background: 'none', border: 'none', color: '#28a745', cursor: 'pointer' }}><Send size={20} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight: '100vh', padding: '1.5rem 1rem' },
  container: { maxWidth: '800px', margin: '0 auto', borderRadius: '15px', overflow: 'hidden', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' },
  img: { width: '100%', height: '300px', objectFit: 'cover' },
  content: { padding: '1.5rem' },
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' },
  category: { background: '#e94560', color: '#fff', padding: '4px 10px', borderRadius: '20px', fontSize: '0.8rem' },
  actions: { display: 'flex', gap: '0.5rem', flexWrap: 'wrap' },
  actionBtn: { background: 'none', border: '1px solid #ddd', padding: '0.4rem 0.8rem', borderRadius: '20px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem' },
  description: { margin: '1rem 0', lineHeight: '1.6' },
  rsvpButtons: { display: 'flex', gap: '0.8rem', margin: '1rem 0', flexWrap: 'wrap' },
  rsvpBtn: { padding: '0.6rem 1.2rem', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' },
  commentsSection: { marginTop: '2rem', borderTop: '2px solid', paddingTop: '1rem' },
  comment: { padding: '1rem', borderRadius: '8px', marginBottom: '0.8rem' },
  commentHeader: { display: 'flex', justifyContent: 'space-between', marginBottom: '0.3rem' },
  deleteComment: { background: 'none', border: 'none', color: '#e94560', cursor: 'pointer', fontSize: '0.8rem' },
  replyBtn: { background: 'none', border: 'none', color: '#3498db', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' },
  addComment: { marginTop: '1rem' },
  commentInput: { width: '100%', padding: '0.8rem', borderRadius: '8px', border: '1px solid', fontSize: '1rem', boxSizing: 'border-box', height: '80px', resize: 'vertical' },
  submitComment: { marginTop: '0.5rem', padding: '0.6rem 1.5rem', background: '#1a1a2e', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }
};

// Compact event page
Object.assign(styles.rsvpButtons, { flexWrap: 'nowrap', gap: '0.4rem' });
Object.assign(styles.rsvpBtn, { flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', padding: '0.5rem 0.3rem', fontSize: '0.8rem', whiteSpace: 'nowrap' });
if (styles.title) Object.assign(styles.title, { fontSize: '1.35rem' });