import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
import { RoleGuard } from './guards/role.guard';

const routes: Routes = [
  { path: 'login', loadChildren: () => import('./pages/login/login.module').then((m) => m.LoginModule) },
  { path: 'dashboard', canActivate: [AuthGuard], loadChildren: () => import('./pages/dashboard/dashboard.module').then((m) => m.DashboardModule) },
  { path: 'students', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/students/students.module').then((m) => m.StudentsModule) },
  { path: 'teachers', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/teachers/teachers.module').then((m) => m.TeachersModule) },
  { path: 'classes', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/classes/classes.module').then((m) => m.ClassesModule) },
  { path: 'attendance', canActivate: [AuthGuard], loadChildren: () => import('./pages/attendance/attendance.module').then((m) => m.AttendanceModule) },
  { path: 'exams', canActivate: [AuthGuard], loadChildren: () => import('./pages/exams/exams.module').then((m) => m.ExamsModule) },
  { path: 'timetable', canActivate: [AuthGuard], loadChildren: () => import('./pages/timetable/timetable.module').then((m) => m.TimetableModule) },
  { path: 'fees', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/fees/fees.module').then((m) => m.FeesModule) },
  { path: 'notices', canActivate: [AuthGuard], loadChildren: () => import('./pages/notices/notices.module').then((m) => m.NoticesModule) },
  { path: 'holidays', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/holidays/holidays.module').then((m) => m.HolidaysModule) },
  { path: 'transport', canActivate: [AuthGuard], loadChildren: () => import('./pages/transport/transport.module').then((m) => m.TransportModule) },
  { path: 'library', canActivate: [AuthGuard], loadChildren: () => import('./pages/library/library.module').then((m) => m.LibraryModule) },
  { path: 'reports', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/reports/reports.module').then((m) => m.ReportsModule) },
  { path: 'settings', canActivate: [AuthGuard, RoleGuard], data: { roles: ['admin'] }, loadChildren: () => import('./pages/settings/settings.module').then((m) => m.SettingsModule) },
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: '**', redirectTo: 'dashboard' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { useHash: true })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
