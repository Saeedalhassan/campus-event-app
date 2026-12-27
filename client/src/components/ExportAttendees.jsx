import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import { FileSpreadsheet } from 'lucide-react';
import API from '../services/api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

export default function ExportAttendees({ eventId, eventTitle, organizerId }) {
  const { user } = useAuth();

  const handleExport = async () => {
    try {
      const attendees = (await API.get(`/attendees/${eventId}`)).data;
      if (attendees.length === 0) return toast.error('No attendees to export');
      const event = (await API.get(`/events/${eventId}`)).data;

      const book = new ExcelJS.Workbook();
      const sheet = book.addWorksheet('Attendees', {
        pageSetup: {
          paperSize: 9, orientation: 'landscape',
          fitToPage: true, fitToWidth: 1, fitToHeight: 0,
          horizontalCentered: true,
          margins: { left: 0.3, right: 0.3, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 }
        },
        headerFooter: { oddFooter: 'Page &P of &N' }
      });

      sheet.columns = [5, 26, 17, 30, 30, 7, 8, 16].map(width => ({ width }));

      const title = (text, size) => {
        const row = sheet.addRow([text]);
        sheet.mergeCells(row.number, 1, row.number, 8);
        row.getCell(1).font = { bold: true, size };
        row.getCell(1).alignment = { horizontal: 'center', wrapText: true };
      };

      title('UNIVERSITY FOR DEVELOPMENT STUDIES', 16);
      title(eventTitle.toUpperCase(), 13);
      title(`Date: ${new Date(event.start_time).toLocaleString('en-GB')}    Venue: ${event.location}`, 11);
      title(`Organizer: ${event.organizer_name}    Total attendees: ${attendees.length}`, 11);
      title('ATTENDEE LIST', 12);

      const addTableRow = (values, bold) => {
        const row = sheet.addRow(values);
        row.eachCell({ includeEmpty: true }, cell => {
          cell.font = { bold, size: 10 };
          cell.alignment = { vertical: 'middle', wrapText: true };
          cell.border = {
            top: { style: 'thin' }, bottom: { style: 'thin' },
            left: { style: 'thin' }, right: { style: 'thin' }
          };
        });
        return row;
      };

      const header = addTableRow(
        ['No.', 'Full Name', 'Index Number', 'Faculty', 'Department', 'Level', 'Status', 'Signature'], true);
      sheet.pageSetup.printTitlesRow = `${header.number}:${header.number}`;

      attendees.forEach((a, i) => addTableRow([
        i + 1, a.name, a.index_number || '', a.faculty || '',
        a.department || '', a.level || '', a.status, ''
      ], false));

      const buffer = await book.xlsx.writeBuffer();
      const fileName = eventTitle.replace(/[\\/:*?"<>|]/g, '');
      saveAs(new Blob([buffer]), `${fileName}_attendees.xlsx`);
      toast.success(`Downloaded ${attendees.length} attendees!`);
    } catch (err) {
      toast.error('Failed to export attendees');
    }
  };

  if (!user || (user.id !== organizerId && user.role !== 'admin')) return null;

  return (
    <button onClick={handleExport}
      style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.45rem 0.8rem', background: '#28a745', color: '#fff', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600, fontSize: '0.8rem' }}>
      <FileSpreadsheet size={15} /> Export Attendees
    </button>
  );
}