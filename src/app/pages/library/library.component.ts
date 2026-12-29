import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { FeedbackService } from '../../services/feedback.service';
import { LibraryBook, SchoolState, SchoolStoreService } from '../../services/school-store.service';

@Component({
  selector: 'app-library',
  standalone: false,
  templateUrl: './library.component.html',
})
export class LibraryComponent implements OnInit, OnDestroy {
  state!: SchoolState;
  isAdmin = true;
  searchText = '';
  categoryFilter = '';
  statusFilter = '';

  addOpen = false;
  isbn = '';
  title = '';
  author = '';
  category = 'Textbooks';
  copies = 10;

  issueOpen = false;
  issueBook: LibraryBook | null = null;
  issueStudentId = '';
  issueDueDate = '';

  categories = ['Textbooks', 'Reference', 'Biography', 'History', 'Languages', 'Technology', 'Fiction'];
  private sub?: Subscription;

  constructor(
    private store: SchoolStoreService,
    private auth: AuthService,
    private feedback: FeedbackService
  ) {}

  ngOnInit(): void {
    this.isAdmin = this.auth.getCurrentUserSnapshot()?.role !== 'teacher';
    this.sub = this.store.state$.subscribe((st) => {
      this.state = st;
      this.isAdmin = this.auth.getCurrentUserSnapshot()?.role !== 'teacher';
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  get filteredBooks(): LibraryBook[] {
    const q = this.searchText.trim().toLowerCase();
    return this.state.libraryBooks.filter((b) => {
      const matchQ = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q) || (b.issuedToName || '').toLowerCase().includes(q);
      const matchC = !this.categoryFilter || b.category === this.categoryFilter;
      const matchS = !this.statusFilter || b.status === this.statusFilter;
      return matchQ && matchC && matchS;
    });
  }

  get totalCopies(): number {
    return this.state.libraryBooks.reduce((s, b) => s + b.copies, 0);
  }

  get issuedCount(): number {
    return this.state.libraryBooks.filter((b) => b.status === 'issued').length;
  }

  get availableCount(): number {
    return this.state.libraryBooks.filter((b) => b.status === 'available').length;
  }

  isOverdue(b: LibraryBook): boolean {
    if (b.status !== 'issued' || !b.dueDate) return false;
    return b.dueDate < new Date().toISOString().split('T')[0];
  }

  get overdueCount(): number {
    return this.state.libraryBooks.filter((b) => this.isOverdue(b)).length;
  }

  openAdd(): void {
    this.isbn = '978-81-';
    this.title = '';
    this.author = '';
    this.category = 'Textbooks';
    this.copies = 10;
    this.addOpen = true;
  }

  saveBook(): void {
    if (!this.title.trim() || !this.author.trim()) {
      this.feedback.error('Please enter book title and author.');
      return;
    }
    this.store.addLibraryBook({
      isbn: this.isbn.trim() || 'ISBN-NA',
      title: this.title.trim(),
      author: this.author.trim(),
      category: this.category,
      copies: Number(this.copies) || 1,
    });
    this.addOpen = false;
    this.feedback.success('New book added to library catalog');
  }

  openIssue(book: LibraryBook): void {
    this.issueBook = book;
    this.issueStudentId = this.state.students[0]?.id || '';
    const d = new Date();
    d.setDate(d.getDate() + 14);
    this.issueDueDate = d.toISOString().split('T')[0];
    this.issueOpen = true;
  }

  confirmIssue(): void {
    if (!this.issueBook || !this.issueStudentId || !this.issueDueDate) return;
    this.store.issueLibraryBook(this.issueBook.id, this.issueStudentId, this.issueDueDate);
    this.issueOpen = false;
    this.feedback.success(`Issued "${this.issueBook.title}" successfully`);
  }

  returnBook(book: LibraryBook): void {
    this.store.returnLibraryBook(book.id);
    this.feedback.success(`Returned "${book.title}" to library shelf`);
  }

  removeBook(book: LibraryBook): void {
    if (window.confirm(`Delete "${book.title}" from catalog?`)) {
      this.store.deleteLibraryBook(book.id);
      this.feedback.info('Book removed from catalog');
    }
  }

  exportCSV(): void {
    this.store.exportCSV(
      'nalanda-library-catalog.csv',
      ['ISBN', 'Title', 'Author', 'Category', 'Copies', 'Status', 'Issued To', 'Due Date'],
      this.filteredBooks.map((b) => [b.isbn, b.title, b.author, b.category, b.copies, b.status, b.issuedToName || '', b.dueDate || ''])
    );
    this.feedback.success('Library catalog exported to CSV');
  }
}
