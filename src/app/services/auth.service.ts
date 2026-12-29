import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, delay, of, throwError } from 'rxjs';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'teacher' | 'staff';
  avatar?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly storageKey = 'school-admin-user';
  private readonly accounts: Array<{ user: User; password: string }> = [
    { user: { id: '1', name: 'Alex Morgan', email: 'admin@school.com', role: 'admin' }, password: 'password' },
    { user: { id: 't2', name: 'Sarah Chen', email: 'teacher@school.com', role: 'teacher' }, password: 'password' },
    { user: { id: 't1', name: 'Dr. Arvind Smith', email: 'arvind.smith@northstar.edu', role: 'teacher' }, password: 'password' },
    { user: { id: 't3', name: 'Prof. Rajesh Patel', email: 'rajesh.patel@northstar.edu', role: 'teacher' }, password: 'password' },
  ];
  private currentUser: User | null = null;
  private userSubject = new BehaviorSubject<User | null>(this.restoreUser());
  readonly currentUser$ = this.userSubject.asObservable();
  private readonly assignmentKey = 'school-admin-assignments';

  getTeacherAccounts(): User[] {
    return this.accounts.filter((a) => a.user.role === 'teacher').map((a) => a.user);
  }

  getTeacherAssignments(): string[] {
    try {
      const saved = this.storage()?.getItem(this.assignmentKey);
      return saved ? (JSON.parse(saved) as string[]) : ['Class 10A'];
    } catch {
      return ['Class 10A'];
    }
  }

  assignTeacherClasses(classes: string[]): void {
    this.storage()?.setItem(this.assignmentKey, JSON.stringify(classes));
  }

  login(credentials: LoginCredentials): Observable<User> {
    const account = this.accounts.find(
      (entry) =>
        entry.user.email.toLowerCase() === credentials.email.trim().toLowerCase() &&
        entry.password === credentials.password
    );
    if (!account) {
      return throwError(() => new Error('Email or password is incorrect')).pipe(delay(250));
    }

    this.currentUser = account.user;
    this.userSubject.next(account.user);
    this.storage()?.setItem(this.storageKey, JSON.stringify(account.user));
    this.storage()?.setItem('token', `demo-${account.user.id}`);
    return of(account.user).pipe(delay(200));
  }

  logout(): Observable<boolean> {
    this.currentUser = null;
    this.userSubject.next(null);
    this.storage()?.removeItem(this.storageKey);
    this.storage()?.removeItem('token');
    this.storage()?.removeItem('user');
    return of(true);
  }

  getCurrentUser(): Observable<User | null> {
    if (!this.currentUser) this.currentUser = this.restoreUser();
    return of(this.currentUser);
  }

  isLoggedIn(): boolean {
    return !!this.getCurrentUserSnapshot();
  }

  getCurrentUserSnapshot(): User | null {
    if (!this.currentUser) this.currentUser = this.restoreUser();
    return this.currentUser;
  }

  hasRole(role: string): boolean {
    return this.currentUser?.role === role;
  }

  changePassword(currentPassword: string): Observable<boolean> {
    return currentPassword === 'password'
      ? of(true).pipe(delay(250))
      : throwError(() => new Error('Current password is incorrect')).pipe(delay(250));
  }

  private restoreUser(): User | null {
    try {
      const storage = this.storage();
      const raw = storage?.getItem(this.storageKey) ?? storage?.getItem('user');
      if (!raw) return null;
      const user = JSON.parse(raw) as User;
      return user && typeof user.id === 'string' && typeof user.email === 'string' && ['admin', 'teacher', 'staff'].includes(user.role)
        ? user
        : null;
    } catch {
      this.storage()?.removeItem(this.storageKey);
      this.storage()?.removeItem('user');
      return null;
    }
  }

  private storage(): Storage | null {
    try {
      return typeof window !== 'undefined' ? window.localStorage : null;
    } catch {
      return null;
    }
  }
}
