import { NgModule } from '@angular/core';
import { RouterModule } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { SharedModule } from '../../shared/shared.module';
import { ReportsComponent } from './reports.component';

@NgModule({
  declarations: [ReportsComponent],
  imports: [SharedModule, BaseChartDirective, RouterModule.forChild([{ path: '', component: ReportsComponent }])],
})
export class ReportsModule {}
