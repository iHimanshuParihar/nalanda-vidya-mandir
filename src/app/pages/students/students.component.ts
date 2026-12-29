import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FeedbackService } from '../../services/feedback.service';
import { PrintService } from '../../services/print.service';
import { SchoolState, SchoolStoreService, StudentRecord } from '../../services/school-store.service';

@Component({
  selector: 'app-students',
  standalone: false,
  templateUrl: './students.component.html',
  styleUrl: './students.component.scss',
})
export class StudentsComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  searchText = '';
  selectedClass = '';
  selectedStatus = '';
  selectedIds = new Set<string>();

  modalOpen = false;
  detailOpen = false;
  editMode = false;
  selectedStudent: StudentRecord | null = null;
  studentForm: FormGroup;
  private sub?: Subscription;

  constructor(
    private fb: FormBuilder,
    private store: SchoolStoreService,
    private message: FeedbackService,
    private printSvc: PrintService
  ) {
    this.studentForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', Validators.required],
      class: ['Class 10A', Validators.required],
      rollNumber: ['', Validators.required],
      dateOfBirth: ['2010-05-15', Validators.required],
      address: ['', Validators.required],
      parentName: ['', Validators.required],
      parentPhone: ['', Validators.required],
      admissionDate: [new Date().toISOString().split('T')[0], Validators.required],
      gender: ['Female', Validators.required],
      bloodGroup: ['O+'],
      status: ['active', Validators.required],
    });
  }

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => (this.state = st));
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get filteredStudents(): StudentRecord[] {
    const q = this.searchText.trim().toLowerCase();
    return this.state.students.filter((st) => {
      const matchQ = !q || st.name.toLowerCase().includes(q) || st.email.toLowerCase().includes(q) || st.rollNumber.toLowerCase().includes(q) || st.parentName.toLowerCase().includes(q);
      const matchC = !this.selectedClass || st.class === this.selectedClass;
      const matchS = !this.selectedStatus || st.status === this.selectedStatus;
      return matchQ && matchC && matchS;
    });
  }

  get activeCount(): number { return this.state.students.filter((s) => s.status === 'active').length; }
  get inactiveCount(): number { return this.state.students.filter((s) => s.status === 'inactive').length; }
  get classCount(): number { return new Set(this.state.students.map((s) => s.class)).size; }

  getAttendanceRate(id: string): number { return this.store.getStudentAttendanceRate(id); }

  getFeeBalance(id: string): number {
    return this.state.fees.filter((f) => f.studentId === id && f.status !== 'paid').reduce((s, f) => s + f.amount, 0);
  }

  printCertificate(st: StudentRecord, type: 'bonafide' | 'tc'): void {
    this.printSvc.printStudentCertificate(this.state.profile, st, type);
    this.message.success(`${type === 'tc' ? 'Transfer Certificate' : 'Bonafide Certificate'} prepared for ${st.name}`);
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map((p) => p[0]).join('').toUpperCase();
  }

  isAllSelected(): boolean {
    return this.filteredStudents.length > 0 && this.filteredStudents.every((s) => this.selectedIds.has(s.id));
  }

  toggleAll(ev: Event): void {
    const checked = (ev.target as HTMLInputElement).checked;
    this.selectedIds.clear();
    if (checked) this.filteredStudents.forEach((s) => this.selectedIds.add(s.id));
  }

  toggleOne(id: string): void {
    if (this.selectedIds.has(id)) this.selectedIds.delete(id);
    else this.selectedIds.add(id);
  }

  showAdd(): void {
    this.editMode = false;
    this.selectedStudent = null;
    this.studentForm.reset({ class: this.state.classes[0]?.classKey || 'Class 10A', status: 'active', gender: 'Female', bloodGroup: 'O+', dateOfBirth: '2010-05-15', admissionDate: new Date().toISOString().split('T')[0] });
    this.modalOpen = true;
  }

  edit(st: StudentRecord): void {
    this.editMode = true;
    this.selectedStudent = st;
    this.detailOpen = false;
    this.studentForm.patchValue(st);
    this.modalOpen = true;
  }

  view(st: StudentRecord): void {
    this.selectedStudent = st;
    this.detailOpen = true;
  }

  submit(): void {
    if (this.studentForm.invalid) {
      this.studentForm.markAllAsTouched();
      return;
    }
    if (this.editMode && this.selectedStudent) {
      this.store.updateStudent(this.selectedStudent.id, this.studentForm.value);
      this.message.success('Student record updated');
    } else {
      this.store.addStudent(this.studentForm.value);
      this.message.success('Student enrolled successfully');
    }
    this.modalOpen = false;
  }

  remove(st: StudentRecord): void {
    if (window.confirm(`Remove student "${st.name}"?`)) {
      this.store.deleteStudent(st.id);
      this.selectedIds.delete(st.id);
      this.message.success('Student deleted');
    }
  }

  toggleStatus(st: StudentRecord): void {
    const next = st.status === 'active' ? 'inactive' : 'active';
    this.store.updateStudent(st.id, { status: next });
    this.message.success(`${st.name} marked ${next}`);
  }

  bulkDelete(): void {
    if (!this.selectedIds.size) return;
    if (window.confirm(`Delete ${this.selectedIds.size} selected students?`)) {
      this.selectedIds.forEach((id) => this.store.deleteStudent(id));
      this.selectedIds.clear();
      this.message.success('Selected students deleted');
    }
  }

  exportStudents(): void {
    this.store.exportCSV(
      'northstar-students.csv',
      ['Roll No', 'Name', 'Class', 'Gender', 'Email', 'Phone', 'Guardian', 'Guardian Phone', 'Attendance %', 'Pending Fees', 'Status'],
      this.filteredStudents.map((s) => [s.rollNumber, s.name, s.class, s.gender, s.email, s.phone, s.parentName, s.parentPhone, this.getAttendanceRate(s.id), this.getFeeBalance(s.id), s.status])
    );
    this.message.success('Student directory exported to CSV');
  }
}
