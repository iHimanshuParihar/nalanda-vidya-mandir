import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { BusRoute, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-transport',
  standalone: false,
  templateUrl: './transport.component.html',
})
export class TransportComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  isAdmin = true;
  searchText = '';
  statusFilter = '';

  modalOpen = false;
  routeName = '';
  busNo = '';
  driverName = '';
  driverPhone = '';
  capacity = 40;
  studentsCount = 24;
  departureTime = '07:15 AM';
  stopsText = '';

  private sub?: Subscription;

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private feedback: FeedbackService
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.auth.getCurrentUserSnapshot()?.role !== 'teacher';
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.isAdmin = this.auth.getCurrentUserSnapshot()?.role !== 'teacher';
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get filteredRoutes(): BusRoute[] {
    const q = this.searchText.trim().toLowerCase();
    return this.state.busRoutes.filter((r) => {
      const matchQ = !q || r.routeName.toLowerCase().includes(q) || r.busNo.toLowerCase().includes(q) || r.driverName.toLowerCase().includes(q) || r.stops.some((s) => s.toLowerCase().includes(q));
      const matchS = !this.statusFilter || r.status === this.statusFilter;
      return matchQ && matchS;
    });
  }

  get totalStudents(): number {
    return this.state.busRoutes.reduce((s, r) => s + r.studentsCount, 0);
  }

  get totalCapacity(): number {
    return this.state.busRoutes.reduce((s, r) => s + r.capacity, 0);
  }

  get onRouteCount(): number {
    return this.state.busRoutes.filter((r) => r.status === 'on-route').length;
  }

  get delayedCount(): number {
    return this.state.busRoutes.filter((r) => r.status === 'delayed').length;
  }

  statusLabel(status: BusRoute['status']): string {
    return status === 'on-route' ? 'On Route' : status === 'at-campus' ? 'At Campus' : status === 'delayed' ? 'Delayed' : 'Parked';
  }

  setStatus(route: BusRoute, status: BusRoute['status']): void {
    if (!this.isAdmin) return;
    this.store.updateBusStatus(route.id, status);
    this.feedback.success(`${route.busNo} marked as ${this.statusLabel(status)}`);
  }

  openAdd(): void {
    this.routeName = '';
    this.busNo = 'MH-12-PQ-';
    this.driverName = '';
    this.driverPhone = '+91 ';
    this.capacity = 40;
    this.studentsCount = 24;
    this.departureTime = '07:15 AM';
    this.stopsText = '';
    this.modalOpen = true;
  }

  saveRoute(): void {
    if (!this.routeName.trim() || !this.busNo.trim() || !this.driverName.trim()) {
      this.feedback.error('Please enter route name, bus number, and driver name.');
      return;
    }
    this.store.addBusRoute({
      routeName: this.routeName.trim(),
      busNo: this.busNo.trim().toUpperCase(),
      driverName: this.driverName.trim(),
      driverPhone: this.driverPhone.trim(),
      capacity: Number(this.capacity) || 40,
      studentsCount: Number(this.studentsCount) || 0,
      departureTime: this.departureTime.trim() || '07:15 AM',
      stops: this.stopsText.split(',').map((s) => s.trim()).filter(Boolean),
      status: 'parked',
    });
    this.modalOpen = false;
    this.feedback.success('New bus route added');
  }

  remove(route: BusRoute): void {
    if (window.confirm(`Remove ${route.routeName} (${route.busNo})?`)) {
      this.store.deleteBusRoute(route.id);
      this.feedback.info('Bus route removed');
    }
  }

  exportCSV(): void {
    this.store.exportCSV(
      'nalanda-transport-routes.csv',
      ['Route', 'Bus No', 'Driver', 'Phone', 'Departure', 'Students', 'Capacity', 'Status', 'Stops'],
      this.filteredRoutes.map((r) => [r.routeName, r.busNo, r.driverName, r.driverPhone, r.departureTime, r.studentsCount, r.capacity, this.statusLabel(r.status), r.stops.join(' → ')])
    );
    this.feedback.success('Transport routes exported to CSV');
  }
}
