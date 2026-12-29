import { NgModule } from '@angular/core';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { FeesComponent } from './fees.component';

@NgModule({
  declarations: [FeesComponent],
  imports: [SharedModule, FormsModule, ReactiveFormsModule, RouterModule.forChild([{ path: '', component: FeesComponent }])],
})
export class FeesModule {}
