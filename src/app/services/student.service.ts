import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

export interface Student {
  id: string;
  name: string;
  email: string;
  phone: string;
  class: string;
  rollNumber: string;
  dateOfBirth: Date;
  address: string;
  parentName: string;
  parentPhone: string;
  admissionDate: Date;
  status: 'active' | 'inactive';
  profileImage?: string;
  checked?: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class StudentService {
  private students: Student[] = [
    {
      id: '1',
      name: 'John Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      class: 'Class 10A',
      rollNumber: '001',
      dateOfBirth: new Date('2008-05-15'),
      address: '123 Main St, City, State 12345',
      parentName: 'Jane Doe',
      parentPhone: '+1234567891',
      admissionDate: new Date('2023-04-01'),
      status: 'active',
      checked: false,
    },
    {
      id: '2',
      name: 'Alice Johnson',
      email: 'alice.johnson@example.com',
      phone: '+1234567892',
      class: 'Class 9B',
      rollNumber: '032',
      dateOfBirth: new Date('2009-03-22'),
      address: '456 Oak Ave, City, State 12345',
      parentName: 'Bob Johnson',
      parentPhone: '+1234567893',
      admissionDate: new Date('2023-04-15'),
      status: 'active',
      checked: false,
    },
    {
      id: '3',
      name: 'Bob Smith',
      email: 'bob.smith@example.com',
      phone: '+1234567894',
      class: 'Class 8A',
      rollNumber: '018',
      dateOfBirth: new Date('2010-08-10'),
      address: '789 Pine St, City, State 12345',
      parentName: 'Carol Smith',
      parentPhone: '+1234567895',
      admissionDate: new Date('2023-03-20'),
      status: 'inactive',
      checked: false,
    },
  ];

  getStudents(): Observable<Student[]> {
    return of([...this.students]).pipe(delay(500));
  }

  getStudentById(id: string): Observable<Student | undefined> {
    return of(this.students.find((s) => s.id === id)).pipe(delay(300));
  }

  createStudent(student: Omit<Student, 'id'>): Observable<Student> {
    const newStudent: Student = {
      ...student,
      id: Date.now().toString(),
      checked: false,
    };
    this.students.push(newStudent);
    return of(newStudent).pipe(delay(800));
  }

  updateStudent(id: string, student: Partial<Student>): Observable<Student> {
    const index = this.students.findIndex((s) => s.id === id);
    if (index > -1) {
      this.students[index] = { ...this.students[index], ...student };
      return of(this.students[index]).pipe(delay(800));
    }
    throw new Error('Student not found');
  }

  deleteStudent(id: string): Observable<boolean> {
    const index = this.students.findIndex((s) => s.id === id);
    if (index > -1) {
      this.students.splice(index, 1);
      return of(true).pipe(delay(500));
    }
    return of(false).pipe(delay(500));
  }

  getStudentsByClass(className: string): Observable<Student[]> {
    return of(this.students.filter((s) => s.class === className)).pipe(delay(400));
  }
}
