import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SecurityApiService } from '../../core/security/security-api.service';
import { OrdersApiService } from '../../core/orders/orders-api.service';
import { OrderListItem } from '../../core/orders/orders.models';
import { AuthService } from '../../core/auth/auth.service';
import { ActiveSession, AuditAction, AuditLog, LoginAttempt } from '../../core/security/security.models';

type SecurityTab = 'audit' | 'logins' | 'sessions' | 'orders';
@Component({
  selector: 'app-user-security-page',
  imports: [FormsModule],
  template: `
    <section class="space-y-5">
      <header class="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">کاربران و دسترسی‌ها</p><h1 class="mt-1 text-2xl font-bold">امنیت و سوابق</h1><p class="mt-2 text-sm text-slate-500">تاریخچه تغییرات، تلاش‌های ورود و نشست‌های فعال.</p></div>
        <button type="button" (click)="reload()" [disabled]="loading()" class="rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50">تازه‌سازی</button>
      </header>
      @if (error()) { <p role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</p> }
      @if (userId) { <p class="rounded-xl border border-slate-200 p-3 text-sm">نمایش سوابق کاربر با شناسه {{ userId.toLocaleString('fa-IR') }} <a class="mr-2 text-indigo-600" href="/admin/security">نمایش همه</a></p> }
      <nav class="flex flex-wrap gap-2 border-b pb-3">
        <button type="button" (click)="setTab('audit')" [class]="tab() === 'audit' ? activeTab : inactiveTab">تاریخچه تغییرات</button>
        <button type="button" (click)="setTab('logins')" [class]="tab() === 'logins' ? activeTab : inactiveTab">ورودها</button>
        <button type="button" (click)="setTab('sessions')" [class]="tab() === 'sessions' ? activeTab : inactiveTab">نشست‌های فعال</button>
        @if (userId && canViewOrders()) { <button type="button" (click)="setTab('orders')" [class]="tab() === 'orders' ? activeTab : inactiveTab">سفارش‌ها</button> }
      </nav>
      @if (tab() === 'audit') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4">
          <div class="grid gap-3 sm:grid-cols-3">
            <label class="text-xs font-semibold text-slate-500">نوع سابقه<select [(ngModel)]="targetType" (ngModelChange)="loadAudit()" class="mt-2 h-10 w-full rounded-lg border px-3"><option value="">همه</option><option value="user">کاربر</option><option value="role">نقش</option></select></label>
            <label class="text-xs font-semibold text-slate-500">نوع تغییر<select [(ngModel)]="action" (ngModelChange)="loadAudit()" class="mt-2 h-10 w-full rounded-lg border px-3"><option value="">همه تغییرات</option>@for (item of actions(); track item.key) { <option [value]="item.key">{{ item.displayName }}</option> }</select></label>
            <label class="text-xs font-semibold text-slate-500">جست‌وجو<input [(ngModel)]="search" (keyup.enter)="loadAudit()" placeholder="نام کاربر، نقش یا شرح..." class="mt-2 h-10 w-full rounded-lg border px-3 text-sm"></label>
          </div>
          <div class="mt-4 space-y-3">
            @for (item of auditLogs(); track item.id) {
              <article class="rounded-xl border border-slate-100 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2"><strong class="text-sm">{{ item.actionDisplay }}</strong><time class="text-xs text-slate-400">{{ formatDate(item.occurredAt) }}</time></div>
                <p class="mt-2 text-sm leading-6 text-slate-700">{{ item.summary }}</p>
                <p class="mt-2 text-xs text-slate-500">هدف: {{ item.targetName || (item.targetType === 'user' ? 'کاربر' : 'نقش') }} · انجام‌دهنده: {{ item.actorName || 'سیستم' }} · IP: {{ item.ipAddress || 'ثبت نشده' }}</p>
                @if (item.changes.length) { <div class="mt-3 grid gap-2 sm:grid-cols-2">@for (change of item.changes; track change.field) { <div class="rounded-lg bg-slate-50 p-3 text-xs"><b>{{ change.field }}</b><p class="mt-1 text-slate-500">{{ change.old || '—' }} ← {{ change.new || '—' }}</p></div> }</div> }
              </article>
            } @empty { <p class="py-10 text-center text-sm text-slate-400">{{ loading() ? 'در حال دریافت...' : 'موردی ثبت نشده است.' }}</p> }
          </div>
        </section>
      }
      @if (tab() === 'logins') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4">
          <div class="grid gap-3 sm:grid-cols-2"><label class="text-xs font-semibold text-slate-500">شماره موبایل<input [(ngModel)]="phone" (keyup.enter)="loadLogins()" class="mt-2 h-10 w-full rounded-lg border px-3 text-sm" placeholder="شماره موبایل"></label><label class="text-xs font-semibold text-slate-500">نتیجه ورود<select [(ngModel)]="outcome" (ngModelChange)="loadLogins()" class="mt-2 h-10 w-full rounded-lg border px-3"><option value="">همه</option><option value="success">موفق</option><option value="invalidPassword">رمز نادرست</option><option value="unknownUser">کاربر ناشناس</option><option value="locked">حساب قفل‌شده</option><option value="inactive">حساب غیرفعال</option></select></label></div>
          <div class="mt-4 overflow-x-auto"><table class="w-full min-w-[720px] text-right text-sm"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="p-3">زمان</th><th class="p-3">کاربر / موبایل</th><th class="p-3">نتیجه</th><th class="p-3">دستگاه</th><th class="p-3">IP</th></tr></thead><tbody class="divide-y">@for (item of loginAttempts(); track item.id) { <tr><td class="p-3 text-xs text-slate-500">{{ formatDate(item.occurredAt) }}</td><td class="p-3"><b>{{ item.userName || 'کاربر شناسایی‌نشده' }}</b><p dir="ltr" class="mt-1 text-xs text-slate-400">{{ item.phoneNumber }}</p></td><td class="p-3"><span [class]="item.isSuccess ? 'text-emerald-700' : 'text-rose-700'">{{ item.outcomeDisplay }}</span></td><td class="p-3 text-xs">{{ item.device }}</td><td dir="ltr" class="p-3 text-xs text-slate-500">{{ item.ipAddress || '—' }}</td></tr> } @empty { <tr><td colspan="5" class="p-10 text-center text-slate-400">{{ loading() ? 'در حال دریافت...' : 'موردی ثبت نشده است.' }}</td></tr> }</tbody></table></div>
        </section>
      }
      @if (tab() === 'sessions') {
        <section class="rounded-2xl border border-slate-200 bg-white p-4">
          <div class="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><p class="text-sm text-slate-500">نشست‌هایی که هنوز منقضی یا باطل نشده‌اند.</p>@if (userId && canManageSessions()) { <button type="button" (click)="revokeAll()" [disabled]="loading() || !sessions().length" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40">ابطال همه نشست‌های این کاربر</button> }</div>
          <div class="space-y-3">@for (item of sessions(); track item.sessionId) { <article class="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 p-4 sm:flex-row sm:items-center"><div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><b class="text-sm">{{ item.userName }}</b>@if (item.isCurrent) { <span class="rounded-full bg-indigo-50 px-2 py-1 text-[10px] text-indigo-700">نشست فعلی</span> }</div><p class="mt-1 text-xs text-slate-500">{{ item.device }} · IP: {{ item.ipAddress || '—' }}</p><p class="mt-1 text-xs text-slate-400">شروع: {{ formatDate(item.startedAt) }} · آخرین فعالیت: {{ formatDate(item.lastActiveAt) }} · انقضا: {{ formatDate(item.expiresAt) }}</p></div>@if (canManageSessions()) { <button type="button" (click)="revoke(item)" [disabled]="loading() || item.isCurrent" class="shrink-0 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-40">{{ item.isCurrent ? 'نشست فعلی' : 'ابطال نشست' }}</button> }</article> } @empty { <p class="py-10 text-center text-sm text-slate-400">{{ loading() ? 'در حال دریافت...' : 'نشست فعالی وجود ندارد.' }}</p> }</div>
        </section>
      }
      @if (tab() === 'orders') {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div class="border-b p-4"><h2 class="font-bold">سفارش‌های کاربر</h2></div>
          <div class="overflow-x-auto"><table class="w-full min-w-[650px] text-right text-sm"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="p-3">شماره سفارش</th><th class="p-3">وضعیت</th><th class="p-3">مبلغ</th><th class="p-3">اقلام</th><th class="p-3">تاریخ</th></tr></thead><tbody class="divide-y">@for (item of orders(); track item.id) { <tr><td class="p-3 font-semibold">#{{ item.id.toLocaleString('fa-IR') }}</td><td class="p-3">{{ orderStatus(item.status) }}</td><td class="p-3">{{ item.total.toLocaleString('fa-IR') }} تومان</td><td class="p-3">{{ item.itemCount.toLocaleString('fa-IR') }}</td><td class="p-3 text-xs text-slate-500">{{ formatDate(item.createdAt) }}</td></tr> } @empty { <tr><td colspan="5" class="p-10 text-center text-slate-400">{{ loading() ? 'در حال دریافت...' : 'سفارشی برای این کاربر ثبت نشده است.' }}</td></tr> }</tbody></table></div>
        </section>
      }
      <footer class="flex items-center justify-between"><p class="text-xs text-slate-500">صفحه {{ page().toLocaleString('fa-IR') }} · {{ total().toLocaleString('fa-IR') }} مورد</p><div class="flex gap-2"><button type="button" (click)="changePage(-1)" [disabled]="page() <= 1 || loading()" class="rounded-lg border px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(1)" [disabled]="page() * 20 >= total() || loading()" class="rounded-lg border px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></footer>
    </section>
  `,
})
export class UserSecurityPage {
  private readonly api = inject(SecurityApiService);
  private readonly ordersApi = inject(OrdersApiService);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  protected readonly userId = Number(this.route.snapshot.queryParamMap.get('userId')) || undefined;
  protected readonly tab = signal<SecurityTab>('audit');
  protected readonly actions = signal<AuditAction[]>([]);
  protected readonly auditLogs = signal<AuditLog[]>([]);
  protected readonly loginAttempts = signal<LoginAttempt[]>([]);
  protected readonly sessions = signal<ActiveSession[]>([]);
  protected readonly orders = signal<OrderListItem[]>([]);
  protected canViewOrders(): boolean { return this.auth.hasPermission('orders.view'); }
  protected canManageSessions(): boolean { return this.auth.hasPermission('security.sessions'); }
  protected orderStatus(status: string): string { return ({ PendingPayment: 'در انتظار پرداخت', Paid: 'پرداخت‌شده', Processing: 'در حال پردازش', Shipped: 'ارسال‌شده', Delivered: 'تحویل‌شده', Cancelled: 'لغوشده', Expired: 'منقضی‌شده' } as Record<string, string>)[status] || status; }
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly page = signal(1);
  protected readonly total = signal(0);
  protected targetType = this.userId ? 'user' : '';
  protected action = '';
  protected search = '';
  protected phone = '';
  protected outcome = '';
  protected readonly activeTab = 'rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white';
  protected readonly inactiveTab = 'rounded-lg border px-4 py-2 text-sm font-semibold text-slate-600';
  constructor() { this.api.getAuditActions().subscribe({ next: v => this.actions.set(v), error: () => undefined }); this.reload(); }
  protected formatDate(value: string): string {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));
  }
  protected setTab(tab: SecurityTab): void { this.tab.set(tab); this.page.set(1); this.reload(); }
  protected reload(): void { if (this.tab() === 'audit') this.loadAudit(); else if (this.tab() === 'logins') this.loadLogins(); else if (this.tab() === 'sessions') this.loadSessions(); else this.loadOrders(); }
  protected loadAudit(): void {
    this.loading.set(true); this.error.set('');
    this.api.getAuditLogs({ page: this.page(), pageSize: 20, targetType: this.targetType || undefined, targetId: this.userId, action: this.action || undefined, search: this.search }).subscribe({ next: r => { this.auditLogs.set(r.items); this.total.set(r.totalCount); this.loading.set(false); }, error: e => this.fail(e) });
  }
  protected loadLogins(): void {
    this.loading.set(true); this.error.set('');
    this.api.getLoginAttempts({ page: this.page(), pageSize: 20, userId: this.userId, phone: this.phone, outcome: this.outcome }).subscribe({ next: r => { this.loginAttempts.set(r.items); this.total.set(r.totalCount); this.loading.set(false); }, error: e => this.fail(e) });
  }
  protected loadSessions(): void {
    this.loading.set(true); this.error.set('');
    this.api.getSessions({ page: this.page(), pageSize: 20, userId: this.userId }).subscribe({ next: r => { this.sessions.set(r.items); this.total.set(r.totalCount); this.loading.set(false); }, error: e => this.fail(e) });
  }
  protected loadOrders(): void {
    if (!this.userId || !this.canViewOrders()) return;
    this.loading.set(true); this.error.set('');
    this.ordersApi.getPaged({ page: this.page(), pageSize: 20, userId: this.userId }).subscribe({ next: r => { this.orders.set(r.items); this.total.set(r.totalCount); this.loading.set(false); }, error: e => this.fail(e) });
  }
  protected changePage(delta: number): void { this.page.update(p => Math.max(1, p + delta)); this.reload(); }
  protected revoke(item: ActiveSession): void {
    if (item.isCurrent || this.loading()) return;
    if (!confirm('این نشست باطل شود؟')) return;
    this.loading.set(true); this.api.revokeSession(item.sessionId).subscribe({ next: () => this.loadSessions(), error: e => this.fail(e) });
  }
  protected revokeAll(): void {
    if (!this.userId || this.loading() || !confirm('تمام نشست‌های فعال این کاربر باطل شوند؟')) return;
    this.loading.set(true); this.api.revokeUserSessions(this.userId).subscribe({ next: result => { this.error.set(`${result.revokedSessions.toLocaleString('fa-IR')} نشست باطل شد.`); this.loadSessions(); }, error: e => this.fail(e) });
  }
  private fail(error: unknown): void {
    this.loading.set(false);
    const e = error as { error?: { message?: string; title?: string } };
    this.error.set(e?.error?.message || e?.error?.title || 'دریافت اطلاعات امنیتی انجام نشد.');
  }
}
