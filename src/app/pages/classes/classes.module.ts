import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ClassesComponent } from './classes.component';

@NgModule({
  declarations: [ClassesComponent],
  imports: [SharedModule, FormsModule, ReactiveFormsModule, RouterModule.forChild([{ path: '', component: ClassesComponent }])],
})
export class ClassesModule {}
