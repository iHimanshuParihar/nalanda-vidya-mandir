import { Component, HostListener, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { AuthService, User } from './services/auth.service';
import { ActivityItem, MarksUnlockRequest, SchoolProfile, SchoolStoreService, SubstitutionRequest } from './services/school-store.service';
import { FeedbackService } from './services/feedback.service';

interface NavGroup {
  label: string;
  items: Array<{ label: string; route: string; icon: string; roles?: string[]; badge?: number }>;
}

interface SearchHit {
  label: string;
  meta: string;
  route: string;
  icon: string;
  type: string;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  standalone: false,
  styleUrl: './app.component.scss',
})
export class AppComponent implements OnInit, OnDestroy {
  readonly title = 'Northstar Campus';
  isCollapsed = false;
  mobileMenuOpen = false;
  selectedMenuItem = 'dashboard';
  currentUser: User | null = null;
  schoolProfile: SchoolProfile = {
    name: 'Northstar Academy',
    code: 'NS-2026-PNQ',
    academicYear: '2026–27',
    term: 'Term 2',
    email: 'admin@northstar.school',
    phone: '',
    website: '',
    principal: '',
    address: '',
    established: '2008',
  };
  activities: ActivityItem[] = [];
  incomingSubRequests: SubstitutionRequest[] = [];
  pendingMarksUnlocks: MarksUnlockRequest[] = [];
  unreadCount = 0;
  navGroups: NavGroup[] = [];
  searchResults: SearchHit[] = [];
  isLoginRoute = false;
  searchTerm = '';
  searchOpen = false;
  notifOpen = false;
  profileOpen = false;

  private subs = new Subscription();

  constructor(
    private router: Router,
    private auth: AuthService,
    private store: SchoolStoreService,
    private feedback: FeedbackService
  ) {}

  get pageTitle(): string {
    const map: Record<string, string> = {
      dashboard: 'Overview',
      students: 'Students',
      teachers: 'Teachers & Staff',
      classes: 'Classes & Sections',
      attendance: 'Attendance Register',
      exams: 'Exams & Grades',
      timetable: 'Timetable',
      fees: 'Fees & Billing',
      notices: 'Notices & Events',
      holidays: 'Holiday Calendar',
      transport: 'Transport & Bus Routes',
      library: 'Library Desk',
      reports: 'Reports & Analytics',
      settings: 'Settings',
    };
    return map[this.selectedMenuItem] || 'Overview';
  }

  private rebuildNav(): void {
    const role = this.currentUser?.role || 'admin';
    this.activities = this.store.getActivitiesForUser(this.currentUser);
    const teacherName = this.currentUser?.role === 'teacher'
      ? this.store.getTeacherByEmailOrName(this.currentUser.email, this.currentUser.name)?.name
      : undefined;
    this.incomingSubRequests = this.store.snapshot.substitutions.filter(
      (r) => !teacherName ? r.status === 'pending' : this.store.isSubVisibleToTeacher(r, teacherName)
    );
    this.pendingMarksUnlocks = role === 'admin'
      ? this.store.snapshot.marksUnlockRequests.filter((r) => r.status === 'pending')
      : [];
    this.unreadCount =
      this.activities.filter((a) => !a.read).length +
      this.incomingSubRequests.length +
      this.pendingMarksUnlocks.length;
    const overdueCount = this.store.snapshot.fees.filter((f) => f.status === 'overdue').length;
    const pinnedCount = this.store.snapshot.notices.filter((n) => n.pinned).length;

    const groups: NavGroup[] = [
      {
        label: 'WORKSPACE',
        items: [
          { label: 'Overview', route: 'dashboard', icon: 'dashboard' },
          { label: 'Students', route: 'students', icon: 'users', roles: ['admin'] },
          { label: 'Teachers & Staff', route: 'teachers', icon: 'graduation', roles: ['admin'] },
          { label: 'Classes', route: 'classes', icon: 'book', roles: ['admin'] },
          { label: 'Attendance Register', route: 'attendance', icon: 'check-square' },
        ],
      },
      {
        label: 'ACADEMICS & CAMPUS',
        items: [
          { label: 'Exams & Grades', route: 'exams', icon: 'award' },
          { label: 'Timetable', route: 'timetable', icon: 'clock' },
          { label: 'Fees & Billing', route: 'fees', icon: 'wallet', roles: ['admin'], badge: overdueCount || undefined },
          { label: 'Notices & Events', route: 'notices', icon: 'megaphone', badge: pinnedCount || undefined },
          { label: 'Holiday Calendar', route: 'holidays', icon: 'calendar', roles: ['admin'] },
          { label: 'Transport & Buses', route: 'transport', icon: 'bus' },
          { label: 'Library Desk', route: 'library', icon: 'library' },
        ],
      },
      {
        label: 'SYSTEM',
        items: [
          { label: 'Reports & Analytics', route: 'reports', icon: 'chart', roles: ['admin'] },
          { label: 'Settings', route: 'settings', icon: 'settings', roles: ['admin'] },
        ],
      },
    ];

    this.navGroups = groups
      .map((g) => ({
        label: g.label,
        items: g.items.filter((i) => !i.roles || i.roles.includes(role)),
      }))
      .filter((g) => g.items.length > 0);
  }

  updateSearch(): void {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) {
      this.searchResults = [];
      return;
    }
    const s = this.store.snapshot;
    const isTeacher = this.currentUser?.role === 'teacher';
    const myClasses = new Set(this.store.getTeacherScopeClasses(this.currentUser));
    const hits: SearchHit[] = [];

    s.students
      .filter((x) => (!isTeacher || myClasses.has(x.class)) && (x.name.toLowerCase().includes(q) || x.rollNumber.toLowerCase().includes(q) || x.class.toLowerCase().includes(q)))
      .slice(0, 4)
      .forEach((x) => hits.push({ label: x.name, meta: `${x.class} · Roll ${x.rollNumber}`, route: isTeacher ? '/attendance' : '/students', icon: 'users', type: 'Student' }));

    if (!isTeacher) {
      s.teachers
        .filter((x) => x.name.toLowerCase().includes(q) || x.subject.toLowerCase().includes(q))
        .slice(0, 3)
        .forEach((x) => hits.push({ label: x.name, meta: `${x.subject} · ${x.department}`, route: '/teachers', icon: 'graduation', type: 'Faculty' }));
    }

    s.classes
      .filter((x) => (!isTeacher || myClasses.has(x.classKey)) && (x.classKey.toLowerCase().includes(q) || x.room.toLowerCase().includes(q)))
      .slice(0, 2)
      .forEach((x) => hits.push({ label: x.classKey, meta: `${x.teacher} · ${x.room}`, route: isTeacher ? '/timetable' : '/classes', icon: 'book', type: 'Class' }));

    s.notices
      .filter((x) => (!isTeacher || x.audience === 'All' || x.audience === 'Teachers') && x.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((x) => hits.push({ label: x.title, meta: `${x.category} · ${x.audience}`, route: '/notices', icon: 'megaphone', type: 'Notice' }));

    this.searchResults = hits;
  }

  trackByLabel(_i: number, obj: { label: string }): string {
    return obj.label;
  }

  @HostListener('document:click', ['$event'])
  onDocClick(ev: MouseEvent): void {
    const target = ev.target as HTMLElement;
    if (!target.closest('.ns-profile-wrap')) this.profileOpen = false;
    if (!target.closest('.ns-notif-wrap')) this.notifOpen = false;
    if (!target.closest('.ns-search-wrap')) this.searchOpen = false;
  }

  ngOnInit(): void {
    this.subs.add(
      this.auth.getCurrentUser().subscribe((user) => {
        this.currentUser = user;
        this.rebuildNav();
      })
    );
    this.subs.add(
      this.store.state$.subscribe((st) => {
        this.schoolProfile = st.profile;
        this.rebuildNav();
        if (this.searchTerm.trim()) {
          this.updateSearch();
        }
      })
    );
    this.syncRoute(this.router.url);
    this.subs.add(
      this.router.events
        .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
        .subscribe((event) => {
          this.currentUser = this.auth.getCurrentUserSnapshot();
          this.rebuildNav();
          this.syncRoute(event.urlAfterRedirects);
          this.mobileMenuOpen = false;
          this.profileOpen = false;
          this.notifOpen = false;
          this.searchOpen = false;
        })
    );
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  private syncRoute(url: string): void {
    const cleanUrl = url.startsWith('#') ? url.slice(1) : url;
    this.isLoginRoute = cleanUrl.startsWith('/login');
    this.selectedMenuItem = cleanUrl.split('/')[1]?.split('?')[0] || 'dashboard';
  }

  toggleSidebar(): void {
    if (window.innerWidth <= 900) {
      this.mobileMenuOpen = !this.mobileMenuOpen;
    } else {
      this.isCollapsed = !this.isCollapsed;
    }
  }

  markAllRead(): void {
    this.store.markAllActivitiesRead();
  }

  respondSub(req: SubstitutionRequest, decision: 'accepted' | 'rejected'): void {
    const teacherName = this.currentUser?.role === 'teacher'
      ? this.store.getTeacherByEmailOrName(this.currentUser.email, this.currentUser.name)?.name || this.currentUser.name
      : undefined;
    this.store.respondSubstitution(req.id, decision, teacherName);
    const isBorrow = (req.requestType || 'cover') === 'borrow';
    const isBroadcast = req.requestType === 'broadcast';
    this.feedback.success(
      decision === 'accepted'
        ? isBroadcast
          ? `Claimed ${req.classKey} P${req.period} (${req.subject}) — period assigned to you!`
          : isBorrow
            ? `Lent ${req.classKey} P${req.period} (${req.subject}) to ${req.fromTeacher} for portion completion!`
            : `Accepted ${req.classKey} P${req.period} (${req.subject}) — you can now take attendance!`
        : isBroadcast
          ? `Declined free period offer for ${req.classKey} P${req.period}`
          : isBorrow
            ? `Declined portion request from ${req.fromTeacher}`
            : `Rejected cover request from ${req.fromTeacher}`
    );
  }

  respondUnlock(req: MarksUnlockRequest, decision: 'approved' | 'rejected'): void {
    this.store.respondMarksUnlock(req.id, decision);
    this.feedback.success(
      decision === 'approved'
        ? `Unlocked "${req.examTitle}" for ${req.requestedBy}`
        : `Rejected marks unlock request from ${req.requestedBy}`
    );
  }

  goToSearch(hit: SearchHit): void {
    this.searchTerm = '';
    this.searchResults = [];
    this.searchOpen = false;
    this.router.navigateByUrl(hit.route);
  }

  switchDemoRole(email: string): void {
    this.auth.login({ email, password: 'password' }).subscribe((user) => {
      this.currentUser = user;
      this.rebuildNav();
      this.profileOpen = false;
      this.router.navigateByUrl('/attendance');
    });
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.currentUser = null;
      this.profileOpen = false;
      this.router.navigateByUrl('/login');
    });
  }
}
