import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { RolesApiService } from '../../core/users/roles-api.service';
import { PermissionItem, RoleDetails } from '../../core/users/roles.models';
import { RoleListItem } from '../../core/users/users.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
@Component({
  selector: 'app-roles-page',
  imports: [ReactiveFormsModule, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">مدیریت دسترسی</p><h1 class="mt-2 text-2xl font-bold text-slate-900">نقش‌ها و مجوزها</h1><p class="mt-2 text-sm leading-7 text-slate-500">نقش‌ها را تعریف کنید و فقط مجوزهایی را به آن‌ها بدهید که خودتان اختیار اعطایشان را دارید.</p></div>
        <div class="flex flex-wrap gap-2">
          <button type="button" (click)="load()" [disabled]="isLoading()" class="h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button>
          <button *appHasPermission="'users.manage'" type="button" (click)="startCreate()" [disabled]="!permissions().length || isLoading()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">ایجاد نقش</button>
        </div>
      </div>

      @if (pageError()) { <div role="alert" class="mb-5 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700 sm:flex-row sm:items-center sm:justify-between"><span>{{ pageError() }}</span><button type="button" (click)="load()" [disabled]="isLoading()" class="shrink-0 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold disabled:opacity-50">تلاش دوباره</button></div> }

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">فهرست نقش‌ها</h2><span class="text-xs text-slate-500">{{ filteredRoles().length.toLocaleString('fa-IR') }} از {{ roles().length.toLocaleString('fa-IR') }} نقش</span></div>
        <div class="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[minmax(0,1fr)_180px]">
          <label class="block text-xs font-semibold text-slate-500">جست‌وجوی نقش<input [value]="roleSearch()" (input)="roleSearch.set($any($event.target).value)" type="search" placeholder="عنوان یا شناسه نقش..." class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal"></label>
          <label class="block text-xs font-semibold text-slate-500">نوع نقش<select [value]="roleKind()" (change)="roleKind.set($any($event.target).value)" class="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه نقش‌ها</option><option value="system">نقش‌های سیستمی</option><option value="custom">نقش‌های سفارشی</option></select></label>
        </div>
        @if (isLoading()) { <div class="p-6 text-sm text-slate-500">در حال دریافت نقش‌ها و مجوزها...</div> }
        @else if (filteredRoles().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[760px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">نقش</th><th class="px-4 py-4">کاربران</th><th class="px-4 py-4">مجوزها</th><th class="px-5 py-4">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">
            @for (role of filteredRoles(); track role.id) {
              <tr><td class="px-5 py-4"><p class="text-sm font-semibold text-slate-800">{{ role.displayName }}</p><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ role.name }}</p>@if (role.description) { <p class="mt-2 max-w-md text-xs leading-5 text-slate-500">{{ role.description }}</p> }@if (role.isSystem) { <span class="mt-2 inline-flex rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">سیستمی</span> }</td><td class="px-4 py-4 text-sm text-slate-600">{{ role.userCount.toLocaleString('fa-IR') }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ role.permissionCount.toLocaleString('fa-IR') }}</td><td class="px-5 py-4"><div class="flex gap-2">
                <button *appHasPermission="'users.manage'" type="button" (click)="editRole(role)" [disabled]="editorLoadingId() === role.id" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-40">{{ editorLoadingId() === role.id ? 'در حال دریافت...' : role.canManage ? 'ویرایش' : 'مشاهده' }}</button>
                @if (role.canManage && role.userCount === 0) { @if (deleteConfirmId() === role.id) { <button *appHasPermission="'users.manage'" type="button" (click)="deleteRole(role)" [disabled]="deleteBusyId() === role.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{{ deleteBusyId() === role.id ? 'در حال حذف...' : 'تأیید حذف' }}</button><button type="button" (click)="deleteConfirmId.set(null)" [disabled]="deleteBusyId() === role.id" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">لغو</button> } @else { <button *appHasPermission="'users.manage'" type="button" (click)="deleteConfirmId.set(role.id)" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600">حذف</button> } } @else if (role.canManage) { <span class="self-center text-[11px] text-slate-400">ابتدا نقش را از کاربران بردارید</span> }
              </div></td></tr>
            }
          </tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (role of filteredRoles(); track role.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-start justify-between gap-3"><div><h3 class="font-bold text-slate-800">{{ role.displayName }}</h3><p class="mt-1 text-xs text-slate-400" dir="ltr">{{ role.name }}</p>@if (role.description) { <p class="mt-2 text-xs leading-5 text-slate-500">{{ role.description }}</p> }</div>@if (role.isSystem) { <span class="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-600">سیستمی</span> }</div><div class="mt-3 grid grid-cols-2 gap-2 text-xs"><div><p class="text-slate-400">کاربران</p><p class="mt-1 font-semibold">{{ role.userCount }}</p></div><div><p class="text-slate-400">مجوزها</p><p class="mt-1 font-semibold">{{ role.permissionCount }}</p></div></div><div class="mt-3 flex gap-2"><button *appHasPermission="'users.manage'" type="button" (click)="editRole(role)" [disabled]="editorLoadingId() === role.id" class="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">{{ role.canManage ? 'ویرایش نقش' : 'مشاهده نقش' }}</button>@if (role.canManage && role.userCount === 0) { <button *appHasPermission="'users.manage'" type="button" (click)="deleteConfirmId.set(role.id)" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600">حذف</button> } @else if (role.canManage) { <span class="self-center text-[11px] text-slate-400">دارای کاربر</span> }</div>@if (deleteConfirmId() === role.id) { <div class="mt-3 rounded-lg bg-rose-50 p-3"><p class="text-xs text-rose-700">حذف نقش قابل بازگشت نیست.</p><div class="mt-2 flex gap-2"><button *appHasPermission="'users.manage'" type="button" (click)="deleteRole(role)" [disabled]="deleteBusyId() === role.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white disabled:opacity-50">تأیید حذف</button><button type="button" (click)="deleteConfirmId.set(null)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">انصراف</button></div></div> }</article> }</div>
        } @else { <div class="px-5 py-14 text-center text-sm text-slate-500">@if (roles().length) { با این فیلتر نقشی پیدا نشد. <button type="button" (click)="roleSearch.set(''); roleKind.set('all')" class="mr-1 font-semibold text-indigo-600">پاک‌کردن فیلترها</button> } @else { نقشی برای نمایش وجود ندارد. }</div> }
      </section>

      @if (showEditor()) {
        <div class="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="ویرایش نقش">
          <section class="mx-auto my-4 max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">کنترل دسترسی</p><h2 class="mt-1 text-xl font-bold text-slate-900">{{ isReadOnly() ? 'مشاهده جزئیات نقش' : editingRole() ? 'ویرایش نقش' : 'ایجاد نقش جدید' }}</h2></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>
            @if (editorError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ editorError() }}</p> }
            <form [formGroup]="form" (ngSubmit)="saveRole()" class="mt-5 space-y-4">
              @if (!editingRole()) { <label class="block text-sm font-semibold text-slate-700">شناسه انگلیسی نقش<input formControlName="name" dir="ltr" maxlength="50" placeholder="ContentEditor" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm font-normal">@if (form.controls.name.touched && form.controls.name.invalid) { <span class="mt-1 block text-xs font-normal text-rose-600">۲ تا ۵۰ کاراکتر؛ شروع با حرف انگلیسی و فقط حروف، عدد، خط تیره و زیرخط.</span> }</label> }
              @else { <div class="rounded-lg bg-slate-50 p-3"><p class="text-xs text-slate-400">شناسه ثابت نقش</p><p class="mt-1 text-sm font-semibold" dir="ltr">{{ editingRole()?.name }}</p></div> }
              <label class="block text-sm font-semibold text-slate-700">عنوان نمایشی<input formControlName="displayName" maxlength="100" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal">@if (form.controls.displayName.touched && form.controls.displayName.invalid) { <span class="mt-1 block text-xs font-normal text-rose-600">عنوان باید بین ۲ تا ۱۰۰ کاراکتر باشد.</span> }</label>
              <label class="block text-sm font-semibold text-slate-700">توضیحات<textarea formControlName="description" maxlength="300" rows="2" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal"></textarea><span class="mt-1 block text-left text-[10px] font-normal text-slate-400">{{ form.controls.description.value.length.toLocaleString('fa-IR') }} / ۳۰۰</span></label>
              <section class="rounded-xl border border-slate-200 p-4">
                <div class="flex flex-wrap items-center justify-between gap-2"><div><h3 class="font-bold text-slate-900">مجوزهای نقش</h3><p class="mt-1 text-xs leading-6 text-slate-500">مجوزهای غیرفعال برای حساب شما قابل اعطا یا سلب نیستند و بدون تغییر حفظ می‌شوند.</p></div><span class="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{{ selectedPermissions().length }} انتخاب</span></div>
                <div class="mt-4 space-y-4">
                  @for (group of permissionGroups(); track group.name) {
                    <div><h4 class="mb-2 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-700">{{ group.name }}</h4><div class="grid gap-2 sm:grid-cols-2">
                      @for (permission of group.items; track permission.key) {
                        <label class="flex items-start gap-3 rounded-lg border border-slate-100 p-3 text-xs leading-5" [class.bg-slate-50]="!permission.canGrant">
                          <input type="checkbox" [checked]="selectedPermissions().includes(permission.key)" [disabled]="isReadOnly() || !permission.canGrant || saving()" (change)="togglePermission(permission, $any($event.target).checked)" class="mt-0.5 size-4 shrink-0 accent-indigo-600">
                          <span class="min-w-0"><span class="block font-semibold text-slate-700">{{ permission.displayName }}</span><span class="mt-1 block text-[10px] text-slate-400" dir="ltr">{{ permission.key }}</span>@if (permission.adminOnly) { <span class="mt-1 inline-block text-[10px] text-amber-700">ویژه مدیر کل</span> }</span>
                        </label>
                      }
                    </div></div>
                  }
                </div>
              </section>
              <div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-40">انصراف</button>@if (!isReadOnly()) { <button *appHasPermission="'users.manage'" type="submit" [disabled]="saving() || form.invalid || !form.dirty && !!editingRole()" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : 'ذخیره نقش' }}</button> }</div>
            </form>
          </section>
        </div>
      }
    </section>
  `,
})
export class RolesPage {
  private readonly api = inject(RolesApiService);
  protected readonly roles = signal<RoleListItem[]>([]);
  protected readonly permissions = signal<PermissionItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly showEditor = signal(false);
  protected readonly editingRole = signal<RoleDetails | null>(null);
  protected readonly isReadOnly = signal(false);
  protected readonly editorLoadingId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly saving = signal(false);
  protected readonly deleteConfirmId = signal<number | null>(null);
  protected readonly deleteBusyId = signal<number | null>(null);
  protected readonly selectedPermissions = signal<string[]>([]);
  protected readonly roleSearch = signal('');
  protected readonly roleKind = signal<'all' | 'system' | 'custom'>('all');
  protected readonly filteredRoles = computed(() => {
    const term = this.roleSearch().trim().toLocaleLowerCase();
    return this.roles().filter((role) => {
      const matchesSearch = !term || role.displayName.toLocaleLowerCase().includes(term) || role.name.toLocaleLowerCase().includes(term);
      const matchesKind = this.roleKind() === 'all' || (this.roleKind() === 'system' ? role.isSystem : !role.isSystem);
      return matchesSearch && matchesKind;
    });
  });
  protected readonly permissionGroups = computed(() => {
    const groups = new Map<string, PermissionItem[]>();
    for (const permission of this.permissions()) {
      const items = groups.get(permission.group) ?? [];
      items.push(permission);
      groups.set(permission.group, items);
    }
    return Array.from(groups, ([name, items]) => ({ name, items }));
  });
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(50), Validators.pattern(/^[a-zA-Z][a-zA-Z0-9_-]*$/)] }),
    displayName: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(2), Validators.maxLength(100)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(300)] }),
  });

  constructor() { this.load(); }

  protected load(): void {
    this.isLoading.set(true);
    this.pageError.set('');
    forkJoin({ roles: this.api.getAll(), permissions: this.api.getPermissions() }).subscribe({
      next: ({ roles, permissions }) => { this.roles.set(roles); this.permissions.set(permissions); this.isLoading.set(false); },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت نقش‌ها و مجوزها انجام نشد.')); },
    });
  }

  protected startCreate(): void {
    this.editingRole.set(null);
    this.isReadOnly.set(false);
    this.form.enable();
    this.form.reset({ name: '', displayName: '', description: '' });
    this.form.controls.name.enable();
    this.selectedPermissions.set([]);
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected editRole(role: RoleListItem): void {
    if (this.editorLoadingId() !== null || this.saving()) return;
    this.editorLoadingId.set(role.id);
    this.api.getById(role.id).subscribe({
      next: (details) => {
        this.editorLoadingId.set(null);
        this.editingRole.set(details);
        this.form.reset({ name: details.name, displayName: details.displayName, description: details.description ?? '' });
        this.isReadOnly.set(!role.canManage);
        this.form.enable();
        this.form.controls.name.disable();
        if (!role.canManage) this.form.disable();
        this.selectedPermissions.set([...details.permissions]);
        this.editorError.set('');
        this.showEditor.set(true);
      },
      error: (error: unknown) => { this.editorLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت جزئیات نقش انجام نشد.')); },
    });
  }

  protected togglePermission(permission: PermissionItem, checked: boolean): void {
    if (this.isReadOnly() || !permission.canGrant || this.saving()) return;
    this.selectedPermissions.update((current) => checked
      ? current.includes(permission.key) ? current : [...current, permission.key]
      : current.filter((key) => key !== permission.key));
    this.form.markAsDirty();
  }

  protected saveRole(): void {
    if (this.isReadOnly() || this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    const role = this.editingRole();
    const permissions = this.selectedPermissions();
    this.saving.set(true);
    this.editorError.set('');
    const request = role
      ? this.api.edit(role.id, { displayName: value.displayName.trim(), description: value.description.trim() || null, permissions, rowVersion: role.rowVersion })
      : this.api.create({ name: value.name.trim(), displayName: value.displayName.trim(), description: value.description.trim() || null, permissions });
    request.subscribe({
      next: () => { this.saving.set(false); this.showEditor.set(false); this.load(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره نقش انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) { this.showEditor.set(false); this.editingRole.set(null); this.isReadOnly.set(false); this.form.enable(); } }

  protected deleteRole(role: RoleListItem): void {
    if (!role.canManage || this.deleteBusyId() !== null) return;
    this.deleteBusyId.set(role.id);
    this.api.delete(role.id).subscribe({
      next: () => { this.deleteBusyId.set(null); this.deleteConfirmId.set(null); this.load(); },
      error: (error: unknown) => { this.deleteBusyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف نقش انجام نشد.')); },
    });
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما مجوز مدیریت نقش‌ها یا اختیار تغییر این نقش/مجوز را ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'این نقش به کاربران اختصاص دارد یا هم‌زمان تغییر کرده است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
