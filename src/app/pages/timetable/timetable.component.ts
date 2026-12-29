import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { PrintService } from '../../services/print.service';
import { SchoolState, SchoolStoreService, TeacherRecord, TimetableSlot } from '../../services/school-store.service';

interface SlotLookupInfo {
  period: number;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room: string;
  teacherStatus: 'present' | 'late' | 'on-leave' | 'absent' | 'unmarked';
  isScheduled: boolean;
  isAbsent: boolean;
  isFree: boolean;
  label: string;
}

@Component({
  selector: 'app-timetable',
  standalone: false,
  templateUrl: './timetable.component.html',
})
export class TimetableComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  currentUser: User | null = null;
  currentTeacher?: TeacherRecord;
  isAdmin = true;
  viewMineOnly = false;

  selectedClass = 'Class 10A';
  days: TimetableSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  periods = [
    { num: 1, time: '08:30 – 09:20' },
    { num: 2, time: '09:25 – 10:15' },
    { num: 3, time: '10:35 – 11:25' },
    { num: 4, time: '11:30 – 12:20' },
    { num: 5, time: '13:00 – 13:50' },
    { num: 6, time: '13:55 – 14:45' },
  ];
  tones: TimetableSlot['tone'][] = ['sage', 'blue', 'amber', 'violet', 'teal', 'rose'];

  modalOpen = false;
  conflictWarning = '';
  form: FormGroup;

  // Borrow / Cover Slot Modal (Teachers)
  subModalOpen = false;
  subRequestType: 'borrow' | 'cover' = 'borrow';
  subClassKey = 'Class 10A';
  subDate = new Date().toISOString().split('T')[0];
  subPeriod = 1;
  subTargetTeacher = '';
  subNote = '';
  subSlotOptions: SlotLookupInfo[] = [];

  // Admin Free-Period Broadcast Notice Modal
  broadcastModalOpen = false;
  broadcastClassKey = 'Class 10A';
  broadcastDate = new Date().toISOString().split('T')[0];
  broadcastPeriod = 1;
  broadcastSubject = '';
  broadcastAbsentTeacher = '';
  broadcastNote = '';
  broadcastShowAllFree = false;
  broadcastCandidates: Array<{
    teacher: TeacherRecord;
    teachesInClass: boolean;
    isBusy: boolean;
    busyWith?: string;
    dayStatus: string;
    isFree: boolean;
    selected: boolean;
  }> = [];

  private subs = new Subscription();

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private fb: FormBuilder,
    private feedback: FeedbackService,
    private printSvc: PrintService
  ) {
    this.form = this.fb.group({
      day: ['Mon', Validators.required],
      period: [1, Validators.required],
      subject: ['Mathematics', Validators.required],
      teacher: ['', Validators.required],
      room: ['Room 101', Validators.required],
      tone: ['sage', Validators.required],
    });
  }

  ngOnInit(): void {
    this.subs.add(
      this.auth.currentUser$.subscribe((user) => {
        this.currentUser = user;
        this.isAdmin = !user || user.role === 'admin';
        this.viewMineOnly = !this.isAdmin;
        if (this.state && user?.role === 'teacher') {
          this.currentTeacher = this.store.getTeacherByEmailOrName(user.email, user.name);
        }
      })
    );
    this.subs.add(
      this.store.state$.subscribe((st) => {
        this.state = st;
        if (this.currentUser?.role === 'teacher') {
          this.currentTeacher = this.store.getTeacherByEmailOrName(this.currentUser.email, this.currentUser.name);
        }
        if (st.teachers.length && !this.form.value.teacher) {
          this.form.patchValue({ teacher: st.teachers[0].name });
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  get availableClasses(): string[] {
    return this.isAdmin ? this.state.classes.map((c) => c.classKey) : this.store.getTeacherScopeClasses(this.currentUser);
  }

  get activeSlots(): TimetableSlot[] {
    if (this.viewMineOnly && this.currentTeacher) {
      return this.state.timetable.filter((t) => t.teacher === this.currentTeacher!.name);
    }
    if (!this.isAdmin && !this.availableClasses.includes(this.selectedClass) && this.availableClasses.length) {
      this.selectedClass = this.availableClasses[0];
    }
    return this.state.timetable.filter((t) => t.classKey === this.selectedClass);
  }

  slotAt(day: TimetableSlot['day'], period: number): TimetableSlot | undefined {
    return this.activeSlots.find((s) => s.day === day && s.period === period);
  }

  get selectedDay(): TimetableSlot['day'] {
    return this.form.value.day || 'Mon';
  }

  get selectedPeriodNum(): number {
    return Number(this.form.value.period) || 1;
  }

  get teacherConflict(): TimetableSlot | undefined {
    const teacher = this.form.value.teacher;
    if (!teacher) return undefined;
    return this.state.timetable.find(
      (s) => s.day === this.selectedDay && s.period === this.selectedPeriodNum && s.teacher === teacher
    );
  }

  get roomConflict(): TimetableSlot | undefined {
    const room = String(this.form.value.room || '').trim().toLowerCase();
    if (!room) return undefined;
    return this.state.timetable.find(
      (s) => s.day === this.selectedDay && s.period === this.selectedPeriodNum && s.room.trim().toLowerCase() === room
    );
  }

  getTeacherBusySlot(name: string): TimetableSlot | undefined {
    return this.state.timetable.find(
      (s) => s.day === this.selectedDay && s.period === this.selectedPeriodNum && s.teacher === name
    );
  }

  get freeTeachers() {
    return this.state.teachers.filter((t) => !this.getTeacherBusySlot(t.name) && t.status !== 'inactive');
  }

  pickFreeTeacher(name: string): void {
    this.form.patchValue({ teacher: name });
    this.onTeacherPick(name);
    this.conflictWarning = '';
  }

  onTeacherPick(name: string): void {
    const found = this.state.teachers.find((t) => t.name === name);
    if (found) {
      this.form.patchValue({ subject: found.subject });
    }
    this.conflictWarning = '';
  }

  openAddSlot(day?: TimetableSlot['day'], period?: number): void {
    if (!this.isAdmin) return;
    this.conflictWarning = '';
    const firstTeacher = this.state.teachers[0];
    this.form.patchValue({
      day: day || 'Mon',
      period: period || 1,
      teacher: firstTeacher?.name || '',
      subject: firstTeacher?.subject || 'Mathematics',
    });
    this.modalOpen = true;
  }

  saveSlot(): void {
    if (!this.isAdmin || this.form.invalid) return;
    const v = this.form.value;
    const p = this.periods.find((x) => x.num === Number(v.period)) || this.periods[0];
    const [startTime, endTime] = p.time.split(' – ');

    const tBusy = this.teacherConflict;
    if (tBusy) {
      this.conflictWarning = `${v.teacher} is already teaching ${tBusy.classKey} (${tBusy.subject}, ${tBusy.room}) on ${v.day} P${v.period}. Please pick a free teacher.`;
      this.feedback.error(`${v.teacher} is busy on ${v.day} P${v.period} (${tBusy.classKey})`);
      return;
    }

    const rBusy = this.roomConflict;
    if (rBusy) {
      this.conflictWarning = `${v.room} is already occupied by ${rBusy.classKey} (${rBusy.teacher}) on ${v.day} P${v.period}. Please choose another room.`;
      this.feedback.error(`${v.room} is already booked on ${v.day} P${v.period}`);
      return;
    }

    this.store.addTimetableSlot({
      classKey: this.selectedClass,
      day: v.day,
      period: Number(v.period),
      startTime,
      endTime,
      subject: v.subject,
      teacher: v.teacher,
      room: v.room,
      tone: v.tone,
    });
    this.modalOpen = false;
    this.feedback.success('Period added to timetable');
  }

  removeSlot(slot: TimetableSlot): void {
    if (!this.isAdmin) return;
    this.store.deleteTimetableSlot(slot.id);
    this.feedback.success('Period removed');
  }

  toneBg(tone: TimetableSlot['tone']): string {
    const map = { sage: '#e8f2e5', blue: '#e5effa', amber: '#fcf2df', violet: '#eee8fb', teal: '#e2f4f1', rose: '#fbeae8' };
    return map[tone];
  }

  toneText(tone: TimetableSlot['tone']): string {
    const map = { sage: '#1f4f38', blue: '#24588f', amber: '#8c570e', violet: '#513b8c', teal: '#186359', rose: '#9e382e' };
    return map[tone];
  }

  print(): void {
    const label = this.viewMineOnly && this.currentTeacher
      ? `${this.currentTeacher.name} (Teaching Schedule)`
      : this.selectedClass;
    this.printSvc.printTimetable(this.state.profile, label, this.days, this.periods, this.activeSlots);
  }

  // ===== Borrow for Portion / Cover / Free-Period Broadcast (moved cleanly to Timetable!) =====
  get allClassKeys(): string[] {
    return this.state.classes.map((c) => c.classKey);
  }

  get selectedSubSlot(): SlotLookupInfo | undefined {
    return this.subSlotOptions.find((s) => s.period === Number(this.subPeriod)) || this.subSlotOptions[0];
  }

  get coverCandidates() {
    const exclude = this.subRequestType === 'cover'
      ? (this.selectedSubSlot?.teacher || this.currentTeacher?.name || '')
      : '';
    return this.store.getFreeTeachersForSlot(this.subClassKey, this.subDate, this.subPeriod, exclude);
  }

  openSubModal(mode: 'borrow' | 'cover' = 'borrow'): void {
    this.subClassKey = this.selectedClass;
    this.subDate = new Date().toISOString().split('T')[0];
    this.subPeriod = 1;
    this.subRequestType = mode;
    this.subNote = '';
    this.refreshSubSlotOptions();
    this.subModalOpen = true;
  }

  setSubRequestType(mode: 'borrow' | 'cover'): void {
    this.subRequestType = mode;
    this.refreshSubSlotOptions();
  }

  refreshSubSlotOptions(): void {
    const day = this.store.getDayNameFromISO(this.subDate);
    this.subSlotOptions = this.periods.map((p) => {
      const [startTime, endTime] = p.time.split(' – ');
      const slot = this.state.timetable.find(
        (t) => t.classKey === this.subClassKey && t.day === day && t.period === p.num
      );
      if (!slot) {
        return {
          period: p.num,
          startTime,
          endTime,
          subject: 'Free Period',
          teacher: '',
          room: '—',
          teacherStatus: 'unmarked' as const,
          isScheduled: false,
          isAbsent: false,
          isFree: true,
          label: `P${p.num} (${startTime}) — FREE (No lecture scheduled)`,
        };
      }
      const st = this.store.getTeacherDayStatus(slot.teacher, this.subDate);
      const isAbsent = st === 'absent' || st === 'on-leave';
      return {
        period: p.num,
        startTime: slot.startTime,
        endTime: slot.endTime,
        subject: slot.subject,
        teacher: slot.teacher,
        room: slot.room,
        teacherStatus: st,
        isScheduled: true,
        isAbsent,
        isFree: isAbsent,
        label: isAbsent
          ? `P${p.num} (${slot.startTime}) · ${slot.subject} — FREE (${slot.teacher} is ${st === 'on-leave' ? 'On Leave' : 'Absent'})`
          : `P${p.num} (${slot.startTime}) · ${slot.subject} — ${slot.teacher}`,
      };
    });
    if (!this.subSlotOptions.some((s) => s.period === Number(this.subPeriod))) {
      this.subPeriod = this.subSlotOptions[0]?.period || 1;
    }
    this.syncSubTargetTeacher();
  }

  syncSubTargetTeacher(): void {
    const slot = this.selectedSubSlot;
    if (!slot) {
      this.subTargetTeacher = '';
      return;
    }
    if (this.subRequestType === 'borrow') {
      this.subTargetTeacher = slot.isFree ? '' : slot.teacher;
    } else {
      const cands = this.coverCandidates;
      const best = cands.find((c) => c.isFree && c.teachesInClass) || cands.find((c) => c.isFree) || cands[0];
      this.subTargetTeacher = best?.teacher.name || '';
    }
  }

  sendSubRequest(): void {
    const slot = this.selectedSubSlot;
    if (!slot) return;
    const isBorrow = this.subRequestType === 'borrow';
    const requester = isBorrow
      ? (this.currentTeacher?.name || this.currentUser?.name || 'Teacher')
      : (slot.teacher || this.currentTeacher?.name || 'Teacher');

    if (isBorrow && slot.isFree) {
      this.store.claimFreePeriod({
        classKey: this.subClassKey,
        date: this.subDate,
        period: slot.period,
        subject: slot.subject,
        requestedSubject: this.currentTeacher?.subject,
        fromTeacher: requester,
        absentTeacher: slot.isAbsent ? slot.teacher : undefined,
        note: this.subNote.trim() || `Claimed FREE slot for ${this.currentTeacher?.subject || 'portion'} completion`,
      });
      this.subModalOpen = false;
      this.feedback.success(`Claimed FREE ${this.subClassKey} P${slot.period} on ${this.subDate}!`);
      return;
    }
    if (!this.subTargetTeacher) {
      this.feedback.error('Please select a teacher for this request.');
      return;
    }
    if (isBorrow && this.subTargetTeacher === requester) {
      this.feedback.info('That slot is already assigned to you — pick another teacher\'s period or a FREE slot.');
      return;
    }
    this.store.requestSubstitution({
      requestType: this.subRequestType,
      classKey: this.subClassKey,
      date: this.subDate,
      period: slot.period,
      subject: slot.subject,
      requestedSubject: isBorrow ? this.currentTeacher?.subject : undefined,
      fromTeacher: requester,
      toTeacher: this.subTargetTeacher,
      note: this.subNote.trim(),
    });
    this.subModalOpen = false;
    this.feedback.success(
      isBorrow
        ? `Portion request sent to ${this.subTargetTeacher} for ${this.subClassKey} P${slot.period}!`
        : `Cover request sent to ${this.subTargetTeacher} for ${this.subClassKey} P${slot.period}!`
    );
  }

  openBroadcastModal(slot?: TimetableSlot): void {
    this.broadcastClassKey = slot?.classKey || this.selectedClass;
    this.broadcastDate = new Date().toISOString().split('T')[0];
    this.broadcastPeriod = slot?.period || 1;
    this.broadcastShowAllFree = false;
    this.refreshBroadcastContext();
    this.broadcastModalOpen = true;
  }

  refreshBroadcastContext(): void {
    const day = this.store.getDayNameFromISO(this.broadcastDate);
    const slot = this.state.timetable.find(
      (t) => t.classKey === this.broadcastClassKey && t.day === day && t.period === Number(this.broadcastPeriod)
    );
    this.broadcastSubject = slot?.subject || 'Free Period';
    this.broadcastAbsentTeacher = slot?.teacher || 'Unassigned';
    this.broadcastNote = slot
      ? `${slot.teacher} is unavailable for ${this.broadcastClassKey} P${this.broadcastPeriod} (${slot.subject}). First teacher to accept gets this period; otherwise it stays FREE.`
      : `Free slot available in ${this.broadcastClassKey} P${this.broadcastPeriod}. First teacher to accept gets this period.`;

    const all = this.store.getFreeTeachersForSlot(
      this.broadcastClassKey,
      this.broadcastDate,
      Number(this.broadcastPeriod),
      slot?.teacher
    );
    this.broadcastCandidates = all.map((c) => ({
      ...c,
      selected: c.isFree && (c.teachesInClass || this.broadcastShowAllFree),
    }));
  }

  get visibleBroadcastCandidates() {
    return this.broadcastCandidates.filter((c) =>
      this.broadcastShowAllFree ? c.isFree : (c.isFree && c.teachesInClass)
    );
  }

  get selectedBroadcastCount(): number {
    return this.broadcastCandidates.filter((c) => c.selected).length;
  }

  toggleShowAllFree(): void {
    this.broadcastShowAllFree = !this.broadcastShowAllFree;
    this.broadcastCandidates.forEach((c) => {
      if (this.broadcastShowAllFree && c.isFree) c.selected = true;
      else if (!this.broadcastShowAllFree && !c.teachesInClass) c.selected = false;
    });
  }

  sendBroadcastNotice(): void {
    const targets = this.broadcastCandidates.filter((c) => c.selected).map((c) => c.teacher.name);
    if (!targets.length) {
      this.feedback.error('Select at least one free teacher — otherwise leave the period FREE.');
      return;
    }
    this.store.broadcastFreePeriod({
      classKey: this.broadcastClassKey,
      date: this.broadcastDate,
      period: Number(this.broadcastPeriod),
      subject: this.broadcastSubject,
      absentTeacher: this.broadcastAbsentTeacher,
      eligibleTeachers: targets,
      note: this.broadcastNote.trim(),
    });
    this.broadcastModalOpen = false;
    this.feedback.success(`Free-period notice sent to ${targets.length} free teacher(s)! First to accept gets it.`);
  }
}
