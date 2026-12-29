import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppIconComponent } from './app-icon.component';

@NgModule({
  declarations: [AppIconComponent],
  imports: [CommonModule],
  exports: [CommonModule, AppIconComponent],
})
export class SharedModule {}
