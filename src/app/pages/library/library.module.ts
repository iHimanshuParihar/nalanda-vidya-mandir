import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { LibraryComponent } from './library.component';

@NgModule({
  declarations: [LibraryComponent],
  imports: [SharedModule, FormsModule, RouterModule.forChild([{ path: '', component: LibraryComponent }])],
})
export class LibraryModule {}
