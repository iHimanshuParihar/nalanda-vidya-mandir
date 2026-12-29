import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { TimetableComponent } from './timetable.component';

@NgModule({
  declarations: [TimetableComponent],
  imports: [SharedModule, FormsModule, ReactiveFormsModule, RouterModule.forChild([{ path: '', component: TimetableComponent }])],
})
export class TimetableModule {}
