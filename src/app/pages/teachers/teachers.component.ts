import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FeedbackService } from '../../services/feedback.service';
import { PrintService } from '../../services/print.service';
import {
  SchoolState,
  SchoolStoreService,
  TeacherAttendanceEntry,
  TeacherRecord,
} from '../../services/school-store.service';

interface StaffAttRow {
  teacher: TeacherRecord;
  status: TeacherAttendanceEntry['status'];
  checkIn: string;
  remarks: string;
  rate: number;
  dots: Array<{ date: string; label: string; status: TeacherAttendanceEntry['status'] | 'none' }>;
}

interface MonthDayMeta {
  date: string;
  day: number;
  weekday: string;
  isWeekend: boolean;
  weekendLabel: string;
  holidayTitle?: string;
  isToday: boolean;
}

interface FacultyRegRow {
  teacher: TeacherRecord;
  cells: Array<{
    date: string;
    status: TeacherAttendanceEntry['status'] | 'sunday' | 'holiday' | 'none';
    checkIn: string;
    remarks: string;
    isWeekend: boolean;
    holidayTitle?: string;
    isToday: boolean;
  }>;
  present: number;
  late: number;
  leave: number;
  absent: number;
  pct: number;
}

interface CalCell {
  empty: boolean;
  date: string;
  day: number;
  isWeekend: boolean;
  weekendLabel: string;
  holidayTitle?: string;
  isToday: boolean;
  status: TeacherAttendanceEntry['status'] | 'sunday' | 'holiday' | 'none';
  checkIn: string;
  remarks: string;
}

@Component({
  selector: 'app-teachers',
  standalone: false,
  templateUrl: './teachers.component.html',
})
export class TeachersComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  teachers: TeacherRecord[] = [];
  activeTab: 'directory' | 'attendance' | 'calendar' = 'directory';
  calendarView: 'grid' | 'register' = 'grid';

  searchText = '';
  departmentFilter = '';
  statusFilter = '';
  departments = ['Mathematics', 'Sciences', 'Languages', 'Technology', 'Humanities', 'Athletics'];
  classOptions: string[] = [];

  // Staff Attendance state (Admin only)
  attDate = this.formatLocalISO(new Date());
  attRows: StaffAttRow[] = [];
  attDirty = false;

  // Monthly Calendar & Register state
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth(); // 0-indexed
  selectedCalTeacherId = '';
  monthDays: MonthDayMeta[] = [];
  facultyRegRows: FacultyRegRow[] = [];
  facultyDailyTotals: Array<number | string> = [];
  calCells: CalCell[] = [];
  calStats = { working: 0, present: 0, late: 0, leave: 0, absent: 0, rate: 0 };

  // Quick Day Edit modal for Calendar
  dayEditOpen = false;
  dayEditDate = '';
  dayEditTeacher: TeacherRecord | null = null;
  dayEditStatus: TeacherAttendanceEntry['status'] = 'present';
  dayEditCheckIn = '08:15';
  dayEditRemarks = '';

  // Whole-Day Holiday Modal
  holidayModalOpen = false;
  holidayDate = this.formatLocalISO(new Date());
  holidayTitle = '';
  holidayPresets = ['Festival', 'Public Holiday', 'Heavy Rain', 'Annual Day', 'Sports Day'];

  modalOpen = false;
  detailOpen = false;
  editMode = false;
  selected: TeacherRecord | null = null;
  form: FormGroup;
  private sub?: Subscription;

  constructor(
    private store: SchoolStoreService,
    private fb: FormBuilder,
    private feedback: FeedbackService,
    private print: PrintService
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      department: ['Sciences', Validators.required],
      subject: ['', Validators.required],
      homeroomClass: [''],
      qualification: ['', Validators.required],
      experienceYears: [4, [Validators.required, Validators.min(0)]],
      salary: [65000, [Validators.required, Validators.min(0)]],
      joiningDate: [this.formatLocalISO(new Date()), Validators.required],
      assignedClasses: ['Class 10A'],
      status: ['active', Validators.required],
    });
  }

  private formatLocalISO(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.teachers = st.teachers;
      this.classOptions = st.classes.map((c) => c.classKey);
      if (!this.selectedCalTeacherId && st.teachers.length) {
        this.selectedCalTeacherId = st.teachers[0].id;
      }
      this.loadStaffAttendance();
      this.rebuildMonthlyViews();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get filtered(): TeacherRecord[] {
    const q = this.searchText.trim().toLowerCase();
    return this.teachers.filter((t) => {
      const matchQ = !q || t.name.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q) || t.email.toLowerCase().includes(q);
      const matchDept = !this.departmentFilter || t.department === this.departmentFilter;
      const matchStatus = !this.statusFilter || t.status === this.statusFilter;
      return matchQ && matchDept && matchStatus;
    });
  }

  get activeCount(): number { return this.teachers.filter((t) => t.status === 'active').length; }
  get leaveCount(): number { return this.teachers.filter((t) => t.status === 'on-leave').length; }
  get deptCount(): number { return new Set(this.teachers.map((t) => t.department)).size; }
  get monthlyPayroll(): number { return this.teachers.reduce((sum, t) => sum + (t.salary || 0), 0); }

  teacherAttRate(id: string): number {
    return this.store.getTeacherAttendanceRate(id);
  }

  // Staff Attendance methods
  loadStaffAttendance(): void {
    const dates: string[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(this.attDate + 'T00:00:00');
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }

    this.attRows = this.teachers.map((teacher) => {
      const existing = this.state.teacherAttendance.find(
        (a) => a.teacherId === teacher.id && a.date === this.attDate
      );
      const dots = dates.map((dt) => {
        const hit = this.state.teacherAttendance.find((a) => a.teacherId === teacher.id && a.date === dt);
        return {
          date: dt,
          label: new Date(dt + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'narrow' }),
          status: (hit ? hit.status : 'none') as StaffAttRow['dots'][number]['status'],
        };
      });
      return {
        teacher,
        status: existing?.status || (teacher.status === 'on-leave' ? 'on-leave' : 'present'),
        checkIn: existing?.checkIn || (teacher.status === 'on-leave' ? '' : '08:15'),
        remarks: existing?.remarks || '',
        rate: this.store.getTeacherAttendanceRate(teacher.id),
        dots,
      };
    });
    this.attDirty = false;
  }

  get attPresent(): number { return this.attRows.filter((r) => r.status === 'present').length; }
  get attLate(): number { return this.attRows.filter((r) => r.status === 'late').length; }
  get attLeave(): number { return this.attRows.filter((r) => r.status === 'on-leave').length; }
  get attAbsent(): number { return this.attRows.filter((r) => r.status === 'absent').length; }
  get attRate(): number {
    if (!this.attRows.length) return 0;
    return Math.round(((this.attPresent + this.attLate) / this.attRows.length) * 100);
  }

  shiftAttDate(days: number): void {
    const d = new Date(this.attDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    this.attDate = d.toISOString().split('T')[0];
    this.loadStaffAttendance();
  }

  setStaffStatus(row: StaffAttRow, status: TeacherAttendanceEntry['status']): void {
    row.status = status;
    if (status === 'absent' || status === 'on-leave') row.checkIn = '';
    else if (!row.checkIn) row.checkIn = status === 'late' ? '08:45' : '08:15';
    this.attDirty = true;
  }

  markAllStaffPresent(): void {
    this.attRows.forEach((r) => {
      r.status = 'present';
      if (!r.checkIn) r.checkIn = '08:15';
    });
    this.attDirty = true;
    this.feedback.info('All faculty marked present — click Save to apply');
  }

  saveStaffAttendance(): void {
    this.store.saveTeacherAttendanceBatch(
      this.attDate,
      this.attRows.map((r) => ({
        teacherId: r.teacher.id,
        status: r.status,
        checkIn: r.checkIn,
        remarks: r.remarks,
      }))
    );
    this.attDirty = false;
    this.feedback.success(`Faculty attendance saved for ${this.attDate}`);
  }

  exportStaffAttCSV(): void {
    this.store.exportCSV(
      `faculty-attendance-${this.attDate}.csv`,
      ['Teacher', 'Subject', 'Class Teacher', 'Date', 'Status', 'Check-in', 'Term %', 'Remarks'],
      this.attRows.map((r) => [r.teacher.name, r.teacher.subject, r.teacher.homeroomClass || '—', this.attDate, r.status, r.checkIn, r.rate, r.remarks])
    );
    this.feedback.success('Faculty attendance exported to CSV');
  }

  // ===== Monthly Calendar & School Register Methods =====
  get monthLabel(): string {
    return new Date(this.calYear, this.calMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  get selectedCalTeacher(): TeacherRecord | undefined {
    return this.teachers.find((t) => t.id === this.selectedCalTeacherId) || this.teachers[0];
  }

  shiftMonth(delta: number): void {
    const d = new Date(this.calYear, this.calMonth + delta, 1);
    this.calYear = d.getFullYear();
    this.calMonth = d.getMonth();
    this.rebuildMonthlyViews();
  }

  selectCalendarTeacher(teacherId: string, switchToGrid = false): void {
    this.selectedCalTeacherId = teacherId;
    if (switchToGrid) {
      this.activeTab = 'calendar';
      this.calendarView = 'grid';
      this.detailOpen = false;
    }
    this.rebuildCalendarGrid();
  }

  rebuildMonthlyViews(): void {
    const todayStr = this.formatLocalISO(new Date());
    const daysInMonth = new Date(this.calYear, this.calMonth + 1, 0).getDate();
    const wkLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    this.monthDays = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dtObj = new Date(this.calYear, this.calMonth, day);
      const iso = this.formatLocalISO(dtObj);
      const dow = dtObj.getDay();
      const hol = this.store.getHoliday(iso);
      this.monthDays.push({
        date: iso,
        day,
        weekday: wkLabels[dow],
        isWeekend: dow === 0 || dow === 6,
        weekendLabel: dow === 0 ? 'Sunday' : dow === 6 ? 'Saturday' : '',
        holidayTitle: hol?.title,
        isToday: iso === todayStr,
      });
    }

    const attMap = new Map<string, TeacherAttendanceEntry>();
    this.state.teacherAttendance.forEach((a) => attMap.set(`${a.teacherId}|${a.date}`, a));

    this.facultyRegRows = this.teachers.map((teacher) => {
      let present = 0;
      let late = 0;
      let leave = 0;
      let absent = 0;
      const cells = this.monthDays.map((md) => {
        if (md.holidayTitle) {
          return { date: md.date, status: 'holiday' as const, checkIn: '', remarks: md.holidayTitle, isWeekend: false, holidayTitle: md.holidayTitle, isToday: md.isToday };
        }
        if (md.isWeekend) {
          return { date: md.date, status: 'sunday' as const, checkIn: '', remarks: `${md.weekendLabel} Holiday`, isWeekend: true, isToday: md.isToday };
        }
        const hit = attMap.get(`${teacher.id}|${md.date}`);
        if (!hit) {
          return { date: md.date, status: 'none' as const, checkIn: '', remarks: '', isWeekend: false, isToday: md.isToday };
        }
        if (hit.status === 'present') present++;
        else if (hit.status === 'late') late++;
        else if (hit.status === 'on-leave') leave++;
        else if (hit.status === 'absent') absent++;
        return {
          date: md.date,
          status: hit.status,
          checkIn: hit.checkIn || '',
          remarks: hit.remarks || '',
          isWeekend: false,
          isToday: md.isToday,
        };
      });
      const marked = present + late + leave + absent;
      const pct = marked ? Math.round(((present + late) / marked) * 100) : 0;
      return { teacher, cells, present, late, leave, absent, pct };
    });

    this.facultyDailyTotals = this.monthDays.map((md, idx) => {
      if (md.holidayTitle) return 'HO';
      if (md.isWeekend) return 'S';
      const anyMarked = this.facultyRegRows.some((r) => r.cells[idx].status !== 'none');
      if (!anyMarked) return '·';
      return this.facultyRegRows.filter(
        (r) => r.cells[idx].status === 'present' || r.cells[idx].status === 'late'
      ).length;
    });

    this.rebuildCalendarGrid();
  }

  private rebuildCalendarGrid(): void {
    const teacher = this.selectedCalTeacher;
    const firstDow = new Date(this.calYear, this.calMonth, 1).getDay(); // 0=Sun
    const cells: CalCell[] = [];
    for (let i = 0; i < firstDow; i++) {
      cells.push({ empty: true, date: '', day: 0, isWeekend: false, weekendLabel: '', isToday: false, status: 'none', checkIn: '', remarks: '' });
    }
    const attMap = new Map<string, TeacherAttendanceEntry>();
    if (teacher) {
      this.state.teacherAttendance
        .filter((a) => a.teacherId === teacher.id)
        .forEach((a) => attMap.set(a.date, a));
    }

    let working = 0;
    let present = 0;
    let late = 0;
    let leave = 0;
    let absent = 0;
    this.monthDays.forEach((md) => {
      if (md.holidayTitle) {
        cells.push({ empty: false, date: md.date, day: md.day, isWeekend: false, weekendLabel: '', holidayTitle: md.holidayTitle, isToday: md.isToday, status: 'holiday', checkIn: '', remarks: md.holidayTitle });
        return;
      }
      if (md.isWeekend) {
        cells.push({ empty: false, date: md.date, day: md.day, isWeekend: true, weekendLabel: md.weekendLabel, isToday: md.isToday, status: 'sunday', checkIn: '', remarks: 'Weekly Holiday' });
        return;
      }
      working++;
      const hit = attMap.get(md.date);
      if (hit) {
        if (hit.status === 'present') present++;
        else if (hit.status === 'late') late++;
        else if (hit.status === 'on-leave') leave++;
        else if (hit.status === 'absent') absent++;
      }
      cells.push({
        empty: false,
        date: md.date,
        day: md.day,
        isWeekend: false,
        weekendLabel: '',
        isToday: md.isToday,
        status: hit ? hit.status : 'none',
        checkIn: hit?.checkIn || '',
        remarks: hit?.remarks || '',
      });
    });

    const marked = present + late + leave + absent;
    this.calCells = cells;
    this.calStats = {
      working,
      present,
      late,
      leave,
      absent,
      rate: marked ? Math.round(((present + late) / marked) * 100) : 0,
    };
  }

  cycleFacultyCell(row: FacultyRegRow, date: string, current: FacultyRegRow['cells'][number]['status']): void {
    if (current === 'sunday' || current === 'holiday') return;
    const order: TeacherAttendanceEntry['status'][] = ['present', 'late', 'on-leave', 'absent'];
    const nextIdx = current === 'none' ? 0 : (order.indexOf(current) + 1) % order.length;
    const next = order[nextIdx];
    this.store.setTeacherAttendanceEntry(row.teacher.id, date, next);
  }

  openDayEditor(cell: CalCell): void {
    if (cell.empty || cell.isWeekend || !this.selectedCalTeacher) return;
    this.dayEditTeacher = this.selectedCalTeacher;
    this.dayEditDate = cell.date;
    this.dayEditStatus = cell.status === 'none' || cell.status === 'sunday' || cell.status === 'holiday' ? 'present' : cell.status;
    this.dayEditCheckIn = cell.checkIn || (this.dayEditStatus === 'late' ? '08:45' : this.dayEditStatus === 'present' ? '08:15' : '');
    this.dayEditRemarks = cell.remarks || '';
    this.dayEditOpen = true;
  }

  markDayEditorAsHoliday(): void {
    if (!this.dayEditDate) return;
    const label = this.dayEditRemarks.trim() || 'School Holiday';
    this.store.markHoliday(this.dayEditDate, label, 'Admin');
    this.dayEditOpen = false;
    this.feedback.success(`Declared ${this.dayEditDate} as whole-day holiday (${label})`);
  }

  openHolidayModal(date?: string): void {
    this.holidayDate = date || this.formatLocalISO(new Date());
    const existing = this.store.getHoliday(this.holidayDate);
    this.holidayTitle = existing?.title || '';
    this.holidayModalOpen = true;
  }

  saveHoliday(): void {
    if (!this.holidayDate) return;
    const label = this.holidayTitle.trim() || 'School Holiday';
    this.store.markHoliday(this.holidayDate, label, 'Admin');
    this.holidayTitle = '';
    this.feedback.success(`Marked ${this.holidayDate} as whole-day holiday (${label})`);
  }

  removeHoliday(date: string): void {
    this.store.removeHoliday(date);
    this.feedback.info(`Removed holiday on ${date}`);
  }

  saveDayEditor(): void {
    if (!this.dayEditTeacher || !this.dayEditDate) return;
    this.store.setTeacherAttendanceEntry(
      this.dayEditTeacher.id,
      this.dayEditDate,
      this.dayEditStatus,
      this.dayEditCheckIn,
      this.dayEditRemarks
    );
    this.dayEditOpen = false;
    this.feedback.success(`Updated ${this.dayEditTeacher.name} on ${this.dayEditDate} → ${this.dayEditStatus}`);
  }

  shortMark(status: string): string {
    return status === 'present' ? 'P' : status === 'late' ? 'L' : status === 'on-leave' ? 'LV' : status === 'absent' ? 'A' : status === 'holiday' ? 'HO' : status === 'sunday' ? 'S' : '·';
  }

  statusLabel(status: string): string {
    return status === 'on-leave' ? 'On Leave' : status === 'holiday' ? 'Holiday' : status === 'none' ? 'Not Marked' : status.charAt(0).toUpperCase() + status.slice(1);
  }

  printFacultyRegister(): void {
    this.print.printMonthlyRegister(this.state.profile, {
      tag: 'Faculty Attendance Register',
      title: 'Monthly Staff Attendance Register',
      subtitle: `${this.teachers.length} Faculty Members`,
      monthLabel: this.monthLabel,
      includeLeave: true,
      days: this.monthDays.map((d) => ({ day: d.day, weekday: d.weekday, isSunday: d.isWeekend, isHoliday: Boolean(d.holidayTitle) })),
      rows: this.facultyRegRows.map((r, i) => ({
        code: `T-${String(i + 1).padStart(2, '0')}`,
        name: r.teacher.name,
        sub: r.teacher.subject,
        cells: r.cells.map((c) => c.status),
        present: r.present,
        late: r.late,
        leave: r.leave,
        absent: r.absent,
        pct: r.pct,
      })),
      dailyTotals: this.facultyDailyTotals,
    });
  }

  exportFacultyRegisterCSV(): void {
    const header = [
      'Teacher',
      'Subject',
      ...this.monthDays.map((d) => `${d.day} (${d.weekday})`),
      'Present',
      'Late',
      'Leave',
      'Absent',
      'Attendance %',
    ];
    const rows = this.facultyRegRows.map((r) => [
      r.teacher.name,
      r.teacher.subject,
      ...r.cells.map((c) => this.shortMark(c.status)),
      r.present,
      r.late,
      r.leave,
      r.absent,
      `${r.pct}%`,
    ]);
    this.store.exportCSV(`faculty-register-${this.monthLabel.replace(/\s+/g, '-').toLowerCase()}.csv`, header, rows);
    this.feedback.success('Monthly faculty register exported to CSV');
  }

  initials(name: string): string {
    return name.split(' ').filter((w) => !w.endsWith('.')).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'T';
  }

  openAdd(): void {
    this.editMode = false;
    this.selected = null;
    this.form.reset({ department: 'Sciences', homeroomClass: '', experienceYears: 4, salary: 65000, status: 'active', joiningDate: new Date().toISOString().split('T')[0], assignedClasses: 'Class 10A' });
    this.modalOpen = true;
  }

  openEdit(t: TeacherRecord): void {
    this.editMode = true;
    this.selected = t;
    this.detailOpen = false;
    this.form.patchValue({ ...t, assignedClasses: t.assignedClasses.join(', ') });
    this.modalOpen = true;
  }

  openDetail(t: TeacherRecord): void {
    this.selected = t;
    this.detailOpen = true;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const raw = this.form.value;
    const payload = {
      ...raw,
      assignedClasses: String(raw.assignedClasses || '').split(',').map((s) => s.trim()).filter(Boolean),
    };
    if (this.editMode && this.selected) {
      this.store.updateTeacher(this.selected.id, payload);
      this.feedback.success('Faculty profile updated');
    } else {
      this.store.addTeacher(payload);
      this.feedback.success('New faculty member added');
    }
    this.modalOpen = false;
  }

  remove(t: TeacherRecord): void {
    if (window.confirm(`Remove ${t.name} from faculty directory?`)) {
      this.store.deleteTeacher(t.id);
      this.feedback.success('Faculty member removed');
    }
  }

  exportCSV(): void {
    this.store.exportCSV(
      'northstar-teachers.csv',
      ['Name', 'Email', 'Phone', 'Department', 'Subject', 'Class Teacher', 'Classes', 'Qualification', 'Experience (yrs)', 'Attendance %', 'Salary', 'Status'],
      this.filtered.map((t) => [t.name, t.email, t.phone, t.department, t.subject, t.homeroomClass || '—', t.assignedClasses.join(' | '), t.qualification, t.experienceYears, this.teacherAttRate(t.id), t.salary, t.status])
    );
    this.feedback.success('Faculty directory exported to CSV');
  }
}
