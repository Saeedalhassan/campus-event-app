import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

export default function ExportAttendees({ eventId, eventTitle, organizerId }) {
  const { user } = useAuth();

  const handleExport = async () => {
    try {
      const res = await API.get(`/attendees/${eventId}`);
      const attendees = res.data;

      if (attendees.length === 0) {
        return toast.error('No attendees to export');
      }

     const data = attendees.map((a, i) => ({
  'No.': i + 1,
  'Full Name': a.name,
  'Index Number': a.index_number || '',
  'Faculty': a.faculty || '',
  'Department': a.department || '',
  'Level': a.level || '',
  'Status': a.status
}));

      const worksheet = XLSX.utils.json_to_sheet(data);
      const workbook = XLSX.utils.book_new();

      worksheet['!cols'] = [5, 30, 18, 45, 45, 8, 10].map(wch => ({ wch }));

      XLSX.utils.book_append_sheet(workbook, worksheet, 'Attendees');

      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

      saveAs(blob, `${eventTitle}_attendees.xlsx`);
      toast.success(`Downloaded ${attendees.length} attendees!`);
    } catch (err) {
      toast.error('Failed to export attendees');
    }
  };

  if (!user || (user.id !== organizerId && user.role !== 'admin')) return null;

  return (
    <button style={styles.btn} onClick={handleExport}>
      📋 Export Attendees (Excel)
    </button>
  );
}

const styles = {
  btn: {
    padding: '0.6rem 1.2rem',
    background: '#2ecc71',
    color: '#fff',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    fontSize: '0.9rem'
  }
};