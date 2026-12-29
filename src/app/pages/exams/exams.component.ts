import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService, User } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { PrintService } from '../../services/print.service';
import { ExamRecord, MarksUnlockRequest, SchoolState, SchoolStoreService, StudentRecord, TeacherRecord } from '../../services/school-store.service';

interface GradeRow {
  student: StudentRecord;
  marks: number;
  remarks: string;
}

@Component({
  selector: 'app-exams',
  standalone: false,
  templateUrl: './exams.component.html',
})
export class ExamsComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  currentUser: User | null = null;
  currentTeacher?: TeacherRecord;
  isAdmin = true;
  activeView: 'gradebook' | 'promotions' = 'gradebook';
  selectedExamId = '';
  sectionFilter = '';
  gradeRows: GradeRow[] = [];

  // Promotion console state
  promoSourceGrade = 9;
  promoTargetGrade = 10;
  promoSectionSize = 30;
  promoShuffle = false;
  promoPreview: Array<{ classKey: string; students: StudentRecord[] }> = [];

  createOpen = false;
  unlockModalOpen = false;
  unlockReason = '';
  reportCardOpen = false;
  reportStudent: StudentRecord | null = null;
  form: FormGroup;
  private subs = new Subscription();

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private fb: FormBuilder,
    private feedback: FeedbackService,
    private printSvc: PrintService
  ) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      term: ['Term 2', Validators.required],
      grade: [10, Validators.required],
      subject: ['Mathematics', Validators.required],
      date: [new Date().toISOString().split('T')[0], Validators.required],
      maxMarks: [100, [Validators.required, Validators.min(10)]],
      passingMarks: [35, [Validators.required, Validators.min(1)]],
    });
  }

  ngOnInit(): void {
    this.subs.add(
      this.auth.currentUser$.subscribe((user) => {
        this.currentUser = user;
        this.isAdmin = !user || user.role === 'admin';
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
        if (!this.selectedExamId && st.exams.length) {
          this.selectExam(st.exams[0].id);
        } else if (this.selectedExamId) {
          this.buildGradeRows();
        }
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  get isTeacherSubjectMatch(): boolean {
    const exam = this.selectedExam;
    if (!exam || !this.currentTeacher) return false;
    return exam.subject.toLowerCase() === this.currentTeacher.subject.toLowerCase();
  }

  get isSelectedExamLockedForTeacher(): boolean {
    return !this.isAdmin && this.isTeacherSubjectMatch && Boolean(this.selectedExam?.marksLocked);
  }

  get pendingUnlockForSelectedExam(): MarksUnlockRequest | undefined {
    const exam = this.selectedExam;
    if (!exam) return undefined;
    return this.state.marksUnlockRequests.find((r) => r.examId === exam.id && r.status === 'pending');
  }

  get pendingUnlockRequests(): MarksUnlockRequest[] {
    return this.state.marksUnlockRequests.filter((r) => r.status === 'pending');
  }

  get canEditSelectedExamMarks(): boolean {
    if (this.isAdmin) return true;
    return this.isTeacherSubjectMatch && !this.selectedExam?.marksLocked;
  }

  openUnlockRequestModal(): void {
    this.unlockReason = '';
    this.unlockModalOpen = true;
  }

  submitUnlockRequest(): void {
    const exam = this.selectedExam;
    if (!exam || !this.currentTeacher) return;
    this.store.requestMarksUnlock(exam.id, this.currentTeacher.name, this.unlockReason);
    this.unlockModalOpen = false;
    this.feedback.success('Approval request sent to Admin');
  }

  respondUnlock(req: MarksUnlockRequest, decision: 'approved' | 'rejected'): void {
    this.store.respondMarksUnlock(req.id, decision);
    this.feedback.success(
      decision === 'approved'
        ? `Approved & unlocked "${req.examTitle}" for ${req.requestedBy}`
        : `Rejected edit request from ${req.requestedBy}`
    );
  }

  toggleExamLock(exam: ExamRecord): void {
    if (!this.isAdmin) return;
    this.store.setExamMarksLock(exam.id, !exam.marksLocked);
    this.feedback.success(exam.marksLocked ? 'Exam unlocked for editing' : 'Exam marks locked');
  }

  printExamSchedule(): void {
    this.printSvc.printExamSchedule(this.state.profile, this.state.exams);
  }

  get availableGrades(): number[] {
    const nums = new Set<number>();
    this.state.classes.forEach((c) => {
      const m = c.classKey.match(/\d+/);
      if (m) nums.add(Number(m[0]));
    });
    return Array.from(nums).sort((a, b) => a - b);
  }

  get annualExamsForSourceGrade(): ExamRecord[] {
    return this.state.exams.filter((e) => {
      const m = e.classKey.match(/\d+/);
      return m && Number(m[0]) === Number(this.promoSourceGrade) && e.term === 'Annual';
    });
  }

  get isFinalExamOverForGrade(): boolean {
    const finals = this.annualExamsForSourceGrade;
    return finals.length > 0 && finals.every((e) => e.status === 'completed');
  }

  get promoCandidates(): Array<{ student: StudentRecord; avgPct: number; passed: boolean }> {
    const finals = this.annualExamsForSourceGrade;
    const finalIds = new Set(finals.map((e) => e.id));
    const students = this.state.students.filter((st) => {
      const m = st.class.match(/\d+/);
      return m && Number(m[0]) === Number(this.promoSourceGrade) && st.status === 'active';
    });
    return students.map((student) => {
      const ms = this.state.marks.filter((m) => m.studentId === student.id && finalIds.has(m.examId));
      if (!ms.length) return { student, avgPct: 0, passed: false };
      const avgPct = Math.round(
        ms.reduce((sum, m) => {
          const ex = finals.find((e) => e.id === m.examId);
          return sum + (ex ? (m.marks / ex.maxMarks) * 100 : m.marks);
        }, 0) / ms.length
      );
      return { student, avgPct, passed: avgPct >= 35 };
    });
  }

  get passedPromoCount(): number {
    return this.promoCandidates.filter((c) => c.passed).length;
  }

  onPromoGradeChange(): void {
    this.promoTargetGrade = Number(this.promoSourceGrade) + 1;
    this.promoPreview = [];
  }

  markExamCompleted(exam: ExamRecord): void {
    if (!this.isAdmin) return;
    this.store.updateExam(exam.id, { status: 'completed' });
    this.feedback.success(`Marked "${exam.title}" as completed`);
  }

  buildPromoPreview(): void {
    if (!this.isFinalExamOverForGrade) {
      this.feedback.error('Complete all Annual Final Exams for this grade before promoting students.');
      return;
    }
    const pool = this.promoCandidates.filter((c) => c.passed).map((c) => c.student);
    if (!pool.length) {
      this.promoPreview = [];
      this.feedback.info('No passed students found with recorded Annual exam marks.');
      return;
    }

    const ordered = [...pool];
    if (this.promoShuffle) {
      for (let i = ordered.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
      }
    } else {
      ordered.sort((a, b) => a.name.localeCompare(b.name));
    }

    const size = Math.max(1, Number(this.promoSectionSize) || 30);
    const groups: Array<{ classKey: string; students: StudentRecord[] }> = [];
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let i = 0; i < ordered.length; i += size) {
      const idx = Math.floor(i / size);
      const sec = letters[idx] || String(idx + 1);
      const classKey = this.promoTargetGrade > 12 ? 'Graduated' : `Class ${this.promoTargetGrade}${sec}`;
      groups.push({ classKey, students: ordered.slice(i, i + size) });
    }
    this.promoPreview = groups;
  }

  confirmPromotion(): void {
    if (!this.isAdmin || !this.isFinalExamOverForGrade || !this.promoPreview.length) return;
    const assignments: Array<{ studentId: string; newClassKey: string; newRoll: string }> = [];
    this.promoPreview.forEach((grp) => {
      const prefix = grp.classKey === 'Graduated' ? 'ALM' : grp.classKey.replace('Class ', '');
      grp.students.forEach((st, i) => {
        assignments.push({
          studentId: st.id,
          newClassKey: grp.classKey,
          newRoll: `${prefix}-${String(i + 1).padStart(2, '0')}`,
        });
      });
    });
    const res = this.store.promoteStudentsBatch(this.promoTargetGrade, assignments);
    this.promoPreview = [];
    this.feedback.success(
      `Promoted ${res.promoted} passed students to Grade ${this.promoTargetGrade}${res.newClassesCreated.length ? ' (created ' + res.newClassesCreated.join(', ') + ')' : ''}!`
    );
  }

  examGradeNumber(exam: ExamRecord): number {
    if (exam.grade) return Number(exam.grade);
    const m = exam.classKey.match(/\d+/);
    return m ? Number(m[0]) : 10;
  }

  get visibleExams(): ExamRecord[] {
    if (this.isAdmin || !this.currentTeacher) return this.state.exams;
    const homeroomMatch = (this.currentTeacher.homeroomClass || '').match(/\d+/);
    const homeroomGrade = homeroomMatch ? Number(homeroomMatch[0]) : -1;
    const subj = this.currentTeacher.subject.toLowerCase();
    return this.state.exams.filter(
      (e) => this.examGradeNumber(e) === homeroomGrade || e.subject.toLowerCase() === subj
    );
  }

  get gradeSections(): string[] {
    const exam = this.selectedExam;
    if (!exam) return [];
    const g = this.examGradeNumber(exam);
    return this.state.classes
      .filter((c) => {
        const m = c.classKey.match(/\d+/);
        return m && Number(m[0]) === g;
      })
      .map((c) => c.classKey);
  }

  get filteredGradeRows(): GradeRow[] {
    if (!this.sectionFilter) return this.gradeRows;
    return this.gradeRows.filter((r) => r.student.class === this.sectionFilter);
  }

  get selectedExam(): ExamRecord | undefined {
    return this.visibleExams.find((e) => e.id === this.selectedExamId) || this.visibleExams[0];
  }

  get completedCount(): number { return this.visibleExams.filter((e) => e.status === 'completed').length; }
  get upcomingCount(): number { return this.visibleExams.filter((e) => e.status === 'upcoming').length; }

  get overallAverage(): number {
    const ids = new Set(this.visibleExams.map((e) => e.id));
    const list = this.state.marks.filter((m) => ids.has(m.examId));
    if (!list.length) return 0;
    const sum = list.reduce((acc, m) => acc + m.marks, 0);
    return Math.round(sum / list.length);
  }

  get currentClassAvg(): number {
    if (!this.gradeRows.length) return 0;
    const sum = this.gradeRows.reduce((acc, r) => acc + (Number(r.marks) || 0), 0);
    return Math.round(sum / this.gradeRows.length);
  }

  get topScorer(): string {
    if (!this.gradeRows.length) return '—';
    const sorted = [...this.gradeRows].sort((a, b) => (Number(b.marks) || 0) - (Number(a.marks) || 0));
    return `${sorted[0].student.name} (${sorted[0].marks}%)`;
  }

  selectExam(id: string): void {
    this.selectedExamId = id;
    this.sectionFilter = '';
    this.buildGradeRows();
  }

  private buildGradeRows(): void {
    const exam = this.selectedExam;
    if (!exam) {
      this.gradeRows = [];
      return;
    }
    const g = this.examGradeNumber(exam);
    const students = this.state.students
      .filter((s) => {
        const m = s.class.match(/\d+/);
        return m && Number(m[0]) === g;
      })
      .sort((a, b) => a.class.localeCompare(b.class) || a.rollNumber.localeCompare(b.rollNumber));
    this.gradeRows = students.map((student) => {
      const existing = this.state.marks.find((m) => m.examId === exam.id && m.studentId === student.id);
      return { student, marks: existing ? existing.marks : 0, remarks: existing?.remarks || '' };
    });
  }

  gradeInfo(marks: number, maxMarks = 100) {
    const pct = maxMarks > 0 ? Math.round((marks / maxMarks) * 100) : 0;
    return this.store.computeGrade(pct);
  }

  saveGrades(): void {
    const exam = this.selectedExam;
    if (!exam || !this.canEditSelectedExamMarks) return;
    const savedBy = this.currentUser?.name || 'Admin';
    const lockAfterSave = !this.isAdmin;
    this.store.saveMarks(
      exam.id,
      this.gradeRows.map((r) => ({
        studentId: r.student.id,
        marks: Math.max(0, Math.min(exam.maxMarks, Number(r.marks) || 0)),
        remarks: r.remarks,
      })),
      savedBy,
      lockAfterSave
    );
    this.feedback.success(
      lockAfterSave
        ? `Marks saved & locked for ${exam.title}. Future edits require Admin approval.`
        : `Grades saved for ${exam.title}`
    );
  }

  createExam(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.value;
    const g = Number(v.grade);
    const created = this.store.addExam({
      title: v.title,
      term: v.term,
      grade: g,
      classKey: `Grade ${g}`,
      subject: v.subject,
      date: v.date,
      maxMarks: v.maxMarks,
      passingMarks: v.passingMarks,
      status: 'upcoming',
    });
    this.createOpen = false;
    this.selectExam(created.id);
    this.feedback.success(`Grade ${g} exam scheduled across all sections`);
  }

  deleteExam(ex: ExamRecord): void {
    if (window.confirm(`Delete "${ex.title}" and its saved marks?`)) {
      this.store.deleteExam(ex.id);
      if (this.selectedExamId === ex.id) {
        this.selectedExamId = this.state.exams[0]?.id || '';
      }
      this.feedback.success('Exam deleted');
    }
  }

  openReportCard(student: StudentRecord): void {
    this.reportStudent = student;
    this.reportCardOpen = true;
  }

  getStudentMarks(studentId: string) {
    return this.state.marks
      .filter((m) => m.studentId === studentId)
      .map((m) => {
        const exam = this.state.exams.find((e) => e.id === m.examId);
        const pct = exam ? Math.round((m.marks / exam.maxMarks) * 100) : m.marks;
        return { exam, marks: m.marks, pct, grade: this.store.computeGrade(pct), remarks: m.remarks };
      });
  }

  getStudentGPA(studentId: string): string {
    const list = this.getStudentMarks(studentId);
    if (!list.length) return '0.00';
    const avg = list.reduce((s, r) => s + r.grade.gpa, 0) / list.length;
    return avg.toFixed(2);
  }

  getAttendanceRate(studentId: string): number {
    return this.store.getStudentAttendanceRate(studentId);
  }

  getStudentOverallPct(studentId: string): number {
    const list = this.getStudentMarks(studentId);
    if (!list.length) return 0;
    return Math.round(list.reduce((s, r) => s + r.pct, 0) / list.length);
  }

  getStudentResultLabel(studentId: string): string {
    const pct = this.getStudentOverallPct(studentId);
    if (!this.getStudentMarks(studentId).length) return 'Pending';
    if (pct >= 85) return 'Pass with Distinction';
    if (pct >= 60) return 'First Class Pass';
    if (pct >= 35) return 'Pass';
    return 'Needs Improvement';
  }

  printReport(): void {
    const student = this.reportStudent;
    if (!student) return;

    const p = this.state.profile;
    const rows = this.getStudentMarks(student.id);
    const overallPct = this.getStudentOverallPct(student.id);
    const gpa = this.getStudentGPA(student.id);
    const att = this.getAttendanceRate(student.id);
    const resultLabel = this.getStudentResultLabel(student.id);
    const totalObtained = rows.reduce((s, r) => s + r.marks, 0);
    const totalMax = rows.reduce((s, r) => s + (r.exam?.maxMarks || 100), 0);
    const issuedOn = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

    const tableRows = rows.length
      ? rows
          .map(
            (r) => `
        <tr>
          <td><strong>${esc(r.exam?.subject || 'Subject')}</strong><div class="sub">${esc(r.exam?.title || 'Assessment')}</div></td>
          <td class="num">${esc(r.exam?.maxMarks || 100)}</td>
          <td class="num"><strong>${esc(r.marks)}</strong></td>
          <td class="num">${esc(r.pct)}%</td>
          <td class="center"><span class="grade g-${esc(r.grade.tone)}">${esc(r.grade.letter)}</span></td>
          <td class="center">${r.pct >= (r.exam?.passingMarks || 35) ? 'Pass' : 'Fail'}</td>
          <td>${esc(r.remarks || '—')}</td>
        </tr>`
          )
          .join('')
      : `<tr><td colspan="7" class="empty">No graded assessments recorded yet.</td></tr>`;

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Report Card - ${esc(student.name)}</title>
  <style>
    @page { size: A4 portrait; margin: 14mm; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, sans-serif; color: #1b2b22; background: #fff; font-size: 12.5px; line-height: 1.45; }
    .sheet { border: 2px solid #21513b; border-radius: 12px; padding: 24px 26px; }
    .header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 16px; border-bottom: 2px solid #e3e8e0; }
    .brand { display: flex; align-items: center; gap: 14px; }
    .crest { width: 52px; height: 52px; border-radius: 14px; background: #21513b; color: #d9f0c2; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .brand h1 { margin: 0; font-size: 22px; color: #183d2c; letter-spacing: -0.02em; }
    .brand p { margin: 2px 0 0; font-size: 11px; color: #5c6b61; }
    .doc-tag { text-align: right; }
    .doc-tag span { display: inline-block; padding: 4px 12px; border-radius: 999px; background: #e8f1e6; color: #21513b; font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; }
    .doc-tag strong { display: block; font-size: 14px; margin-top: 6px; color: #1b2b22; }
    .doc-tag small { font-size: 11px; color: #6c7a71; }
    .student-box { margin-top: 18px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 16px; background: #f6f8f5; border: 1px solid #e3e8e0; border-radius: 10px; padding: 14px 16px; }
    .field small { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #6c7a71; font-weight: 700; margin-bottom: 2px; }
    .field strong { font-size: 12.5px; color: #1b2b22; }
    .summary { margin-top: 16px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
    .sum-card { border: 1px solid #dde4da; border-radius: 10px; padding: 10px 12px; text-align: center; }
    .sum-card.highlight { background: #21513b; border-color: #21513b; color: #fff; }
    .sum-card small { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.06em; color: #6c7a71; font-weight: 700; }
    .sum-card.highlight small { color: #d5ecc0; }
    .sum-card strong { display: block; font-size: 18px; margin-top: 3px; }
    .sec-title { margin: 20px 0 8px; font-size: 11px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; color: #21513b; }
    table { width: 100%; border-collapse: collapse; border: 1px solid #dde4da; border-radius: 8px; overflow: hidden; }
    thead th { background: #eef2ec; color: #405246; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; padding: 9px 10px; border-bottom: 1px solid #d5ddd2; text-align: left; }
    tbody td { padding: 9px 10px; border-bottom: 1px solid #ebefe9; font-size: 12px; vertical-align: middle; }
    tbody tr:last-child td { border-bottom: none; }
    .sub { font-size: 10.5px; color: #6e7d73; margin-top: 1px; }
    .num { text-align: right; width: 70px; }
    .center { text-align: center; width: 66px; }
    .empty { text-align: center; color: #6e7d73; padding: 20px; }
    .tfoot td { background: #f6f8f5; font-weight: 700; border-top: 1.5px solid #cfd8cc; }
    .grade { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: 11px; font-weight: 800; }
    .g-sage { background: #e5f1e2; color: #1d5139; }
    .g-blue { background: #e5effa; color: #24588f; }
    .g-amber { background: #fcf1db; color: #9c6210; }
    .g-rose { background: #fbeae8; color: #a83c32; }
    .scale { margin-top: 14px; padding: 10px 14px; border-radius: 8px; background: #f6f8f5; border: 1px solid #e3e8e0; font-size: 10.5px; color: #526257; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; }
    .sigs { margin-top: 38px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; text-align: center; }
    .sig-line { border-top: 1px solid #8a998f; padding-top: 6px; font-size: 11px; font-weight: 600; color: #4a5a50; }
    .foot { margin-top: 22px; padding-top: 10px; border-top: 1px dashed #d5ddd2; display: flex; justify-content: space-between; font-size: 10px; color: #75847a; }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div class="brand">
        <div class="crest">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/></svg>
        </div>
        <div>
          <h1>${esc(p.name)}</h1>
          <p>${esc(p.address)}</p>
          <p>${esc(p.email)} · ${esc(p.phone)} · Code: ${esc(p.code)}</p>
        </div>
      </div>
      <div class="doc-tag">
        <span>Official Report Card</span>
        <strong>${esc(p.academicYear)}</strong>
        <small>${esc(p.term)} Progress Transcript</small>
      </div>
    </div>

    <div class="student-box">
      <div class="field"><small>Student Name</small><strong>${esc(student.name)}</strong></div>
      <div class="field"><small>Class &amp; Section</small><strong>${esc(student.class)}</strong></div>
      <div class="field"><small>Roll Number</small><strong>${esc(student.rollNumber)}</strong></div>
      <div class="field"><small>Date of Birth</small><strong>${esc(student.dateOfBirth)}</strong></div>
      <div class="field"><small>Guardian Name</small><strong>${esc(student.parentName)}</strong></div>
      <div class="field"><small>Guardian Phone</small><strong>${esc(student.parentPhone)}</strong></div>
    </div>

    <div class="summary">
      <div class="sum-card highlight"><small>Overall Score</small><strong>${overallPct}%</strong></div>
      <div class="sum-card"><small>Cumulative GPA</small><strong>${gpa} / 4.00</strong></div>
      <div class="sum-card"><small>Attendance</small><strong>${att}%</strong></div>
      <div class="sum-card"><small>Final Standing</small><strong style="font-size:13px;margin-top:6px">${esc(resultLabel)}</strong></div>
    </div>

    <div class="sec-title">Academic Performance Summary</div>
    <table>
      <thead>
        <tr>
          <th>Subject &amp; Assessment</th>
          <th class="num">Max</th>
          <th class="num">Obtained</th>
          <th class="num">Percent</th>
          <th class="center">Grade</th>
          <th class="center">Status</th>
          <th>Teacher Remarks</th>
        </tr>
      </thead>
      <tbody>
        ${tableRows}
        ${rows.length ? `<tr class="tfoot"><td>Total Aggregate</td><td class="num">${totalMax}</td><td class="num">${totalObtained}</td><td class="num">${totalMax ? Math.round((totalObtained / totalMax) * 100) : 0}%</td><td class="center">${esc(this.store.computeGrade(overallPct).letter)}</td><td class="center">${overallPct >= 35 ? 'Pass' : 'Fail'}</td><td>${esc(resultLabel)}</td></tr>` : ''}
      </tbody>
    </table>

    <div class="scale">
      <strong>Grading Scale:</strong>
      <span>A+ (90–100%)</span>
      <span>A (80–89%)</span>
      <span>B+ (70–79%)</span>
      <span>B (60–69%)</span>
      <span>C (50–59%)</span>
      <span>D (35–49%)</span>
      <span>F (&lt;35%)</span>
    </div>

    <div class="sigs">
      <div class="sig-line">Class Teacher</div>
      <div class="sig-line">Parent / Guardian</div>
      <div class="sig-line">Principal (${esc(p.principal)})</div>
    </div>

    <div class="foot">
      <span>Issued on: ${issuedOn}</span>
      <span>Document ID: RC-${esc(student.rollNumber)}-${esc(p.code)}</span>
      <span>Generated by Northstar Campus</span>
    </div>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1200);
    }, 250);
  }

  exportCSV(): void {
    const exam = this.selectedExam;
    if (!exam) return;
    this.store.exportCSV(
      `grades-${exam.classKey}-${exam.subject}.csv`.replace(/\s+/g, '-').toLowerCase(),
      ['Roll No', 'Student', 'Class', 'Marks', 'Max Marks', 'Grade', 'Remarks'],
      this.gradeRows.map((r) => [r.student.rollNumber, r.student.name, exam.classKey, r.marks, exam.maxMarks, this.gradeInfo(r.marks, exam.maxMarks).letter, r.remarks])
    );
    this.feedback.success('Grade sheet exported to CSV');
  }
}
