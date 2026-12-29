import { Injectable } from '@angular/core';
import { Observable, of, delay } from 'rxjs';

export interface ClassModel {
  id: string;
  name: string;
  section: string;
  subject: string;
  teacher: string;
  capacity: number;
  enrolled: number;
  room: string;
  schedule: ClassSchedule[];
  status: 'active' | 'inactive';
  description?: string;
  checked?: boolean;
}

export interface ClassSchedule {
  day: string;
  startTime: string;
  endTime: string;
}

@Injectable({
  providedIn: 'root',
})
export class ClassService {
  private classes: ClassModel[] = [
    {
      id: '1',
      name: 'Mathematics',
      section: '10A',
      subject: 'Mathematics',
      teacher: 'Dr. Smith',
      capacity: 30,
      enrolled: 28,
      room: 'Room 101',
      schedule: [
        { day: 'Monday', startTime: '09:00', endTime: '10:00' },
        { day: 'Wednesday', startTime: '11:00', endTime: '12:00' },
      ],
      status: 'active',
      description: 'Advanced mathematics course for grade 10 students',
      checked: false,
    },
    {
      id: '2',
      name: 'English',
      section: '10A',
      subject: 'English',
      teacher: 'Prof. Johnson',
      capacity: 32,
      enrolled: 30,
      room: 'Room 102',
      schedule: [
        { day: 'Tuesday', startTime: '10:00', endTime: '11:00' },
        { day: 'Thursday', startTime: '14:00', endTime: '15:00' },
      ],
      status: 'active',
      description: 'English literature and language skills development',
      checked: false,
    },
  ];

  getClasses(): Observable<ClassModel[]> {
    return of([...this.classes]).pipe(delay(500));
  }

  getClassById(id: string): Observable<ClassModel | undefined> {
    return of(this.classes.find((c) => c.id === id)).pipe(delay(300));
  }

  createClass(classData: Omit<ClassModel, 'id'>): Observable<ClassModel> {
    const newClass: ClassModel = {
      ...classData,
      id: Date.now().toString(),
      checked: false,
    };
    this.classes.push(newClass);
    return of(newClass).pipe(delay(800));
  }

  updateClass(id: string, classData: Partial<ClassModel>): Observable<ClassModel> {
    const index = this.classes.findIndex((c) => c.id === id);
    if (index > -1) {
      this.classes[index] = { ...this.classes[index], ...classData };
      return of(this.classes[index]).pipe(delay(800));
    }
    throw new Error('Class not found');
  }

  deleteClass(id: string): Observable<boolean> {
    const index = this.classes.findIndex((c) => c.id === id);
    if (index > -1) {
      this.classes.splice(index, 1);
      return of(true).pipe(delay(500));
    }
    return of(false).pipe(delay(500));
  }
}
