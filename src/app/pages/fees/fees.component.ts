import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { FeedbackService } from '../../services/feedback.service';
import { FeeInvoice, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-fees',
  standalone: false,
  templateUrl: './fees.component.html',
})
export class FeesComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  searchText = '';
  statusFilter = '';
  classFilter = '';
  viewMode: 'byClass' | 'flat' = 'byClass';
  categories: FeeInvoice['category'][] = ['Tuition', 'Transport', 'Lab & Library', 'Examination', 'Sports & Activity'];
  methods: Array<NonNullable<FeeInvoice['paymentMethod']>> = ['UPI', 'Card', 'Bank Transfer', 'Cash'];

  issueOpen = false;
  payOpen = false;
  receiptOpen = false;
  selectedInvoice: FeeInvoice | null = null;
  selectedMethod: NonNullable<FeeInvoice['paymentMethod']> = 'UPI';
  form: FormGroup;
  private sub?: Subscription;

  constructor(private store: SchoolStoreService, private fb: FormBuilder, private feedback: FeedbackService) {
    this.form = this.fb.group({
      studentId: ['', Validators.required],
      category: ['Tuition', Validators.required],
      term: ['Term 2', Validators.required],
      amount: [24500, [Validators.required, Validators.min(100)]],
      dueDate: [new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], Validators.required],
    });
  }

  ngOnInit(): void {
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      if (st.students.length && !this.form.value.studentId) {
        this.form.patchValue({ studentId: st.students[0].id });
      }
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  studentName(id: string): string { return this.store.getStudentName(id); }
  studentClass(id: string): string { return this.store.getStudentClass(id); }

  get classKeys(): string[] {
    return this.state.classes.map((c) => c.classKey);
  }

  get filtered(): FeeInvoice[] {
    const q = this.searchText.trim().toLowerCase();
    return this.state.fees.filter((f) => {
      const name = this.studentName(f.studentId).toLowerCase();
      const cls = this.studentClass(f.studentId);
      const matchQ = !q || name.includes(q) || f.invoiceNo.toLowerCase().includes(q) || f.category.toLowerCase().includes(q) || cls.toLowerCase().includes(q);
      const matchS = !this.statusFilter || f.status === this.statusFilter;
      const matchC = !this.classFilter || cls === this.classFilter;
      return matchQ && matchS && matchC;
    });
  }

  get groupedByClass(): Array<{
    classKey: string;
    invoices: FeeInvoice[];
    paid: number;
    pending: number;
    overdue: number;
  }> {
    const map = new Map<string, FeeInvoice[]>();
    this.filtered.forEach((inv) => {
      const ck = this.studentClass(inv.studentId);
      if (!map.has(ck)) map.set(ck, []);
      map.get(ck)!.push(inv);
    });
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([classKey, invoices]) => ({
        classKey,
        invoices,
        paid: invoices.filter((x) => x.status === 'paid').reduce((s, x) => s + x.amount, 0),
        pending: invoices.filter((x) => x.status === 'pending').reduce((s, x) => s + x.amount, 0),
        overdue: invoices.filter((x) => x.status === 'overdue').reduce((s, x) => s + x.amount, 0),
      }));
  }

  exportClassCSV(classKey: string, invoices: FeeInvoice[]): void {
    this.store.exportCSV(
      `fee-ledger-${classKey.replace(/\s+/g, '-').toLowerCase()}.csv`,
      ['Invoice No', 'Class', 'Student', 'Category', 'Term', 'Amount', 'Due Date', 'Paid Date', 'Method', 'Status'],
      invoices.map((f) => [f.invoiceNo, classKey, this.studentName(f.studentId), f.category, f.term, f.amount, f.dueDate, f.paidDate || '', f.paymentMethod || '', f.status])
    );
    this.feedback.success(`Exported ${classKey} fee ledger`);
  }

  get totalCollected(): number { return this.state.fees.filter((f) => f.status === 'paid').reduce((s, f) => s + f.amount, 0); }
  get totalPending(): number { return this.state.fees.filter((f) => f.status === 'pending').reduce((s, f) => s + f.amount, 0); }
  get totalOverdue(): number { return this.state.fees.filter((f) => f.status === 'overdue').reduce((s, f) => s + f.amount, 0); }
  get collectionPct(): number {
    const total = this.totalCollected + this.totalPending + this.totalOverdue;
    return total ? Math.round((this.totalCollected / total) * 100) : 0;
  }

  issueInvoice(): void {
    if (this.form.invalid) return;
    this.store.addInvoice({ ...this.form.value, status: 'pending' });
    this.issueOpen = false;
    this.feedback.success('Invoice issued successfully');
  }

  openPay(inv: FeeInvoice): void {
    this.selectedInvoice = inv;
    this.selectedMethod = 'UPI';
    this.payOpen = true;
  }

  confirmPay(): void {
    if (!this.selectedInvoice) return;
    this.store.markInvoicePaid(this.selectedInvoice.id, this.selectedMethod);
    this.payOpen = false;
    this.feedback.success(`Payment recorded via ${this.selectedMethod}`);
  }

  openReceipt(inv: FeeInvoice): void {
    this.selectedInvoice = inv;
    this.receiptOpen = true;
  }

  deleteInvoice(inv: FeeInvoice): void {
    if (window.confirm(`Delete invoice ${inv.invoiceNo}?`)) {
      this.store.deleteInvoice(inv.id);
      this.feedback.success('Invoice removed');
    }
  }

  printReceipt(): void {
    const inv = this.selectedInvoice;
    if (!inv) return;
    const p = this.state.profile;
    const stu = this.state.students.find((s) => s.id === inv.studentId);
    const esc = (v: unknown) =>
      String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<!doctype html><html><head><meta charset="utf-8" /><title>Fee Receipt - ${esc(inv.invoiceNo)}</title><style>
      @page { size: A5 landscape; margin: 12mm; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
      body { margin: 0; font-family: 'Segoe UI', -apple-system, sans-serif; color: #1b2b22; font-size: 12.5px; }
      .card { border: 2px solid #21513b; border-radius: 12px; padding: 22px 26px; }
      .head { display: flex; justify-content: space-between; align-items: center; padding-bottom: 14px; border-bottom: 2px solid #e3e8e0; }
      .brand { display: flex; align-items: center; gap: 12px; }
      .crest { width: 44px; height: 44px; border-radius: 12px; background: #21513b; color: #d9f0c2; display: flex; align-items: center; justify-content: center; }
      h1 { margin: 0; font-size: 20px; color: #183d2c; } p { margin: 2px 0 0; font-size: 11px; color: #5c6b61; }
      .tag { text-align: right; } .tag span { display: inline-block; padding: 4px 10px; border-radius: 999px; background: #e8f1e6; color: #21513b; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 16px; background: #f6f8f5; padding: 14px; border-radius: 10px; border: 1px solid #e3e8e0; }
      .grid small { display: block; font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; color: #6c7a71; font-weight: 700; }
      .amt-box { margin-top: 16px; display: flex; justify-content: space-between; align-items: center; padding: 14px 18px; border-radius: 10px; background: #21513b; color: #fff; }
      .amt-box strong { font-size: 22px; }
      .foot { margin-top: 24px; display: flex; justify-content: space-between; font-size: 10.5px; color: #6c7a71; }
    </style></head><body><div class="card">
      <div class="head">
        <div class="brand"><div class="crest"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2 2.8 7.2L22 12l-7.2 2.8L12 22l-2.8-7.2L2 12l7.2-2.8z"/></svg></div>
          <div><h1>${esc(p.name)}</h1><p>${esc(p.address)} · ${esc(p.phone)}</p></div></div>
        <div class="tag"><span>Fee Receipt</span><p><strong>${esc(inv.invoiceNo)}</strong></p></div>
      </div>
      <div class="grid">
        <div><small>Student</small><strong>${esc(stu?.name || this.studentName(inv.studentId))}</strong></div>
        <div><small>Class &amp; Roll</small><strong>${esc(stu?.class || '—')} · ${esc(stu?.rollNumber || '—')}</strong></div>
        <div><small>Fee Category</small><strong>${esc(inv.category)} (${esc(inv.term)})</strong></div>
        <div><small>Due Date</small><strong>${esc(inv.dueDate)}</strong></div>
        <div><small>Payment Date</small><strong>${esc(inv.paidDate || 'Pending')}</strong></div>
        <div><small>Method / Status</small><strong>${esc(inv.paymentMethod || '—')} · ${esc(inv.status.toUpperCase())}</strong></div>
      </div>
      <div class="amt-box"><span>Total Fee Amount</span><strong>₹${esc(inv.amount.toLocaleString('en-IN'))}</strong></div>
      <div class="foot"><span>Authorized Accounts Signatory</span><span>Computer-generated receipt · ${esc(p.code)}</span></div>
    </div></body></html>`;
    const iframe = document.createElement('iframe');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) { iframe.remove(); return; }
    doc.open(); doc.write(html); doc.close();
    setTimeout(() => { iframe.contentWindow?.focus(); iframe.contentWindow?.print(); setTimeout(() => iframe.remove(), 1200); }, 250);
  }

  exportCSV(): void {
    this.store.exportCSV(
      'northstar-fee-ledger.csv',
      ['Invoice No', 'Student', 'Category', 'Term', 'Amount', 'Due Date', 'Paid Date', 'Method', 'Status'],
      this.filtered.map((f) => [f.invoiceNo, this.studentName(f.studentId), f.category, f.term, f.amount, f.dueDate, f.paidDate || '', f.paymentMethod || '', f.status])
    );
    this.feedback.success('Fee ledger exported to CSV');
  }
}
