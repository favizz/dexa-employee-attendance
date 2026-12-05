import { useState } from 'react';
import type { Attendance } from '../types';
import { AuthImage } from './AuthImage';
import { Modal } from './ui';

// Clock-in and clock-out thumbnails for a table row; click one to see it full size.
export function PhotoCell({ a }: { a: Attendance }) {
  const [open, setOpen] = useState<'in' | 'out' | null>(null);
  return (
    <div className="photo-cell" onClick={(e) => e.stopPropagation()}>
      {a.hasClockInPhoto && <AuthImage src={`/attendance/${a.id}/photo/in`} alt="clock-in photo" className="thumb" onClick={() => setOpen('in')} />}
      {a.hasClockOutPhoto && <AuthImage src={`/attendance/${a.id}/photo/out`} alt="clock-out photo" className="thumb" onClick={() => setOpen('out')} />}
      {open && (
        <Modal title={`${a.employee?.fullName ? a.employee.fullName + ' · ' : ''}${open === 'in' ? 'Clock-in' : 'Clock-out'} photo`} onClose={() => setOpen(null)}>
          <AuthImage src={`/attendance/${a.id}/photo/${open}`} alt="attendance photo" className="photo-large" />
          {(open === 'in' ? a.clockInNote : a.clockOutNote) && <p className="photo-note">“{open === 'in' ? a.clockInNote : a.clockOutNote}”</p>}
        </Modal>
      )}
    </div>
  );
}
