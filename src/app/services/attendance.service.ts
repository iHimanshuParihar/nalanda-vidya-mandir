import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName: string;
  rollNumber: string;
  class: string;
  status: 'present' | 'absent' | 'late';
  date: Date;
  remarks?: string;
  checked?: boolean;
}

export interface AttendanceStats {
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  attendanceRate: number;
}

@Injectable({
  providedIn: 'root',
})
export class AttendanceService {
  private attendanceRecords: AttendanceRecord[] = [];

  getAttendanceByClassAndDate(className: string, date: Date): Observable<AttendanceRecord[]> {
    const mockStudents = [
      { id: '1', name: 'John Doe', rollNumber: '001' },
      { id: '2', name: 'Alice Johnson', rollNumber: '002' },
      { id: '3', name: 'Bob Smith', rollNumber: '003' },
    ];

    const records = mockStudents.map((student) => ({
      id: `${student.id}-${date.toISOString().split('T')[0]}`,
      studentId: student.id,
      studentName: student.name,
      rollNumber: student.rollNumber,
      class: className,
      status: 'present' as const,
      date: date,
      remarks: '',
      checked: false,
    }));

    return of(records).pipe(delay(500));
  }

  saveAttendance(records: AttendanceRecord[]): Observable<boolean> {
    records.forEach((record) => {
      const existingIndex = this.attendanceRecords.findIndex(
        (r) => r.studentId === record.studentId && r.date.toDateString() === record.date.toDateString(),
      );

      if (existingIndex > -1) {
        this.attendanceRecords[existingIndex] = record;
      } else {
        this.attendanceRecords.push(record);
      }
    });

    return of(true).pipe(delay(800));
  }

  getAttendanceStats(className: string, date: Date): Observable<AttendanceStats> {
    const classRecords = this.attendanceRecords.filter(
      (r) => r.class === className && r.date.toDateString() === date.toDateString(),
    );

    const stats: AttendanceStats = {
      totalStudents: classRecords.length || 30,
      presentCount: classRecords.filter((r) => r.status === 'present').length || 28,
      absentCount: classRecords.filter((r) => r.status === 'absent').length || 1,
      lateCount: classRecords.filter((r) => r.status === 'late').length || 1,
      attendanceRate: 0,
    };

    stats.attendanceRate = stats.totalStudents > 0 ? Math.round((stats.presentCount / stats.totalStudents) * 100) : 0;

    return of(stats).pipe(delay(300));
  }

  getAttendanceHistory(studentId: string): Observable<AttendanceRecord[]> {
    const history = Array.from({ length: 10 }, (_, i) => ({
      id: `${studentId}-history-${i}`,
      studentId: studentId,
      studentName: 'Student Name',
      rollNumber: '001',
      class: 'Class 10A',
      status: ['present', 'absent', 'late'][Math.floor(Math.random() * 3)] as 'present' | 'absent' | 'late',
      date: new Date(Date.now() - i * 24 * 60 * 60 * 1000),
      remarks: Math.random() > 0.7 ? 'Sample remark' : '',
    }));

    return of(history).pipe(delay(400));
  }
}
