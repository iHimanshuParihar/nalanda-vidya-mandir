import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ChartConfiguration, ChartData } from 'chart.js';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ActivityItem, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-dashboard',
  standalone: false,
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.scss',
})
export class DashboardComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  firstName = 'Alex';
  isTeacher = false;
  assignedClasses: string[] = [];
  visibleActivities: ActivityItem[] = [];
  upcomingExamsScoped: any[] = [];
  avgAttendance = 0;
  feeTotals = { paid: 0, pending: 0, overdue: 0 };
  kpiCards: Array<{ title: string; value: string; meta: string; icon: string; tone: string; route: string }> = [];
  classSnapshots: Array<{ classKey: string; teacher: string; room: string; enrolled: number; capacity: number; pct: number }> = [];

  attendanceChartData: ChartData<'bar'> = { labels: [], datasets: [] };
  attendanceChartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
    scales: {
      x: { stacked: true, grid: { display: false } },
      y: { stacked: true, beginAtZero: true, grid: { color: '#eef2ec' } },
    },
  };

  feeChartData: ChartData<'doughnut'> = { labels: [], datasets: [] };
  feeChartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8 } } },
  };

  private sub?: Subscription;

  get greeting(): string {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  }

  get todayLabel(): string {
    return new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  constructor(
    private auth: AuthService,
    private store: SchoolStoreService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.auth.currentUser$.subscribe((user) => {
      this.firstName = user?.name.split(' ')[0] || 'Alex';
      this.isTeacher = user?.role === 'teacher';
      this.assignedClasses = this.auth.getTeacherAssignments();
      if (this.state) this.computeMetrics();
    });
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.computeMetrics();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  private computeMetrics(): void {
    const s = this.state;
    const user = this.auth.getCurrentUserSnapshot();
    const isT = user?.role === 'teacher';
    const teacher = isT ? this.store.getTeacherByEmailOrName(user?.email, user?.name) : undefined;
    const myClassKeys = new Set(this.store.getTeacherScopeClasses(user));
    this.assignedClasses = Array.from(myClassKeys);
    this.visibleActivities = this.store.getActivitiesForUser(user);

    const scopedClasses = isT ? s.classes.filter((c) => myClassKeys.has(c.classKey)) : s.classes;
    const scopedStudents = isT ? s.students.filter((st) => myClassKeys.has(st.class)) : s.students;
    const scopedAttendance = isT
      ? s.attendance.filter((a) => teacher?.homeroomClass === a.classKey || myClassKeys.has(a.classKey))
      : s.attendance;
    const scopedExams = isT
      ? s.exams.filter((e) =>
          e.classKey === teacher?.homeroomClass || e.subject.toLowerCase() === (teacher?.subject || '').toLowerCase()
        )
      : s.exams;
    this.upcomingExamsScoped = scopedExams.slice(0, 4);

    const activeStudents = scopedStudents.filter((x) => x.status === 'active').length;
    const activeTeachers = s.teachers.filter((x) => x.status === 'active').length;

    // Attendance grouped by last 5 unique dates
    const dates = Array.from(new Set(scopedAttendance.map((a) => a.date))).sort();
    const presentCounts: number[] = [];
    const lateCounts: number[] = [];
    const absentCounts: number[] = [];
    dates.forEach((d) => {
      const rows = scopedAttendance.filter((a) => a.date === d);
      presentCounts.push(rows.filter((r) => r.status === 'present').length);
      lateCounts.push(rows.filter((r) => r.status === 'late').length);
      absentCounts.push(rows.filter((r) => r.status === 'absent').length);
    });

    const totalAtt = scopedAttendance.length || 1;
    const presentAtt = scopedAttendance.reduce((sum, a) => {
      if (a.status === 'present' || a.status === 'late') return sum + 1;
      if (a.status === 'half-day') return sum + 0.5;
      return sum;
    }, 0);
    this.avgAttendance = scopedAttendance.length ? Math.round((presentAtt / totalAtt) * 100) : 0;

    this.attendanceChartData = {
      labels: dates.map((d) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })),
      datasets: [
        { label: 'Present', data: presentCounts, backgroundColor: '#1e3a6e', borderRadius: 6 },
        { label: 'Late', data: lateCounts, backgroundColor: '#d4a94e', borderRadius: 6 },
        { label: 'Absent', data: absentCounts, backgroundColor: '#c95c50', borderRadius: 6 },
      ],
    };

    // Fees (Admin only)
    const paid = s.fees.filter((f) => f.status === 'paid').reduce((sum, f) => sum + f.amount, 0);
    const pending = s.fees.filter((f) => f.status === 'pending').reduce((sum, f) => sum + f.amount, 0);
    const overdue = s.fees.filter((f) => f.status === 'overdue').reduce((sum, f) => sum + f.amount, 0);
    this.feeTotals = { paid, pending, overdue };

    this.feeChartData = {
      labels: ['Collected', 'Pending', 'Overdue'],
      datasets: [
        {
          data: [paid, pending, overdue],
          backgroundColor: ['#1e3a6e', '#d4a94e', '#c95c50'],
          borderWidth: 0,
        },
      ],
    };

    // KPI Cards
    const teacherNotices = s.notices.filter((n) => n.audience === 'All' || n.audience === 'Teachers');
    const allCards = [
      { title: 'Total Students', value: String(s.students.length), meta: `${activeStudents} active enrolled`, icon: 'users', tone: 'sage', route: 'students' },
      { title: 'Attendance Rate', value: `${this.avgAttendance}%`, meta: `Across last ${dates.length} school days`, icon: 'check-square', tone: 'blue', route: 'attendance' },
      { title: 'Faculty & Staff', value: String(s.teachers.length), meta: `${activeTeachers} active teaching`, icon: 'graduation', tone: 'violet', route: 'teachers' },
      { title: 'Fee Collected', value: `₹${(paid / 1000).toFixed(1)}k`, meta: `₹${((pending + overdue) / 1000).toFixed(1)}k outstanding`, icon: 'wallet', tone: 'amber', route: 'fees' },
    ];
    this.kpiCards = isT
      ? [
          { title: 'My Attendance Rate', value: `${this.avgAttendance}%`, meta: `${this.assignedClasses.join(', ') || 'No classes'}`, icon: 'check-square', tone: 'blue', route: 'attendance' },
          { title: 'My Students', value: String(scopedStudents.length), meta: `${activeStudents} active in your classes`, icon: 'users', tone: 'sage', route: 'attendance' },
          { title: 'My Exams', value: String(scopedExams.length), meta: `${scopedExams.filter((e) => e.status === 'upcoming').length} upcoming`, icon: 'award', tone: 'violet', route: 'exams' },
          { title: 'Teacher Notices', value: String(teacherNotices.length), meta: `${teacherNotices.filter((n) => n.pinned).length} pinned updates`, icon: 'megaphone', tone: 'amber', route: 'notices' },
        ]
      : allCards;

    this.classSnapshots = scopedClasses.slice(0, 5).map((c) => {
      const enrolled = s.students.filter((st) => st.class === c.classKey).length;
      const roleNote = isT
        ? c.classKey === teacher?.homeroomClass
          ? `Class Teacher · ${c.room}`
          : `Teaching ${teacher?.subject || ''} · ${c.room}`
        : `${c.teacher} · ${c.room}`;
      return {
        classKey: c.classKey,
        teacher: roleNote,
        room: c.room,
        enrolled,
        capacity: c.capacity,
        pct: Math.min(100, Math.round((enrolled / Math.max(1, c.capacity)) * 100)),
      };
    });
  }

  navigate(route: string): void {
    this.router.navigate([`/${route}`]);
  }
}
