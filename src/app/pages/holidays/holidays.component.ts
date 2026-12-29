import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { HolidayRecord, SchoolState, SchoolStoreService } from '../../services/school-store.service';

interface HolidayCalCell {
  empty: boolean;
  date: string;
  day: number;
  isWeekend: boolean;
  weekendLabel: string;
  isToday: boolean;
  holiday?: HolidayRecord;
}

@Component({
  selector: 'app-holidays',
  standalone: false,
  templateUrl: './holidays.component.html',
})
export class HolidaysComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  calYear = new Date().getFullYear();
  calMonth = new Date().getMonth(); // 0-indexed
  calCells: HolidayCalCell[] = [];
  monthStats = { working: 0, weekends: 0, declared: 0 };

  modalOpen = false;
  editDate = '';
  editTitle = '';
  editExists = false;
  presets = [
    'Public Holiday',
    'Festival Holiday',
    'Heavy Rain / Weather',
    'Annual Day',
    'Sports Day',
    'Winter Break',
    'Summer Vacation',
  ];

  private sub?: Subscription;

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private feedback: FeedbackService
  ) {}

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.rebuildCalendar();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private formatLocalISO(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  get monthLabel(): string {
    return new Date(this.calYear, this.calMonth, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  }

  get sortedHolidays(): HolidayRecord[] {
    return [...this.state.holidays].sort((a, b) => a.date.localeCompare(b.date));
  }

  get monthHolidays(): HolidayRecord[] {
    const prefix = `${this.calYear}-${String(this.calMonth + 1).padStart(2, '0')}-`;
    return this.sortedHolidays.filter((h) => h.date.startsWith(prefix));
  }

  shiftMonth(delta: number): void {
    const d = new Date(this.calYear, this.calMonth + delta, 1);
    this.calYear = d.getFullYear();
    this.calMonth = d.getMonth();
    this.rebuildCalendar();
  }

  goCurrentMonth(): void {
    const now = new Date();
    this.calYear = now.getFullYear();
    this.calMonth = now.getMonth();
    this.rebuildCalendar();
  }

  rebuildCalendar(): void {
    const todayStr = this.formatLocalISO(new Date());
    const daysInMonth = new Date(this.calYear, this.calMonth + 1, 0).getDate();
    const firstDow = new Date(this.calYear, this.calMonth, 1).getDay();
    const cells: HolidayCalCell[] = [];

    for (let i = 0; i < firstDow; i++) {
      cells.push({ empty: true, date: '', day: 0, isWeekend: false, weekendLabel: '', isToday: false });
    }

    let working = 0;
    let weekends = 0;
    let declared = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(this.calYear, this.calMonth, day);
      const iso = this.formatLocalISO(dt);
      const dow = dt.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const holiday = this.store.getHoliday(iso);

      if (isWeekend) weekends++;
      else if (holiday) declared++;
      else working++;

      cells.push({
        empty: false,
        date: iso,
        day,
        isWeekend,
        weekendLabel: dow === 0 ? 'Sunday' : dow === 6 ? 'Saturday' : '',
        isToday: iso === todayStr,
        holiday,
      });
    }

    this.calCells = cells;
    this.monthStats = { working, weekends, declared };
  }

  openDayModal(cell?: HolidayCalCell): void {
    const today = this.formatLocalISO(new Date());
    this.editDate = cell?.date || today;
    const existing = this.store.getHoliday(this.editDate);
    this.editExists = Boolean(existing);
    this.editTitle = existing?.title || '';
    this.modalOpen = true;
  }

  openEditHoliday(h: HolidayRecord): void {
    this.editDate = h.date;
    this.editTitle = h.title;
    this.editExists = true;
    this.modalOpen = true;
  }

  onEditDateChange(): void {
    const existing = this.store.getHoliday(this.editDate);
    this.editExists = Boolean(existing);
    if (existing) this.editTitle = existing.title;
  }

  saveHoliday(): void {
    if (!this.editDate) return;
    if (this.store.isWeekend(this.editDate)) {
      this.feedback.info('Saturday and Sunday are already automatic weekly holidays.');
      return;
    }
    const adminName = this.auth.getCurrentUserSnapshot()?.name || 'Admin';
    const title = this.editTitle.trim() || 'School Holiday';
    this.store.markHoliday(this.editDate, title, adminName);
    this.modalOpen = false;
    this.feedback.success(`Holiday "${title}" saved for ${this.editDate} — reflected in Attendance Registers!`);
  }

  removeHoliday(date: string): void {
    this.store.removeHoliday(date);
    this.modalOpen = false;
    this.feedback.info(`Removed holiday on ${date} — Attendance Registers updated.`);
  }

  exportHolidaysCSV(): void {
    this.store.exportCSV(
      'school-holiday-calendar.csv',
      ['Date', 'Holiday Name', 'Declared By'],
      this.sortedHolidays.map((h) => [h.date, h.title, h.markedBy])
    );
    this.feedback.success('Holiday calendar exported to CSV');
  }
}
