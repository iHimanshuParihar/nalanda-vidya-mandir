import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-settings',
  templateUrl: './settings.component.html',
  standalone: false,
})
export class SettingsComponent implements OnInit {
  activeTab: 'school' | 'access' | 'notifications' | 'data' = 'school';
  schoolForm: FormGroup;
  assignedClasses: string[] = [];
  allClassKeys: string[] = [];
  notifyEmail = true;
  notifyFees = true;
  notifyAttendance = true;

  constructor(
    private fb: FormBuilder,
    private store: SchoolStoreService,
    private auth: AuthService,
    private feedback: FeedbackService
  ) {
    this.schoolForm = this.fb.group({
      name: ['', Validators.required],
      code: [''],
      academicYear: ['', Validators.required],
      term: ['', Validators.required],
      principal: [''],
      email: ['', Validators.email],
      phone: [''],
      website: [''],
      address: [''],
    });
  }

  ngOnInit(): void {
    const st = this.store.snapshot;
    this.schoolForm.patchValue(st.profile);
    this.allClassKeys = st.classes.map((c) => c.classKey);
    this.assignedClasses = [...this.auth.getTeacherAssignments()];
  }

  saveSchool(): void {
    if (this.schoolForm.invalid) return;
    this.store.updateProfile(this.schoolForm.value);
    this.feedback.success('School profile saved locally');
  }

  toggleTeacherClass(ck: string): void {
    if (this.assignedClasses.includes(ck)) {
      this.assignedClasses = this.assignedClasses.filter((x) => x !== ck);
    } else {
      this.assignedClasses = [...this.assignedClasses, ck];
    }
  }

  saveAssignments(): void {
    this.auth.assignTeacherClasses(this.assignedClasses);
    this.feedback.success('Teacher class assignments saved');
  }

  saveNotifications(): void {
    this.feedback.success('Notification preferences updated');
  }

  resetAllData(): void {
    if (window.confirm('Reset all students, teachers, attendance, grades, timetable, fees, and notices back to initial demo data?')) {
      this.store.resetDemoData();
      this.schoolForm.patchValue(this.store.snapshot.profile);
      this.feedback.success('All campus data reset to defaults');
    }
  }
}
