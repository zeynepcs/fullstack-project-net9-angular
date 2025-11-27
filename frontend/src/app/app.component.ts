import { Component } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule, CommonModule],
  template: `
    <div class="container mt-4">

      <h2 class="text-center mb-4">📚 Books & Quotes App</h2>

      <!-- LOGIN / REGISTER -->
      <div *ngIf="!token" class="card p-3 mx-auto" style="max-width:350px;">
        <input class="form-control mb-2" [(ngModel)]="username" placeholder="Username">
        <input class="form-control mb-3" type="password" [(ngModel)]="password" placeholder="Password">

        <button class="btn btn-primary w-100 mb-2" (click)="login()">Login</button>
        <button class="btn btn-secondary w-100" (click)="register()">Register</button>

        <p *ngIf="error" class="text-danger text-center mt-2">{{error}}</p>
      </div>

      <!-- MAIN APP -->
      <div *ngIf="token">
        <!-- NAVIGATION -->
        <button class="btn btn-link" (click)="view='books'">Books</button>
        <button class="btn btn-link" (click)="view='quotes'">Quotes</button>
        <button class="btn btn-danger btn-sm float-end" (click)="logout()">Logout</button>

        <hr>

        <!-- BOOKS -->
        <div *ngIf="view === 'books'">
          <h3>Books</h3>

          <!-- ADD / EDIT BOOK FORM -->
          <div *ngIf="editingBook" class="card p-3 mb-3">
            <input class="form-control mb-2" [(ngModel)]="formBook.title" placeholder="Title">
            <input class="form-control mb-2" [(ngModel)]="formBook.author" placeholder="Author">
            <input class="form-control mb-2" [(ngModel)]="formBook.published" type="date">

            <button class="btn btn-primary me-2" (click)="saveBook()">Save</button>
            <button class="btn btn-secondary" (click)="editingBook=false">Cancel</button>
          </div>

          <button class="btn btn-success mb-3" *ngIf="!editingBook" (click)="startAddBook()">+ Add Book</button>

          <ul class="list-group">
            <li class="list-group-item d-flex justify-content-between" *ngFor="let b of books">
              <span><strong>{{b.title}}</strong> — {{b.author}}</span>
              <div>
                <button class="btn btn-warning btn-sm me-2" (click)="editBook(b)">Edit</button>
                <button class="btn btn-danger btn-sm" (click)="deleteBook(b.id)">Delete</button>
              </div>
            </li>
          </ul>
        </div>

        <!-- QUOTES -->
        <div *ngIf="view === 'quotes'">
          <h3>Quotes</h3>

          <div *ngIf="editingQuote" class="card p-3 mb-3">
            <textarea class="form-control mb-2" rows="3" [(ngModel)]="formQuote.text" placeholder="Your quote"></textarea>
            <button class="btn btn-primary me-2" (click)="saveQuote()">Save</button>
            <button class="btn btn-secondary" (click)="editingQuote=false">Cancel</button>
          </div>

          <button class="btn btn-success mb-3" *ngIf="!editingQuote" (click)="startAddQuote()">+ Add Quote</button>

          <ul class="list-group">
            <li class="list-group-item d-flex justify-content-between" *ngFor="let q of quotes">
              {{q.text}}
              <div>
                <button class="btn btn-warning btn-sm me-2" (click)="editQuote(q)">Edit</button>
                <button class="btn btn-danger btn-sm" (click)="deleteQuote(q.id)">Delete</button>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </div>
  `
})
export class AppComponent {
  api = 'http://localhost:5198';
  username = '';
  password = '';
  token = '';
  error = '';
  view: 'books' | 'quotes' = 'books';

  books: any[] = [];
  editingBook = false;
  formBook = { id: 0, title: '', author: '', published: '' };

  quotes: any[] = [];
  editingQuote = false;
  formQuote = { id: 0, text: '' };

  constructor(private http: HttpClient) {}

  headers() {
    return { headers: new HttpHeaders({ 'Authorization': `Bearer ${this.token}` }) };
  }


  login() {
    this.error = '';
    if (!this.username || !this.password) { this.error = 'Enter username and password'; return; }

    this.http.post<any>(`${this.api}/login`, { username: this.username, password: this.password })
      .subscribe({
        next: res => {
          this.token = res.token;
          this.loadBooks();
          this.loadQuotes();
        },
        error: err => this.error = err.error?.message || 'Login failed'
      });
  }

  register() {
    this.error = '';
    if (!this.username || !this.password) { this.error = 'Enter username and password'; return; }

    this.http.post(`${this.api}/register`, { username: this.username, password: this.password })
      .subscribe({
        next: () => {
          this.error = 'User registered successfully!';
          
        },
        error: err => this.error = err.error?.message || 'Registration failed'
      });
  }

  logout() {
    this.token = '';
    this.username = '';
    this.password = '';
    this.books = [];
    this.quotes = [];
  }

  /* BOOK METHODS */
  loadBooks() { this.http.get<any[]>(`${this.api}/books`, this.headers()).subscribe(data => this.books = data); }
  startAddBook() { this.editingBook = true; this.formBook = { id: 0, title: '', author: '', published: '' }; }
  editBook(book: any) { this.editingBook = true; this.formBook = { ...book }; }
  saveBook() {
    const url = this.formBook.id ? `${this.api}/books/${this.formBook.id}` : `${this.api}/books`;
    const req = this.formBook.id ? this.http.put(url, this.formBook, this.headers()) : this.http.post(url, this.formBook, this.headers());
    req.subscribe(() => { this.editingBook = false; this.loadBooks(); });
  }
  deleteBook(id: number) { this.http.delete(`${this.api}/books/${id}`, this.headers()).subscribe(() => this.loadBooks()); }

  /* QUOTE METHODS */
  loadQuotes() { this.http.get<any[]>(`${this.api}/quotes`, this.headers()).subscribe(data => this.quotes = data); }
  startAddQuote() { this.editingQuote = true; this.formQuote = { id: 0, text: '' }; }
  editQuote(quote: any) { this.editingQuote = true; this.formQuote = { ...quote }; }
  saveQuote() {
    const url = this.formQuote.id ? `${this.api}/quotes/${this.formQuote.id}` : `${this.api}/quotes`;
    const req = this.formQuote.id ? this.http.put(url, this.formQuote, this.headers()) : this.http.post(url, this.formQuote, this.headers());
    req.subscribe(() => { this.editingQuote = false; this.loadQuotes(); });
  }
  deleteQuote(id: number) { this.http.delete(`${this.api}/quotes/${id}`, this.headers()).subscribe(() => this.loadQuotes()); }
}
