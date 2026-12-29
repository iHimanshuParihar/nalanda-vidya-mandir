import { Component } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
  standalone: false,
})
export class LoginComponent {
  loading = false;
  error = '';
  showPassword = false;

  readonly form = this.fb.nonNullable.group({
    email: ['admin@school.com', [Validators.required, Validators.email]],
    password: ['password', Validators.required],
  });

  constructor(private fb: FormBuilder, private auth: AuthService, private router: Router) {}

  quickDemo(email: string): void {
    this.form.setValue({ email, password: 'password' });
    this.error = '';
    this.submit();
  }

  submit(): void {
    if (this.form.invalid || this.loading) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading = true;
    this.error = '';
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigateByUrl('/dashboard'),
      error: (err: Error) => {
        this.error = err.message;
        this.loading = false;
      },
    });
  }
}
