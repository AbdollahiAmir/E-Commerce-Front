import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin, of, switchMap } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { UsersApiService } from '../../core/users/users-api.service';
import { RolesApiService } from '../../core/users/roles-api.service';
import { RoleListItem, UserDetails, UserListItem } from '../../core/users/users.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-users-page',
  imports: [ReactiveFormsModule, HasPermissionDirective, RouterLink],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p class="text-sm font-semibold text-indigo-600">مدیریت دسترسی</p>
          <h1 class="mt-2 text-2xl font-bold text-slate-900">کاربران</h1>
          <p class="mt-2 text-sm leading-7 text-slate-500">حساب‌ها، وضعیت فعالیت و نقش‌های اختصاص‌یافته را بررسی کنید.</p>
        </div>
        <button type="button" (click)="loadUsers()" [disabled]="isLoading()" class="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
      </div>

      @if (pageError()) {
        <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div>
      }

      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 md:grid-cols-[minmax(0,1fr)_160px_190px_auto]">
          <label class="block text-xs font-semibold text-slate-500">جست‌وجوی نام یا شماره موبایل
            <input formControlName="search" type="search"  placeholder="نام یا شماره موبایل..." class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-normal outline-none focus:border-indigo-500 focus:bg-white">
          </label>
          <label class="block text-xs font-semibold text-slate-500">وضعیت حساب
            <select formControlName="status" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal">
              <option value="all">همه</option><option value="active">فعال</option><option value="inactive">غیرفعال</option>
            </select>
          </label>
          @if (filterRoles().length) {
            <label class="block text-xs font-semibold text-slate-500">نقش کاربر
              <select formControlName="roleId" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal">
                <option value="">همه نقش‌ها</option>
                @for (role of filterRoles(); track role.id) { <option [value]="role.id">{{ role.displayName }}</option> }
              </select>
            </label>
          }
          <div class="flex items-end"><button type="submit" [disabled]="isLoading()" class="h-11 w-full rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50 md:w-auto">اعمال فیلتر</button></div>
        </form>
      </section>

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 class="font-bold text-slate-900">فهرست کاربران</h2>
          <span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} کاربر</span>
        </div>
        @if (isLoading()) {
          <div class="space-y-4 p-5" aria-live="polite"><p class="text-sm text-slate-500">در حال دریافت کاربران...</p>@for (row of loadingRows; track row) { <div class="h-12 animate-pulse rounded-xl bg-slate-100"></div> }</div>
        } @else if (pageError()) {
          <div class="px-5 py-12 text-center"><button type="button" (click)="loadUsers()" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">تلاش دوباره</button></div>
        } @else if (users().length) {
          <div class="hidden overflow-x-auto md:block">
            <table class="w-full min-w-[800px] text-right">
              <thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">کاربر</th><th class="px-4 py-4">نقش‌ها</th><th class="px-4 py-4">وضعیت</th><th class="px-4 py-4">تاریخ عضویت</th><th class="px-5 py-4">عملیات</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                @for (user of users(); track user.id) {
                  <tr>
                    <td class="px-5 py-4"><p class="text-sm font-semibold text-slate-800">{{ user.fullName }}</p><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ user.phoneNumber }}</p><p class="mt-1 text-[11px] text-slate-400">شناسه: {{ user.id }}</p></td>
                    <td class="px-4 py-4"><div class="flex max-w-sm flex-wrap gap-1.5">@for (role of user.roles; track role.id) { <span class="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700">{{ role.displayName }}</span> } @if (!user.roles.length) { <span class="text-xs text-slate-400">بدون نقش</span> }</div></td>
                    <td class="px-4 py-4"><button *appHasPermission="'users.manage'" type="button" (click)="toggleUserActive(user)" [disabled]="!canManageUsers() || !user.canManage || statusBusyId() === user.id" [class]="user.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-rose-50 text-rose-700 hover:bg-rose-100'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50">{{ statusBusyId() === user.id ? '...' : (user.isActive ? 'فعال' : 'غیرفعال') }}</button></td>
                    <td class="px-4 py-4 text-sm text-slate-500">{{ formatDate(user.createdAt) }}</td>
                    <td class="px-5 py-4"><button type="button" (click)="openEditor(user)" [disabled]="editorLoadingId() === user.id || saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:cursor-not-allowed disabled:opacity-40">{{ editorLoadingId() === user.id ? 'در حال دریافت...' : canManageUsers() && user.canManage ? 'مدیریت حساب و نقش‌ها' : 'مشاهده جزئیات' }}</button><a *appHasPermission="'security.view'" [routerLink]="['/admin/security']" [queryParams]="{ userId: user.id }" class="mt-2 block w-full rounded-lg border border-indigo-200 px-3 py-2.5 text-center text-xs font-semibold text-indigo-700">مشاهده تاریخچه امنیتی کاربر</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <div class="space-y-3 p-4 md:hidden">
            @for (user of users(); track user.id) {
              <article class="rounded-xl border border-slate-100 p-4">
                <div class="flex items-start justify-between gap-3"><div class="min-w-0"><h3 class="truncate text-sm font-bold text-slate-800">{{ user.fullName }}</h3><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ user.phoneNumber }}</p></div><button *appHasPermission="'users.manage'" type="button" (click)="toggleUserActive(user)" [disabled]="!canManageUsers() || !user.canManage || statusBusyId() === user.id" [class]="user.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'" class="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50">{{ statusBusyId() === user.id ? '...' : (user.isActive ? 'فعال' : 'غیرفعال') }}</button></div>
                <div class="mt-3 flex flex-wrap gap-1.5">@for (role of user.roles; track role.id) { <span class="rounded-lg bg-indigo-50 px-2 py-1 text-[11px] text-indigo-700">{{ role.displayName }}</span> } @if (!user.roles.length) { <span class="text-xs text-slate-400">بدون نقش</span> }</div>
                <p class="mt-3 text-xs text-slate-400">عضویت: {{ formatDate(user.createdAt) }}</p>
                <button type="button" (click)="openEditor(user)" [disabled]="editorLoadingId() === user.id || saving()" class="mt-3 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-600 disabled:opacity-40">{{ editorLoadingId() === user.id ? 'در حال دریافت...' : canManageUsers() && user.canManage ? 'مدیریت حساب و نقش‌ها' : 'مشاهده جزئیات' }}</button><a *appHasPermission="'security.view'" [routerLink]="['/admin/security']" [queryParams]="{ userId: user.id }" class="mt-2 block w-full rounded-lg border border-indigo-200 px-3 py-2.5 text-center text-xs font-semibold text-indigo-700">مشاهده تاریخچه امنیتی کاربر</a>
              </article>
            }
          </div>
          <div class="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
            <p class="text-xs text-slate-500">صفحه {{ currentPage().toLocaleString('fa-IR') }} از {{ totalPages().toLocaleString('fa-IR') }}</p>
            <div class="flex gap-2"><button type="button" (click)="changePage(currentPage() - 1)" [disabled]="currentPage() <= 1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage() + 1)" [disabled]="currentPage() >= totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold disabled:opacity-40" aria-label="صفحه بعد">←</button></div>
          </div>
        } @else {
          <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">کاربری پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">عبارت جست‌وجو یا فیلتر وضعیت را تغییر دهید.</p><button type="button" (click)="clearFilters()" class="mt-4 text-sm font-semibold text-indigo-600">پاک‌کردن فیلترها</button></div>
        }
      </section>

      @if (editingUser(); as user) {
        <div class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="ویرایش حساب کاربری">
          <section class="my-6 w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">مدیریت حساب</p><h2 class="mt-1 text-xl font-bold text-slate-900">{{ isReadOnly() ? 'مشاهده جزئیات کاربر' : 'ویرایش کاربر' }}</h2><p class="mt-1 text-xs text-slate-500" dir="ltr">{{ user.phoneNumber }}</p></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>
            @if (editingUser(); as details) { <div class="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs"><div><span class="text-slate-400">وضعیت شماره موبایل</span><p class="mt-1 font-semibold text-slate-700">{{ details.phoneNumberConfirmed ? 'تأییدشده' : 'تأییدنشده' }}</p></div><div><span class="text-slate-400">شناسه کاربر</span><p class="mt-1 font-semibold text-slate-700">{{ details.id.toLocaleString('fa-IR') }}</p></div><div><span class="text-slate-400">تاریخ عضویت</span><p class="mt-1 font-semibold text-slate-700">{{ formatDate(details.createdAt) }}</p></div><div><span class="text-slate-400">آخرین تغییر</span><p class="mt-1 font-semibold text-slate-700">{{ details.updatedAt ? formatDate(details.updatedAt) : '—' }}</p></div></div> }
            @if (editorError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ editorError() }}</p> }
            <form [formGroup]="editorForm" (ngSubmit)="saveUser()" class="mt-5 space-y-4">
              <label class="block text-sm font-semibold text-slate-700">نام و نام خانوادگی<input formControlName="fullName" [readOnly]="isReadOnly()" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal read-only:bg-slate-50"></label>
              <div class="rounded-xl bg-slate-50 p-4"><label class="flex items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" formControlName="isActive" [disabled]="isReadOnly()" class="size-4 accent-indigo-600"> حساب کاربری فعال باشد</label><p class="mt-2 text-xs leading-6 text-slate-500">با غیرفعال‌کردن حساب، دسترسی کاربر متوقف می‌شود.</p></div>
              <section class="rounded-xl border border-slate-200 p-4"><div class="mb-3"><h3 class="text-sm font-bold text-slate-800">نقش‌های کاربر</h3><p class="mt-1 text-xs leading-5 text-slate-500">{{ isReadOnly() ? 'نقش‌های اختصاص‌یافته به این حساب.' : 'فقط نقش‌های مجاز برای حساب شما قابل انتخاب‌اند.' }}</p></div>@if (isReadOnly()) { <div class="flex flex-wrap gap-2">@for (role of editingUser()?.roles ?? []; track role.id) { <span class="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-700">{{ role.displayName }}</span> } @if (!editingUser()?.roles?.length) { <span class="text-xs text-slate-400">بدون نقش</span> }</div> } @else { <div class="grid gap-2 sm:grid-cols-2">@for (role of availableRoles(); track role.id) { <label class="flex items-start gap-3 rounded-lg border border-slate-100 p-3 text-xs"><input type="checkbox" [checked]="selectedRoleIds().includes(role.id)" [disabled]="saving()" (change)="toggleRole(role.id, $any($event.target).checked)" class="mt-0.5 size-4 accent-indigo-600"><span><span class="block font-semibold text-slate-700">{{ role.displayName }}</span><span class="mt-1 block text-[10px] text-slate-400" dir="ltr">{{ role.name }}</span></span></label> }</div> }</section>
              <div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-40">بستن</button>@if (!isReadOnly()) { <button *appHasPermission="'users.manage'" type="submit" [disabled]="saving() || editorForm.invalid || (!editorForm.dirty && !hasRoleChanges())" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : 'ذخیره تغییرات' }}</button> }</div>
            </form>
          </section>
        </div>
      }
    </section>
  `,
})
export class UsersPage {
  private readonly auth = inject(AuthService);
  private readonly api = inject(UsersApiService);
  private readonly rolesApi = inject(RolesApiService);
  private requestNumber = 0;

  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
    roleId: new FormControl('', { nonNullable: true }),
  });
  protected readonly editorForm = new FormGroup({
    fullName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    isActive: new FormControl(true, { nonNullable: true }),
  });
  protected readonly users = signal<UserListItem[]>([]);
  protected readonly canManageUsers = signal(false);
  protected readonly availableRoles = signal<RoleListItem[]>([]);
  protected readonly filterRoles = signal<RoleListItem[]>([]);
  protected readonly selectedRoleIds = signal<number[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly editingUser = signal<UserDetails | null>(null);
  protected readonly isReadOnly = signal(true);
  protected readonly editorLoadingId = signal<number | null>(null);
  protected readonly statusBusyId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly saving = signal(false);
  protected readonly loadingRows = [1, 2, 3, 4, 5];

  constructor() {
    this.loadUsers();
    this.canManageUsers.set(this.auth.hasPermission('users.manage'));
    if (!this.canManageUsers()) return;
    this.rolesApi.getAll().subscribe({ next: (roles) => this.filterRoles.set(roles), error: () => this.filterRoles.set([]) });
  }

  protected applyFilters(): void { this.currentPage.set(1); this.loadUsers(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', status: 'all', roleId: '' }); this.currentPage.set(1); this.loadUsers(); }

  protected changePage(page: number): void {
    if (page < 1 || page > this.totalPages() || this.isLoading()) return;
    this.currentPage.set(page);
    this.loadUsers();
  }

  protected loadUsers(): void {
    const requestId = ++this.requestNumber;
    const { search, status, roleId } = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged({
      page: this.currentPage(),
      pageSize: 20,
      search: search.trim(),
      ...(status === 'active' ? { isActive: true } : {}),
      ...(status === 'inactive' ? { isActive: false } : {}),
      ...(roleId ? { roleId: Number(roleId) } : {}),
    }).subscribe({
      next: (result) => {
        if (requestId !== this.requestNumber) return;
        this.users.set(result.items);
        this.totalCount.set(result.totalCount);
        this.totalPages.set(Math.max(1, result.totalPages));
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (requestId !== this.requestNumber) return;
        this.isLoading.set(false);
        this.pageError.set(this.errorMessage(error, 'دریافت فهرست کاربران انجام نشد.'));
      },
    });
  }

  protected toggleUserActive(user: UserListItem): void {
    if (!this.canManageUsers() || !user.canManage || this.statusBusyId() !== null) return;
    this.statusBusyId.set(user.id);
    this.api.getById(user.id).subscribe({
      next: (detail) => this.api.edit(user.id, { isActive: !detail.isActive, rowVersion: detail.rowVersion }).subscribe({
        next: () => { this.statusBusyId.set(null); this.loadUsers(); },
        error: (error: unknown) => { this.statusBusyId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت حساب انجام نشد.')); },
      }),
      error: (error: unknown) => { this.statusBusyId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت اطلاعات حساب انجام نشد.')); },
    });
  }

  protected openEditor(user: UserListItem): void {
    if (this.editorLoadingId() !== null || this.saving()) return;
    const canEdit = this.canManageUsers() && user.canManage;
    this.editorLoadingId.set(user.id);
    this.editorError.set('');
    forkJoin({ details: this.api.getById(user.id), roles: canEdit ? this.api.getRoles() : of([] as RoleListItem[]) }).subscribe({
      next: ({ details, roles }) => {
        this.editorLoadingId.set(null);
        this.editingUser.set(details);
        this.isReadOnly.set(!canEdit);
        this.availableRoles.set(roles);
        this.selectedRoleIds.set(details.roles.map((role) => role.id));
        this.editorForm.reset({ fullName: details.fullName, isActive: details.isActive });
        if (canEdit) this.editorForm.enable();
        else this.editorForm.disable();
      },
      error: (error: unknown) => {
        this.editorLoadingId.set(null);
        this.pageError.set(this.errorMessage(error, 'دریافت اطلاعات کاربر انجام نشد.'));
      },
    });
  }

  protected hasRoleChanges(): boolean {
    const user = this.editingUser();
    if (!user) return this.selectedRoleIds().length > 0;
    const original = user.roles.map((role) => role.id).sort((a, b) => a - b);
    const selected = [...this.selectedRoleIds()].sort((a, b) => a - b);
    return original.length !== selected.length || original.some((id, index) => id !== selected[index]);
  }

  protected toggleRole(roleId: number, checked: boolean): void {
    if (this.isReadOnly() || this.saving()) return;
    this.selectedRoleIds.update((current) => checked
      ? current.includes(roleId) ? current : [...current, roleId]
      : current.filter((id) => id !== roleId));
  }

  protected saveUser(): void {
    const user = this.editingUser();
    if (!user || this.isReadOnly() || this.saving() || this.editorForm.invalid) return;
    this.editorForm.markAllAsTouched();
    const value = this.editorForm.getRawValue();
    const profileChanged = value.fullName.trim() !== user.fullName || value.isActive !== user.isActive;
    const rolesChanged = this.hasRoleChanges();
    if (!profileChanged && !rolesChanged) return;

    this.saving.set(true);
    this.editorError.set('');
    const profileRequest = profileChanged
      ? this.api.edit(user.id, { fullName: value.fullName.trim(), isActive: value.isActive, rowVersion: user.rowVersion })
      : of(user);

    profileRequest.pipe(switchMap((updated) => rolesChanged
      ? this.api.setRoles(user.id, { roleIds: this.selectedRoleIds(), rowVersion: updated.rowVersion })
      : of(updated))).subscribe({
      next: () => {
        this.saving.set(false);
        this.editingUser.set(null);
        this.loadUsers();
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.editorError.set(this.errorMessage(error, 'ذخیره تغییرات کاربر انجام نشد.'));
      },
    });
  }

  protected closeEditor(): void {
    if (!this.saving()) {
      this.editingUser.set(null);
      this.isReadOnly.set(true);
      this.editorForm.enable();
      this.availableRoles.set([]);
      this.selectedRoleIds.set([]);
    }
  }

  protected formatDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب کاربری شما مجوز این عملیات را ندارد یا مجوزهای کاربر هدف خارج از محدوده دسترسی شماست.';
      if (error.status === 409) return 'اطلاعات کاربر هم‌زمان تغییر کرده است. صفحه را تازه‌سازی و دوباره تلاش کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
