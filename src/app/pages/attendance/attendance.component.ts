import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { PrintService } from '../../services/print.service';
import {
  AttendanceEntry,
  AttendanceStatus,
  SchoolState,
  SchoolStoreService,
  StudentRecord,
  TeacherRecord,
} from '../../services/school-store.service';

interface DayDot {
  date: string;
  label: string;
  status: AttendanceStatus | 'none';
}

interface DailyRow {
  student: StudentRecord;
  status: AttendanceStatus;
  remarks: string;
  overallPct: number;
  recentDots: DayDot[];
}

interface RegisterDayMeta {
  date: string;
  day: number;
  weekday: string;
  isWeekend: boolean;
  weekendLabel: string;
  holidayTitle?: string;
  isToday: boolean;
}

interface RegisterRow {
  student: StudentRecord;
  cells: Array<{
    date: string;
    status: AttendanceStatus | 'sunday' | 'holiday' | 'none';
    remarks: string;
    tooltip: string;
    isWeekend: boolean;
    holidayTitle?: string;
    isToday: boolean;
  }>;
  present: number;
  late: number;
  halfDay: number;
  absent: number;
  pct: number;
}

interface ClassOption {
  classKey: string;
  roleTag: string;
  canMark: boolean;
}

@Component({
  selector: 'app-attendance',
  standalone: false,
  templateUrl: './attendance.component.html',
  styleUrl: './attendance.component.scss',
})
export class AttendanceComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  currentUser: User | null = null;
  currentTeacher?: TeacherRecord;
  isTeacherRole = false;

  classOptions: ClassOption[] = [];
  selectedClass = 'Class 10A';
  viewMode: 'register' | 'daily' = 'register';

  // Daily sheet state (whole-day attendance)
  selectedDate = this.formatLocalISO(new Date());
  statusFilter: 'all' | AttendanceStatus = 'all';
  searchText = '';
  dailyRows: DailyRow[] = [];
  dirty = false;

  // Monthly School Register state
  regYear = new Date().getFullYear();
  regMonth = new Date().getMonth(); // 0-indexed
  regDays: RegisterDayMeta[] = [];
  regRows: RegisterRow[] = [];
  regDailyTotals: Array<number | string> = [];
  regOverallPct = 0;

  // Student Attendance History modal
  historyOpen = false;
  selectedHistoryStudent: StudentRecord | null = null;
  selectedHistoryLogs: AttendanceEntry[] = [];

  // Whole-Day Holiday modal (Teacher / Admin)
  holidayModalOpen = false;
  holidayDate = this.formatLocalISO(new Date());
  holidayTitle = '';
  holidayPresets = ['Festival', 'Public Holiday', 'Heavy Rain', 'Annual Day', 'Sports Day'];

  private subs = new Subscription();

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private message: FeedbackService,
    private print: PrintService
  ) {}

  ngOnInit(): void {
    this.subs.add(
      this.auth.currentUser$.subscribe((user) => {
        this.currentUser = user;
        this.isTeacherRole = user?.role === 'teacher';
        if (this.state) {
          this.currentTeacher = this.isTeacherRole
            ? this.store.getTeacherByEmailOrName(user?.email, user?.name)
            : undefined;
          this.buildClassOptions();
          this.refreshAll();
        }
      })
    );
    this.subs.add(
      this.store.state$.subscribe((st) => {
        this.state = st;
        this.currentUser = this.auth.getCurrentUserSnapshot();
        this.isTeacherRole = this.currentUser?.role === 'teacher';
        this.currentTeacher = this.isTeacherRole
          ? this.store.getTeacherByEmailOrName(this.currentUser?.email, this.currentUser?.name)
          : undefined;
        this.buildClassOptions();
        this.refreshAll();
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private formatLocalISO(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  get selectedClassTeacher(): string {
    return this.state.classes.find((c) => c.classKey === this.selectedClass)?.teacher || 'Class Teacher';
  }

  get canMarkSelectedClass(): boolean {
    if (!this.isTeacherRole) return true;
    return Boolean(this.currentTeacher?.homeroomClass && this.currentTeacher.homeroomClass === this.selectedClass);
  }

  get markerName(): string {
    return this.currentTeacher?.name || this.currentUser?.name || 'Admin';
  }

  private buildClassOptions(): void {
    if (!this.isTeacherRole || !this.currentTeacher) {
      this.classOptions = this.state.classes.map((c) => ({
        classKey: c.classKey,
        roleTag: `Class Teacher: ${c.teacher}`,
        canMark: true,
      }));
    } else if (this.currentTeacher.homeroomClass) {
      this.classOptions = [
        {
          classKey: this.currentTeacher.homeroomClass,
          roleTag: 'Your Homeroom · Whole-Day Register',
          canMark: true,
        },
      ];
    } else {
      this.classOptions = [];
    }

    if (!this.classOptions.some((c) => c.classKey === this.selectedClass) && this.classOptions.length) {
      this.selectedClass = this.classOptions[0].classKey;
    }
  }

  onClassChange(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    if (!this.selectedClass) return;
    this.loadDailyRows();
    this.rebuildMonthlyRegister();
  }

  // ===== Whole-Day Register (Daily Sheet) =====
  get recentDates(): string[] {
    const out: string[] = [];
    for (let i = 4; i >= 0; i--) {
      const d = new Date(this.selectedDate + 'T00:00:00');
      d.setDate(d.getDate() - i);
      out.push(this.formatLocalISO(d));
    }
    return out;
  }

  loadDailyRows(): void {
    const dates = this.recentDates;
    const students = this.state.students
      .filter((s) => s.class === this.selectedClass)
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

    this.dailyRows = students.map((student) => {
      const existing = this.state.attendance.find(
        (a) => a.studentId === student.id && a.classKey === this.selectedClass && a.date === this.selectedDate
      );
      const recentDots: DayDot[] = dates.map((dt) => {
        const hit = this.state.attendance.find((a) => a.studentId === student.id && a.date === dt);
        return {
          date: dt,
          label: new Date(dt + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'narrow' }),
          status: hit ? hit.status : 'none',
        };
      });
      return {
        student,
        status: existing?.status || 'present',
        remarks: existing?.remarks || '',
        overallPct: this.store.getStudentAttendanceRate(student.id),
        recentDots,
      };
    });
    this.dirty = false;
  }

  get filteredDailyRows(): DailyRow[] {
    const q = this.searchText.trim().toLowerCase();
    return this.dailyRows.filter((r) => {
      const matchS = this.statusFilter === 'all' || r.status === this.statusFilter;
      const matchQ =
        !q ||
        r.student.name.toLowerCase().includes(q) ||
        r.student.rollNumber.toLowerCase().includes(q) ||
        r.student.parentName.toLowerCase().includes(q);
      return matchS && matchQ;
    });
  }

  get presentCount(): number { return this.dailyRows.filter((r) => r.status === 'present').length; }
  get lateCount(): number { return this.dailyRows.filter((r) => r.status === 'late').length; }
  get halfDayCount(): number { return this.dailyRows.filter((r) => r.status === 'half-day').length; }
  get absentCount(): number { return this.dailyRows.filter((r) => r.status === 'absent').length; }
  get flaggedCount(): number { return this.dailyRows.filter((r) => r.overallPct < 80).length; }

  get dailyRate(): number {
    if (!this.dailyRows.length) return 0;
    const score = this.presentCount + this.lateCount + this.halfDayCount * 0.5;
    return Math.round((score / this.dailyRows.length) * 100);
  }

  get ringDashOffset(): number {
    const circumference = 2 * Math.PI * 44;
    const pct = this.viewMode === 'register' ? this.regOverallPct : this.dailyRate;
    return circumference - (pct / 100) * circumference;
  }

  get formattedDate(): string {
    return new Date(this.selectedDate + 'T00:00:00').toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  get isToday(): boolean {
    return this.selectedDate === this.formatLocalISO(new Date());
  }

  shiftDate(days: number): void {
    const d = new Date(this.selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + days);
    this.selectedDate = this.formatLocalISO(d);
    this.loadDailyRows();
  }

  goToday(): void {
    this.selectedDate = this.formatLocalISO(new Date());
    this.loadDailyRows();
  }

  setStatus(row: DailyRow, status: AttendanceStatus): void {
    if (!this.canMarkSelectedClass) return;
    if (row.status === status) return;
    row.status = status;
    this.dirty = true;
  }

  markRemarksChanged(): void {
    if (!this.canMarkSelectedClass) return;
    this.dirty = true;
  }

  markAll(status: AttendanceStatus): void {
    if (!this.canMarkSelectedClass) return;
    this.dailyRows.forEach((r) => (r.status = status));
    this.dirty = true;
    this.message.info(`All students marked ${this.statusLabel(status)} — click Save Register to apply`);
  }

  saveDaily(): void {
    if (!this.canMarkSelectedClass) {
      this.message.error('Only the assigned Class Teacher (or Admin) can mark attendance.');
      return;
    }
    this.store.saveAttendanceBatch(
      this.selectedClass,
      this.selectedDate,
      this.markerName,
      this.dailyRows.map((r) => ({ studentId: r.student.id, status: r.status, remarks: r.remarks }))
    );
    this.dirty = false;
    this.message.success(`Attendance Register saved for ${this.selectedClass} (${this.selectedDate})`);
  }

  // ===== Monthly School Register =====
  get regMonthLabel(): string {
    return new Date(this.regYear, this.regMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  shiftRegMonth(delta: number): void {
    const d = new Date(this.regYear, this.regMonth + delta, 1);
    this.regYear = d.getFullYear();
    this.regMonth = d.getMonth();
    this.rebuildMonthlyRegister();
  }

  openDaySheet(date: string): void {
    this.selectedDate = date;
    this.viewMode = 'daily';
    this.loadDailyRows();
  }

  get isSelectedDateWeekend(): boolean {
    return this.store.isWeekend(this.selectedDate);
  }

  get selectedDateHoliday() {
    return this.store.getHoliday(this.selectedDate);
  }

  openHolidayModal(date?: string): void {
    if (this.isTeacherRole) return;
    this.holidayDate = date || this.selectedDate || this.formatLocalISO(new Date());
    const existing = this.store.getHoliday(this.holidayDate);
    this.holidayTitle = existing?.title || '';
    this.holidayModalOpen = true;
  }

  saveHoliday(): void {
    if (this.isTeacherRole || !this.holidayDate) return;
    const label = this.holidayTitle.trim() || 'School Holiday';
    this.store.markHoliday(this.holidayDate, label, this.markerName);
    this.holidayTitle = '';
    this.message.success(`Marked ${this.holidayDate} as whole-day holiday (${label})`);
  }

  removeHoliday(date: string): void {
    if (this.isTeacherRole) return;
    this.store.removeHoliday(date);
    this.message.info(`Removed holiday on ${date}`);
  }

  cycleRegisterCell(row: RegisterRow, date: string, current: AttendanceStatus | 'sunday' | 'holiday' | 'none'): void {
    if (current === 'sunday' || current === 'holiday' || !this.canMarkSelectedClass) return;
    const order: AttendanceStatus[] = ['present', 'late', 'half-day', 'absent'];
    const nextIdx = current === 'none' ? 0 : (order.indexOf(current) + 1) % order.length;
    const next = order[nextIdx];
    this.store.setStudentAttendanceEntry(
      row.student.id,
      this.selectedClass,
      date,
      next,
      this.markerName,
      next === 'half-day' ? 'Half day' : ''
    );
  }

  rebuildMonthlyRegister(): void {
    const todayStr = this.formatLocalISO(new Date());
    const daysInMonth = new Date(this.regYear, this.regMonth + 1, 0).getDate();
    const wkLabels = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    this.regDays = [];
    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(this.regYear, this.regMonth, day);
      const iso = this.formatLocalISO(dt);
      const dow = dt.getDay();
      const hol = this.store.getHoliday(iso);
      this.regDays.push({
        date: iso,
        day,
        weekday: wkLabels[dow],
        isWeekend: dow === 0 || dow === 6,
        weekendLabel: dow === 0 ? 'Sunday' : dow === 6 ? 'Saturday' : '',
        holidayTitle: hol?.title,
        isToday: iso === todayStr,
      });
    }

    const monthPrefix = `${this.regYear}-${String(this.regMonth + 1).padStart(2, '0')}-`;
    const attMap = new Map<string, AttendanceEntry>();
    this.state.attendance
      .filter((a) => a.classKey === this.selectedClass && a.date.startsWith(monthPrefix))
      .forEach((a) => attMap.set(`${a.studentId}|${a.date}`, a));

    const students = this.state.students
      .filter((s) => s.class === this.selectedClass)
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

    let totalScore = 0;
    let totalMarked = 0;

    this.regRows = students.map((student) => {
      let present = 0;
      let late = 0;
      let halfDay = 0;
      let absent = 0;
      const cells = this.regDays.map((md) => {
        if (md.holidayTitle) {
          return { date: md.date, status: 'holiday' as const, remarks: md.holidayTitle, tooltip: `${md.date} · Holiday: ${md.holidayTitle}`, isWeekend: false, holidayTitle: md.holidayTitle, isToday: md.isToday };
        }
        if (md.isWeekend) {
          return { date: md.date, status: 'sunday' as const, remarks: md.weekendLabel, tooltip: `${md.date} · ${md.weekendLabel} (Weekly Holiday)`, isWeekend: true, isToday: md.isToday };
        }
        const hit = attMap.get(`${student.id}|${md.date}`);
        if (!hit) {
          return { date: md.date, status: 'none' as const, remarks: '', tooltip: `${md.date} · Not marked (click to mark)`, isWeekend: false, isToday: md.isToday };
        }
        if (hit.status === 'present') present++;
        else if (hit.status === 'late') late++;
        else if (hit.status === 'half-day') halfDay++;
        else absent++;

        const tip = `${md.date} · ${this.statusLabel(hit.status)}${hit.remarks ? ' — ' + hit.remarks : ''}`;
        return {
          date: md.date,
          status: hit.status,
          remarks: hit.remarks || '',
          tooltip: tip,
          isWeekend: false,
          isToday: md.isToday,
        };
      });
      const marked = present + late + halfDay + absent;
      const score = present + late + halfDay * 0.5;
      const pct = marked ? Math.round((score / marked) * 100) : 0;
      totalScore += score;
      totalMarked += marked;
      return { student, cells, present, late, halfDay, absent, pct };
    });

    this.regDailyTotals = this.regDays.map((md, idx) => {
      if (md.holidayTitle) return 'HO';
      if (md.isWeekend) return 'S';
      const any = this.regRows.some((r) => r.cells[idx].status !== 'none');
      if (!any) return '·';
      const total = this.regRows.reduce((sum, r) => {
        const st = r.cells[idx].status;
        if (st === 'present' || st === 'late') return sum + 1;
        if (st === 'half-day') return sum + 0.5;
        return sum;
      }, 0);
      return Number.isInteger(total) ? total : total.toFixed(1);
    });

    this.regOverallPct = totalMarked ? Math.round((totalScore / totalMarked) * 100) : 0;
  }

  shortMark(status: string): string {
    return status === 'present' ? 'P' : status === 'late' ? 'L' : status === 'half-day' ? 'H' : status === 'absent' ? 'A' : status === 'holiday' ? 'HO' : status === 'sunday' ? 'S' : '·';
  }

  statusLabel(status: string): string {
    return status === 'half-day' ? 'Half Day' : status === 'holiday' ? 'Holiday' : status === 'none' ? 'Not Marked' : status.charAt(0).toUpperCase() + status.slice(1);
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }

  openHistory(student: StudentRecord): void {
    this.selectedHistoryStudent = student;
    this.selectedHistoryLogs = this.state.attendance
      .filter((a) => a.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    this.historyOpen = true;
  }

  printMonthlyRegister(): void {
    this.print.printMonthlyRegister(this.state.profile, {
      tag: 'Attendance Register',
      title: `${this.selectedClass} — Monthly Attendance Register`,
      subtitle: `Whole-Day Register · Class Teacher: ${this.selectedClassTeacher}`,
      monthLabel: this.regMonthLabel,
      includeHalfDay: true,
      days: this.regDays.map((d) => ({ day: d.day, weekday: d.weekday, isSunday: d.isWeekend, isHoliday: Boolean(d.holidayTitle) })),
      rows: this.regRows.map((r) => ({
        code: r.student.rollNumber,
        name: r.student.name,
        cells: r.cells.map((c) => c.status),
        present: r.present,
        late: r.late,
        halfDay: r.halfDay,
        absent: r.absent,
        pct: r.pct,
      })),
      dailyTotals: this.regDailyTotals,
    });
  }

  printDailySheet(): void {
    this.print.printAttendanceSheet(this.state.profile, {
      classKey: this.selectedClass,
      date: this.selectedDate,
      classTeacher: this.selectedClassTeacher,
      rows: this.dailyRows.map((r) => ({
        rollNo: r.student.rollNumber,
        name: r.student.name,
        status: r.status,
        remarks: r.remarks,
        overallPct: r.overallPct,
      })),
    });
  }

  exportCSV(): void {
    if (this.viewMode === 'register') {
      const header = [
        'Roll No',
        'Student Name',
        ...this.regDays.map((d) => `${d.day} (${d.weekday})`),
        'Present',
        'Late',
        'Half Day',
        'Absent',
        'Attendance %',
      ];
      const rows = this.regRows.map((r) => [
        r.student.rollNumber,
        r.student.name,
        ...r.cells.map((c) => this.shortMark(c.status)),
        r.present,
        r.late,
        r.halfDay,
        r.absent,
        `${r.pct}%`,
      ]);
      this.store.exportCSV(
        `attendance-register-${this.selectedClass}-${this.regMonthLabel}`.replace(/\s+/g, '-').toLowerCase() + '.csv',
        header,
        rows
      );
    } else {
      this.store.exportCSV(
        `attendance-register-${this.selectedClass}-${this.selectedDate}.csv`.replace(/\s+/g, '-').toLowerCase(),
        ['Roll No', 'Student', 'Class', 'Date', 'Status', 'Marked By', 'Remarks'],
        this.dailyRows.map((r) => [
          r.student.rollNumber,
          r.student.name,
          this.selectedClass,
          this.selectedDate,
          this.statusLabel(r.status),
          this.markerName,
          r.remarks,
        ])
      );
    }
    this.message.success('Attendance register exported to CSV');
  }
}
