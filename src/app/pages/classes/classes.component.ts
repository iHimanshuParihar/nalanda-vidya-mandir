import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FeedbackService } from '../../services/feedback.service';
import { ClassRecord, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-classes',
  templateUrl: './classes.component.html',
  standalone: false,
})
export class ClassesComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  searchText = '';
  modalOpen = false;
  editMode = false;
  selectedClass: ClassRecord | null = null;
  form: FormGroup;
  private sub?: Subscription;

  constructor(private store: SchoolStoreService, private fb: FormBuilder, private message: FeedbackService) {
    this.form = this.fb.group({
      name: ['Grade 10', Validators.required],
      section: ['C', Validators.required],
      subject: ['General Science', Validators.required],
      teacher: ['', Validators.required],
      capacity: [30, [Validators.required, Validators.min(5)]],
      room: ['Room 104', Validators.required],
      status: ['active', Validators.required],
      description: [''],
    });
  }

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      if (!this.form.value.teacher && st.teachers.length) {
        this.form.patchValue({ teacher: st.teachers[0].name });
      }
    });
  }

  ngOnDestroy(): void { this.sub?.unsubscribe(); }

  get filtered(): ClassRecord[] {
    const q = this.searchText.trim().toLowerCase();
    return this.state.classes.filter((c) => !q || c.classKey.toLowerCase().includes(q) || c.teacher.toLowerCase().includes(q) || c.room.toLowerCase().includes(q));
  }

  enrolledCount(classKey: string): number {
    return this.state.students.filter((s) => s.class === classKey).length;
  }

  capPct(c: ClassRecord): number {
    return Math.min(100, Math.round((this.enrolledCount(c.classKey) / Math.max(1, c.capacity)) * 100));
  }

  get totalCapacity(): number { return this.state.classes.reduce((s, c) => s + c.capacity, 0); }

  openAdd(): void {
    this.editMode = false;
    this.selectedClass = null;
    this.form.reset({ name: 'Grade 10', section: 'C', subject: 'Science & Maths', teacher: this.state.teachers[0]?.name || '', capacity: 30, room: 'Room 104', status: 'active', description: '' });
    this.modalOpen = true;
  }

  openEdit(c: ClassRecord): void {
    this.editMode = true;
    this.selectedClass = c;
    this.form.patchValue(c);
    this.modalOpen = true;
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.value;
    const gradeNum = String(v.name).replace(/[^0-9]/g, '') || v.name;
    const classKey = `Class ${gradeNum}${String(v.section).toUpperCase()}`;
    const payload = { ...v, section: String(v.section).toUpperCase(), classKey };
    if (this.editMode && this.selectedClass) {
      this.store.updateClass(this.selectedClass.id, payload);
      this.message.success('Class updated');
    } else {
      this.store.addClass(payload);
      this.message.success('Class created');
    }
    this.modalOpen = false;
  }

  remove(c: ClassRecord): void {
    if (window.confirm(`Delete ${c.classKey}?`)) {
      this.store.deleteClass(c.id);
      this.message.success('Class removed');
    }
  }
}
