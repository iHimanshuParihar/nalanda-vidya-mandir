import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { NoticeRecord, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-notices',
  standalone: false,
  templateUrl: './notices.component.html',
})
export class NoticesComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  categoryFilter = 'All';
  categories = ['All', 'Academic', 'Event', 'Exam', 'Holiday', 'Urgent'];
  audiences: NoticeRecord['audience'][] = ['All', 'Teachers', 'Students', 'Parents'];
  modalOpen = false;
  form: FormGroup;
  isAdmin = true;
  private subs = new Subscription();

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private fb: FormBuilder,
    private feedback: FeedbackService
  ) {
    this.form = this.fb.group({
      title: ['', Validators.required],
      content: ['', Validators.required],
      category: ['Academic', Validators.required],
      audience: ['All', Validators.required],
      eventDate: [''],
      pinned: [false],
    });
  }

  ngOnInit(): void {
    this.subs.add(this.auth.currentUser$.subscribe((u) => (this.isAdmin = !u || u.role === 'admin')));
    this.subs.add(this.store.state$.subscribe((st) => (this.state = st)));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  get filtered(): NoticeRecord[] {
    const audienceOk = this.state.notices.filter(
      (n) => this.isAdmin || n.audience === 'All' || n.audience === 'Teachers'
    );
    const list = this.categoryFilter === 'All'
      ? audienceOk
      : audienceOk.filter((n) => n.category === this.categoryFilter);
    return [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }

  categoryTone(cat: NoticeRecord['category']): string {
    const map: Record<NoticeRecord['category'], string> = {
      Academic: 'blue',
      Event: '',
      Exam: 'violet',
      Holiday: 'amber',
      Urgent: 'rose',
    };
    return map[cat] || '';
  }

  publish(): void {
    if (this.form.invalid) return;
    this.store.addNotice({
      ...this.form.value,
      date: new Date().toISOString().split('T')[0],
      author: this.auth.getCurrentUserSnapshot()?.name || 'Alex Morgan',
    });
    this.form.reset({ category: 'Academic', audience: 'All', pinned: false, eventDate: '' });
    this.modalOpen = false;
    this.feedback.success('Notice published to campus board');
  }

  togglePin(n: NoticeRecord): void {
    this.store.togglePinNotice(n.id);
    this.feedback.success(n.pinned ? 'Notice unpinned' : 'Notice pinned to top');
  }

  remove(n: NoticeRecord): void {
    if (window.confirm(`Delete notice "${n.title}"?`)) {
      this.store.deleteNotice(n.id);
      this.feedback.success('Notice deleted');
    }
  }
}
