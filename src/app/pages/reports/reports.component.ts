import { Component, OnDestroy, OnInit } from '@angular/core';
import { ChartConfiguration, ChartData } from 'chart.js';
import { Subscription } from 'rxjs';
import { FeedbackService } from '../../services/feedback.service';
import { SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-reports',
  standalone: false,
  templateUrl: './reports.component.html',
})
export class ReportsComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  classChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  marksChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  barOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { display: false } },
      y: { beginAtZero: true, max: 100, grid: { color: '#eef2ec' } },
    },
  };
  private sub?: Subscription;

  constructor(private store: SchoolStoreService, private feedback: FeedbackService) {}

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.buildCharts();
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  private buildCharts(): void {
    const classLabels = this.state.classes.map((c) => c.classKey);
    const classRates = classLabels.map((ck) => {
      const rows = this.state.attendance.filter((a) => a.classKey === ck);
      if (!rows.length) return 0;
      const present = rows.reduce((sum, r) => {
        if (r.status === 'present' || r.status === 'late') return sum + 1;
        if (r.status === 'half-day') return sum + 0.5;
        return sum;
      }, 0);
      return Math.round((present / rows.length) * 100);
    });
    this.classChartData = {
      labels: classLabels,
      datasets: [{ data: classRates, backgroundColor: '#1e3a6e', borderRadius: 8 }],
    };

    const subjects = Array.from(new Set(this.state.exams.map((e) => e.subject)));
    const subjectAvgs = subjects.map((subj) => {
      const examIds = new Set(this.state.exams.filter((e) => e.subject === subj).map((e) => e.id));
      const ms = this.state.marks.filter((m) => examIds.has(m.examId));
      if (!ms.length) return 0;
      return Math.round(ms.reduce((s, m) => s + m.marks, 0) / ms.length);
    });
    this.marksChartData = {
      labels: subjects,
      datasets: [{ data: subjectAvgs, backgroundColor: '#c9972c', borderRadius: 8 }],
    };
  }

  get avgScore(): number {
    if (!this.state.marks.length) return 0;
    return Math.round(this.state.marks.reduce((s, m) => s + m.marks, 0) / this.state.marks.length);
  }

  get collectedFees(): number {
    return this.state.fees.filter((f) => f.status === 'paid').reduce((s, f) => s + f.amount, 0);
  }

  exportStudents(): void {
    this.store.exportCSV('students-report.csv', ['Roll', 'Name', 'Class', 'Parent', 'Phone', 'Status'], this.state.students.map((s) => [s.rollNumber, s.name, s.class, s.parentName, s.parentPhone, s.status]));
    this.feedback.success('Students report exported');
  }

  exportAttendance(): void {
    this.store.exportCSV('attendance-report.csv', ['Date', 'Class', 'Student', 'Status', 'Remarks'], this.state.attendance.map((a) => [a.date, a.classKey, this.store.getStudentName(a.studentId), a.status, a.remarks]));
    this.feedback.success('Attendance report exported');
  }

  exportFees(): void {
    this.store.exportCSV('fees-report.csv', ['Invoice', 'Student', 'Category', 'Amount', 'Status', 'Paid Date'], this.state.fees.map((f) => [f.invoiceNo, this.store.getStudentName(f.studentId), f.category, f.amount, f.status, f.paidDate || '']));
    this.feedback.success('Fee ledger report exported');
  }

  exportTeachers(): void {
    this.store.exportCSV('faculty-report.csv', ['Name', 'Department', 'Subject', 'Salary', 'Status'], this.state.teachers.map((t) => [t.name, t.department, t.subject, t.salary, t.status]));
    this.feedback.success('Faculty report exported');
  }
}
