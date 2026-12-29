import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { TransportComponent } from './transport.component';

@NgModule({
  declarations: [TransportComponent],
  imports: [SharedModule, FormsModule, RouterModule.forChild([{ path: '', component: TransportComponent }])],
})
export class TransportModule {}
