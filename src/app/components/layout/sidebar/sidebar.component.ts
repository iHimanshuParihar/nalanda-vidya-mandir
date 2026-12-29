import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: false,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  @Input() isCollapsed = false;
  selectedMenuItem = 'dashboard';

  constructor(private router: Router) {}

  navigateTo(route: string): void {
    this.selectedMenuItem = route;
    this.router.navigate([route]);
  }
}
