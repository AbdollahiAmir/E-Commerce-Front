import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ShippingApiService } from '../../core/shipping/shipping-api.service';
import { City, Province } from '../../core/shipping/shipping.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
type ShippingEditorMode = 'createProvince' | 'editProvince' | 'createCity' | 'editCity';

@Component({
  selector: 'app-shipping-page',
  imports: [ReactiveFormsModule, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">تنظیمات ارسال</p><h1 class="mt-2 text-2xl font-bold text-slate-900">استان‌ها و شهرها</h1><p class="mt-2 text-sm leading-7 text-slate-500">محدوده‌های قابل ارسال و هزینه ارسال هر شهر را مدیریت کنید.</p></div><button type="button" (click)="refresh()" [disabled]="provinceLoading() || cityLoading() || busyAction() !== null" class="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 disabled:opacity-50">تازه‌سازی</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <div class="grid gap-5 xl:grid-cols-[minmax(260px,0.8fr)_minmax(0,1.5fr)]">
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 class="font-bold text-slate-900">استان‌ها</h2><p class="mt-1 text-xs text-slate-400">{{ provinces().length }} استان</p></div><button *appHasPermission="'shipping.manage'" type="button" (click)="startCreateProvince()" [disabled]="busyAction() !== null" class="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">افزودن استان</button></div>
          @if (provinceLoading()) { <p class="p-5 text-sm text-slate-500">در حال دریافت استان‌ها...</p> }
          @else if (provinces().length) { <div class="divide-y divide-slate-100">@for (province of provinces(); track province.id) { <article class="p-4" [class.bg-indigo-50]="selectedProvinceId() === province.id"><div class="flex items-center justify-between gap-3"><button type="button" (click)="selectProvince(province)" class="min-w-0 flex-1 text-right"><span class="block truncate text-sm font-semibold text-slate-800">{{ province.name }}</span><span class="mt-1 block text-[11px] text-indigo-600">{{ selectedProvinceId() === province.id ? 'انتخاب‌شده' : 'انتخاب برای مشاهده شهرها ←' }}</span></button><button *appHasPermission="'shipping.manage'" type="button" (click)="toggleProvinceActive(province)" [disabled]="busyAction() !== null" [class]="province.isActive ? 'text-emerald-700' : 'text-slate-400'" class="shrink-0 text-[11px] font-semibold hover:underline disabled:opacity-50">{{ province.isActive ? 'فعال' : 'غیرفعال' }}</button></div><div class="mt-3 flex gap-2"><button *appHasPermission="'shipping.manage'" type="button" (click)="editProvince(province)" [disabled]="busyAction() !== null" class="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px] disabled:opacity-40">ویرایش</button><button *appHasPermission="'shipping.manage'" type="button" (click)="deleteProvince(province)" [disabled]="busyAction() !== null" class="rounded-lg border border-rose-200 px-3 py-1.5 text-[11px] text-rose-600 disabled:opacity-40">{{ deleteConfirm() === 'province:' + province.id ? 'تأیید حذف' : 'حذف' }}</button>@if (deleteConfirm() === 'province:' + province.id) { <button type="button" (click)="deleteConfirm.set('')" [disabled]="busyAction() !== null" class="rounded-lg border border-slate-200 px-3 py-1.5 text-[11px]">لغو</button> }</div></article> }</div> } @else { <p class="p-8 text-center text-sm text-slate-500">استانی ثبت نشده است.</p> }
        </section>
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4"><div><h2 class="font-bold text-slate-900">شهرها</h2><p class="mt-1 text-xs text-slate-400">{{ selectedProvince()?.name || 'ابتدا یک استان انتخاب کنید' }}</p></div><button *appHasPermission="'shipping.manage'" type="button" (click)="startCreateCity()" [disabled]="!selectedProvince() || busyAction() !== null" class="rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-40">افزودن شهر</button></div>
          @if (!selectedProvince()) { <p class="p-12 text-center text-sm text-slate-500">برای مشاهده شهرها، یک استان را از فهرست انتخاب کنید.</p> }
          @else if (cityLoading()) { <p class="p-6 text-sm text-slate-500">در حال دریافت شهرها...</p> }
          @else if (cities().length) { <div class="divide-y divide-slate-100">@for (city of cities(); track city.id) { <article class="flex flex-wrap items-center justify-between gap-3 p-4"><div><p class="text-sm font-semibold text-slate-800">{{ city.name }}</p><p class="mt-1 text-xs text-slate-500">هزینه ارسال: {{ formatMoney(city.shippingCost) }}</p><button *appHasPermission="'shipping.manage'" type="button" (click)="toggleCityActive(city)" [disabled]="busyAction() !== null" [class]="city.isActive ? 'text-emerald-700' : 'text-slate-400'" class="mt-1 block text-[11px] font-semibold hover:underline disabled:opacity-50">{{ city.isActive ? 'فعال' : 'غیرفعال' }}</button></div><div class="flex gap-2"><button *appHasPermission="'shipping.manage'" type="button" (click)="editCity(city)" [disabled]="busyAction() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">ویرایش</button><button *appHasPermission="'shipping.manage'" type="button" (click)="deleteCity(city)" [disabled]="busyAction() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">{{ deleteConfirm() === 'city:' + city.id ? 'تأیید حذف' : 'حذف' }}</button>@if (deleteConfirm() === 'city:' + city.id) { <button type="button" (click)="deleteConfirm.set('')" [disabled]="busyAction() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">لغو</button> }</div></article> }</div> } @else { <p class="p-12 text-center text-sm text-slate-500">برای این استان شهری ثبت نشده است.</p> }
        </section>
      </div>

      @if (showEditor()) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="ویرایش محدوده ارسال"><section class="my-6 w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"><div class="flex items-center justify-between"><div><p class="text-sm font-semibold text-indigo-600">تنظیمات ارسال</p><h2 class="mt-1 text-lg font-bold text-slate-900">{{ editorTitle() }}</h2></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>@if (editorError()) { <p role="alert" class="mt-4 rounded-lg bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ editorError() }}</p> }<form [formGroup]="form" (ngSubmit)="save()" class="mt-4 space-y-3"><label class="block text-xs font-semibold text-slate-600">{{ isCityMode() ? 'نام شهر' : 'نام استان' }}<input formControlName="name" maxlength="100" required class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"></label>@if (isCityMode()) { <label class="block text-xs font-semibold text-slate-600">هزینه ارسال<input formControlName="shippingCost" type="number" min="0" max="1000000000000" step="0.01" required dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"></label> }<label class="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm font-semibold text-slate-700"><input type="checkbox" formControlName="isActive" class="size-4 accent-indigo-600"> فعال باشد</label><div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm">انصراف</button><button *appHasPermission="'shipping.manage'" type="submit" [disabled]="saving() || form.invalid" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره' }}</button></div></form></section></div> }
    </section>
  `,
})
export class ShippingPage {
  private readonly api = inject(ShippingApiService);
  protected readonly provinces = signal<Province[]>([]);
  protected readonly cities = signal<City[]>([]);
  protected readonly selectedProvinceId = signal<number | null>(null);
  protected readonly provinceLoading = signal(true);
  protected readonly cityLoading = signal(false);
  protected readonly pageError = signal('');
  protected readonly showEditor = signal(false);
  protected readonly saving = signal(false);
  protected readonly editorError = signal('');
  protected readonly editorMode = signal<ShippingEditorMode>('createProvince');
  protected readonly editingProvince = signal<Province | null>(null);
  protected readonly editingCity = signal<City | null>(null);
  protected readonly busyAction = signal<string | null>(null);
  protected readonly deleteConfirm = signal('');
  protected readonly form = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(100)] }),
    shippingCost: new FormControl(0, { nonNullable: true, validators: [Validators.required, Validators.min(0), Validators.max(1_000_000_000_000)] }),
    isActive: new FormControl(true, { nonNullable: true }),
  });

  constructor() { this.loadProvinces(); }

  protected selectedProvince(): Province | null { return this.provinces().find((item) => item.id === this.selectedProvinceId()) ?? null; }
  protected isCityMode(): boolean { return this.editorMode() === 'createCity' || this.editorMode() === 'editCity'; }
  protected editorTitle(): string { return this.editorMode().includes('Province') ? this.editorMode() === 'createProvince' ? 'افزودن استان' : 'ویرایش استان' : this.editorMode() === 'createCity' ? 'افزودن شهر' : 'ویرایش شهر'; }

  protected refresh(): void {
    const provinceId = this.selectedProvinceId();
    this.pageError.set('');
    this.loadProvinces();
    if (provinceId !== null) this.loadCities(provinceId);
  }

  protected loadProvinces(): void {
    this.pageError.set('');
    this.provinceLoading.set(true);
    this.api.getProvinces().subscribe({
      next: (items) => { this.provinces.set(items); this.provinceLoading.set(false); if (this.selectedProvinceId() && !items.some((item) => item.id === this.selectedProvinceId())) { this.selectedProvinceId.set(null); this.cities.set([]); } },
      error: (error: unknown) => { this.provinceLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت استان‌ها انجام نشد.')); },
    });
  }

  protected selectProvince(province: Province): void {
    if (this.selectedProvinceId() === province.id || this.busyAction() !== null) return;
    this.selectedProvinceId.set(province.id);
    this.loadCities(province.id);
  }

  private loadCities(provinceId: number): void {
    this.cityLoading.set(true);
    this.api.getCities(provinceId).subscribe({
      next: (items) => { if (this.selectedProvinceId() !== provinceId) return; this.cities.set(items); this.cityLoading.set(false); },
      error: (error: unknown) => { if (this.selectedProvinceId() !== provinceId) return; this.cityLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت شهرها انجام نشد.')); },
    });
  }

  protected startCreateProvince(): void { this.editorMode.set('createProvince'); this.editingProvince.set(null); this.editingCity.set(null); this.form.reset({ name: '', shippingCost: 0, isActive: true }); this.editorError.set(''); this.showEditor.set(true); }
  protected startCreateCity(): void { if (!this.selectedProvince()) return; this.editorMode.set('createCity'); this.editingProvince.set(null); this.editingCity.set(null); this.form.reset({ name: '', shippingCost: 0, isActive: true }); this.editorError.set(''); this.showEditor.set(true); }
  protected toggleProvinceActive(item: Province): void {
    if (this.busyAction() !== null) return;
    this.busyAction.set('province:' + item.id);
    this.api.editProvince(item.id, { name: null, isActive: !item.isActive, rowVersion: item.rowVersion }).subscribe({
      next: (updated) => { this.busyAction.set(null); this.provinces.update((items) => items.map((current) => current.id === updated.id ? updated : current)); },
      error: (error: unknown) => { this.busyAction.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت استان انجام نشد.')); },
    });
  }

  protected toggleCityActive(item: City): void {
    if (this.busyAction() !== null) return;
    this.busyAction.set('city:' + item.id);
    this.api.editCity(item.id, { name: null, shippingCost: null, isActive: !item.isActive, rowVersion: item.rowVersion }).subscribe({
      next: (updated) => { this.busyAction.set(null); this.cities.update((items) => items.map((current) => current.id === updated.id ? updated : current)); },
      error: (error: unknown) => { this.busyAction.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت شهر انجام نشد.')); },
    });
  }

  protected editProvince(item: Province): void { if (this.busyAction() !== null) return; this.editorMode.set('editProvince'); this.editingProvince.set(item); this.editingCity.set(null); this.form.reset({ name: item.name, shippingCost: 0, isActive: item.isActive }); this.editorError.set(''); this.showEditor.set(true); }
  protected editCity(item: City): void { if (this.busyAction() !== null) return; this.editorMode.set('editCity'); this.editingCity.set(item); this.editingProvince.set(null); this.form.reset({ name: item.name, shippingCost: item.shippingCost, isActive: item.isActive }); this.editorError.set(''); this.showEditor.set(true); }

  protected save(): void {
    if (this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    this.saving.set(true);
    this.editorError.set('');
    let operation;
    switch (this.editorMode()) {
      case 'createProvince': operation = this.api.createProvince({ name: value.name.trim(), isActive: value.isActive }); break;
      case 'editProvince': {
        const item = this.editingProvince();
        if (!item) { this.saving.set(false); return; }
        operation = this.api.editProvince(item.id, { name: value.name.trim(), isActive: value.isActive, rowVersion: item.rowVersion });
        break;
      }
      case 'createCity': {
        const provinceId = this.selectedProvinceId();
        if (!provinceId) { this.saving.set(false); return; }
        operation = this.api.createCity({ provinceId, name: value.name.trim(), shippingCost: Number(value.shippingCost), isActive: value.isActive });
        break;
      }
      case 'editCity': {
        const item = this.editingCity();
        if (!item) { this.saving.set(false); return; }
        operation = this.api.editCity(item.id, { name: value.name.trim(), shippingCost: Number(value.shippingCost), isActive: value.isActive, rowVersion: item.rowVersion });
        break;
      }
    }
    operation.subscribe({
      next: (result) => {
        this.saving.set(false);
        this.showEditor.set(false);
        if (this.editorMode() === 'createProvince' && 'id' in result) this.selectedProvinceId.set(result.id);
        this.loadProvinces();
        const provinceId = this.selectedProvinceId();
        if (provinceId) this.loadCities(provinceId);
      },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره محدوده ارسال انجام نشد.')); },
    });
  }

  protected deleteProvince(item: Province): void {
    const key = 'province:' + item.id;
    if (this.busyAction() !== null) return;
    if (this.deleteConfirm() !== key) { this.deleteConfirm.set(key); return; }
    this.busyAction.set(key);
    this.api.deleteProvince(item.id).subscribe({
      next: () => { this.busyAction.set(null); this.deleteConfirm.set(''); if (this.selectedProvinceId() === item.id) { this.selectedProvinceId.set(null); this.cities.set([]); } this.loadProvinces(); },
      error: (error: unknown) => { this.busyAction.set(null); this.deleteConfirm.set(''); this.pageError.set(this.errorMessage(error, 'حذف استان انجام نشد. ابتدا شهرهای وابسته را بررسی کنید.')); },
    });
  }

  protected deleteCity(item: City): void {
    const key = 'city:' + item.id;
    if (this.busyAction() !== null) return;
    if (this.deleteConfirm() !== key) { this.deleteConfirm.set(key); return; }
    this.busyAction.set(key);
    this.api.deleteCity(item.id).subscribe({
      next: () => { this.busyAction.set(null); this.deleteConfirm.set(''); const id = this.selectedProvinceId(); if (id) this.loadCities(id); },
      error: (error: unknown) => { this.busyAction.set(null); this.deleteConfirm.set(''); this.pageError.set(this.errorMessage(error, 'حذف شهر انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) this.showEditor.set(false); }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز مدیریت تنظیمات ارسال را ندارد.';
      if (error.status === 409) return error.error?.detail ?? 'اطلاعات محدوده ارسال هم‌زمان تغییر کرده یا به سفارش/آدرس وابسته است.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
