import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CustomerApiService } from '../../../../../admin/src/app/core/customer/customer-api.service';
import { CustomerAddress, CustomerCity, CustomerProvince, EditAddressRequest } from '../../../../../admin/src/app/core/customer/customer.models';

@Component({
  selector: 'app-customer-addresses-page',
  imports: [ReactiveFormsModule],
  template: `
    <section class="account-page">
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-[var(--color-primary)]">حساب مشتری</p><h1 class="mt-2 text-2xl font-bold text-[var(--color-heading)]">نشانی‌های من</h1><p class="mt-2 text-sm leading-7 text-[var(--color-text-muted)]">نشانی گیرنده را ثبت کنید تا هنگام ثبت سفارش انتخابش کنید.</p></div><button type="button" (click)="startCreate()" [disabled]="isLoading() || provinces().length === 0" class="h-11 rounded-[4px] bg-[var(--color-primary)] px-5 text-sm font-bold text-white disabled:opacity-40">افزودن نشانی</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-[4px] bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      @if (isLoading()) { <p class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-6 text-sm text-[var(--color-text-muted)]">در حال دریافت نشانی‌ها...</p> }
      @else if (addresses().length) { <div class="grid gap-4 md:grid-cols-2">@for (address of addresses(); track address.id) { <article class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] p-5 shadow-none"><div class="flex items-start justify-between gap-3"><div><h2 class="font-bold text-[var(--color-heading)]">{{ address.receiverName }}</h2><p class="mt-1 text-xs text-[var(--color-text-muted)]" dir="ltr">{{ address.receiverPhone }}</p></div><span [class]="address.isDeliverable ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'" class="rounded-full px-2.5 py-1 text-[10px] font-semibold">{{ address.isDeliverable ? 'قابل ارسال' : 'فعلاً غیرقابل ارسال' }}</span></div><p class="mt-4 text-sm leading-7 text-[var(--color-text)]">{{ address.provinceName }}، {{ address.cityName }}، {{ address.line }}</p><div class="mt-3 flex items-center justify-between border-t border-[var(--color-border)] pt-3 text-xs"><span class="text-[var(--color-text-muted)]">کد پستی: <b class="text-[var(--color-text)]" dir="ltr">{{ address.postalCode }}</b></span><span class="font-semibold text-[var(--color-text)]">هزینه ارسال: {{ formatMoney(address.shippingCost) }}</span></div><div class="mt-4 flex gap-2"><button type="button" (click)="editAddress(address)" [disabled]="busyId() !== null" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs font-semibold disabled:opacity-40">ویرایش</button><button type="button" (click)="deleteAddress(address)" [disabled]="busyId() !== null" class="rounded-[4px] border border-rose-200 px-4 py-2 text-xs font-semibold text-rose-600 disabled:opacity-40">{{ deleteConfirmId() === address.id ? 'تأیید حذف' : 'حذف' }}</button>@if (deleteConfirmId() === address.id) { <button type="button" (click)="deleteConfirmId.set(null)" [disabled]="busyId() !== null" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2 text-xs">لغو</button> }</div></article> }</div> }
      @else { <div class="rounded-[4px] border border-[var(--color-border)] bg-[var(--color-card-background)] px-5 py-16 text-center"><h2 class="font-bold text-[var(--color-heading)]">هنوز نشانی ثبت نکرده‌اید</h2><p class="mt-2 text-sm text-[var(--color-text-muted)]">برای ادامه خرید، یک نشانی معتبر اضافه کنید.</p><button type="button" (click)="startCreate()" [disabled]="isLoading() || provinces().length === 0" class="mt-4 rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-40">ثبت اولین نشانی</button></div> }

      @if (showEditor()) { <div class="fixed inset-0 z-[80] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="ویرایش نشانی"><section class="my-6 w-full max-w-xl rounded-[4px] bg-[var(--color-card-background)] p-6 shadow-xl"><div class="flex items-center justify-between"><div><p class="text-sm font-semibold text-[var(--color-primary)]">حساب مشتری</p><h2 class="mt-1 text-lg font-bold text-[var(--color-heading)]">{{ editingAddress() ? 'ویرایش نشانی' : 'نشانی جدید' }}</h2></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-[4px] border border-[var(--color-border)] px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>@if (editorError()) { <p role="alert" class="mt-4 rounded-[4px] bg-rose-50 p-3 text-xs leading-6 text-rose-700">{{ editorError() }}</p> }<form [formGroup]="form" (ngSubmit)="saveAddress()" class="mt-4 space-y-3"><div class="grid gap-3 sm:grid-cols-2"><label class="block text-xs font-semibold text-[var(--color-text)]">استان<select formControlName="provinceId" (change)="onProvinceChanged()" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-sm font-normal"><option value="">انتخاب استان</option>@for (province of provinces(); track province.id) { <option [value]="province.id">{{ province.name }}</option> }</select></label><label class="block text-xs font-semibold text-[var(--color-text)]">شهر<select formControlName="cityId" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-sm font-normal disabled:bg-slate-50"><option value="">انتخاب شهر</option>@for (city of cities(); track city.id) { <option [value]="city.id">{{ city.name }}</option> }</select></label></div>@if (cityLoading()) { <p class="text-[11px] text-[var(--color-text-muted)]">در حال دریافت شهرها...</p> }<label class="block text-xs font-semibold text-[var(--color-text)]">نام گیرنده<input formControlName="receiverName"  class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-sm font-normal"></label><label class="block text-xs font-semibold text-[var(--color-text)]">شماره موبایل گیرنده<input formControlName="receiverPhone"  inputmode="tel" dir="ltr" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-left text-sm font-normal"></label><label class="block text-xs font-semibold text-[var(--color-text)]">کد پستی (۱۰ رقم انگلیسی)<input formControlName="postalCode"  inputmode="numeric" dir="ltr" class="mt-2 h-11 w-full rounded-[4px] border border-[var(--color-border)] px-3 text-left text-sm font-normal"></label><label class="block text-xs font-semibold text-[var(--color-text)]">نشانی کامل<textarea formControlName="line"  rows="3" class="mt-2 w-full rounded-[4px] border border-[var(--color-border)] p-3 text-sm font-normal"></textarea></label><div class="flex justify-end gap-2 pt-2"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-[4px] border border-[var(--color-border)] px-4 py-2.5 text-sm">انصراف</button><button type="submit" [disabled]="saving() || form.invalid || cityLoading()" class="rounded-[4px] bg-[var(--color-primary)] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-40">{{ saving() ? 'در حال ذخیره...' : 'ذخیره نشانی' }}</button></div></form></section></div> }
    </section>
  `,
  styles: [`
    :host { display:block; min-width:0; }
    .account-page { color:var(--color-text); }
    .account-page > div:first-child { margin-bottom:1.5rem !important; padding:.5rem .25rem 1.2rem; border-bottom:1px solid var(--color-border); }
    .account-page > div:first-child > p:first-child { color:var(--color-primary) !important; font-size:.7rem !important; font-weight:700; }
    .account-page h1 { margin-top:.25rem !important; color:var(--color-heading) !important; font-size:clamp(1.35rem,2.4vw,1.7rem) !important; font-weight:800; line-height:1.6; }
    .account-page > div:first-child > p:last-child { color:var(--color-text-muted) !important; font-size:.8rem; line-height:1.9; }
    .account-page [class*="rounded-2xl"], .account-page [class*="rounded-xl"], .account-page [class*="rounded-lg"] { border-radius:4px !important; box-shadow:none !important; }
    .account-page [class*="bg-white"] { background:var(--color-card-background) !important; }
    .account-page [class*="border-slate-200"], .account-page [class*="border-slate-100"] { border-color:var(--color-border) !important; }
    .account-page [class*="text-slate-900"], .account-page [class*="text-slate-800"] { color:var(--color-heading) !important; }
    .account-page [class*="text-slate-700"], .account-page [class*="text-slate-600"] { color:var(--color-text) !important; }
    .account-page [class*="text-slate-500"], .account-page [class*="text-slate-400"] { color:var(--color-text-muted) !important; }
    .account-page [class*="bg-indigo-600"] { background:var(--color-primary) !important; color:var(--color-on-primary) !important; }
    .account-page [class*="text-indigo-600"], .account-page [class*="text-indigo-700"] { color:var(--color-primary) !important; }
    .account-page [class*="border-indigo-"] { border-color:var(--color-border) !important; }
    .account-page input, .account-page select, .account-page textarea { border-radius:4px !important; border-color:var(--color-border) !important; background:var(--color-card-background); color:var(--color-text); }
`],
})
export class AddressesPage {
  private readonly api = inject(CustomerApiService);
  private cityRequestNumber = 0;
  protected readonly addresses = signal<CustomerAddress[]>([]);
  protected readonly provinces = signal<CustomerProvince[]>([]);
  protected readonly cities = signal<CustomerCity[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly cityLoading = signal(false);
  protected readonly pageError = signal('');
  protected readonly showEditor = signal(false);
  protected readonly editingAddress = signal<CustomerAddress | null>(null);
  protected readonly saving = signal(false);
  protected readonly busyId = signal<number | null>(null);
  protected readonly deleteConfirmId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly form = new FormGroup({
    provinceId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cityId: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    receiverName: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    receiverPhone: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    postalCode: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    line: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });

  constructor() {
    this.form.controls.cityId.disable({ emitEvent: false });
    this.load();
  }

  private load(): void {
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getAddresses().subscribe({
      next: (items) => { this.addresses.set(items); this.isLoading.set(false); },
      error: (error: unknown) => { this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت نشانی‌ها انجام نشد.')); },
    });
    this.api.getProvinces().subscribe({
      next: (items) => this.provinces.set(items),
      error: (error: unknown) => this.pageError.set(this.errorMessage(error, 'دریافت استان‌ها انجام نشد.')),
    });
  }

  protected startCreate(): void {
    this.editingAddress.set(null);
    this.cities.set([]);
    this.form.reset({ provinceId: '', cityId: '', receiverName: '', receiverPhone: '', postalCode: '', line: '' });
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected onProvinceChanged(): void {
    const provinceId = Number(this.form.controls.provinceId.value);
    const requestId = ++this.cityRequestNumber;
    this.form.controls.cityId.setValue('');
    this.form.controls.cityId.disable({ emitEvent: false });
    this.cities.set([]);
    if (!Number.isInteger(provinceId) || provinceId < 1) { this.cityLoading.set(false); return; }
    this.cityLoading.set(true);
    this.api.getCities(provinceId).subscribe({
      next: (items) => { if (requestId !== this.cityRequestNumber) return; this.cities.set(items); this.cityLoading.set(false); if (items.length) this.form.controls.cityId.enable({ emitEvent: false }); },
      error: (error: unknown) => { if (requestId !== this.cityRequestNumber) return; this.cityLoading.set(false); this.editorError.set(this.errorMessage(error, 'دریافت شهرها انجام نشد.')); },
    });
  }

  protected editAddress(item: CustomerAddress): void {
    if (this.busyId() !== null || this.saving()) return;
    this.editingAddress.set(item);
    this.editorError.set('');
    const requestId = ++this.cityRequestNumber;
    this.form.controls.cityId.disable({ emitEvent: false });
    this.cityLoading.set(true);
    this.api.getCities(item.provinceId).subscribe({
      next: (cities) => {
        if (requestId !== this.cityRequestNumber) return;
        this.cities.set(cities);
        this.cityLoading.set(false);
        this.form.controls.cityId.enable({ emitEvent: false });
        this.form.reset({ provinceId: item.provinceId.toString(), cityId: item.cityId.toString(), receiverName: item.receiverName, receiverPhone: item.receiverPhone, postalCode: item.postalCode, line: item.line });
        this.showEditor.set(true);
      },
      error: (error: unknown) => { if (requestId !== this.cityRequestNumber) return; this.cityLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت شهرهای نشانی انجام نشد.')); },
    });
  }

  protected saveAddress(): void {
    if (this.saving() || this.form.invalid || this.cityLoading()) return;
    const value = this.form.getRawValue();
    const cityId = Number(value.cityId);
    if (!Number.isInteger(cityId) || cityId < 1) { this.editorError.set('لطفاً یک شهر معتبر انتخاب کنید.'); return; }
    const request = { cityId, receiverName: value.receiverName.trim(), receiverPhone: value.receiverPhone.trim(), postalCode: value.postalCode.trim(), line: value.line.trim() };
    this.saving.set(true);
    this.editorError.set('');
    const current = this.editingAddress();
    const operation = current ? this.api.editAddress(current.id, { ...request, rowVersion: current.rowVersion } as EditAddressRequest) : this.api.createAddress(request);
    operation.subscribe({
      next: () => { this.saving.set(false); this.showEditor.set(false); this.load(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره نشانی انجام نشد.')); },
    });
  }

  protected deleteAddress(item: CustomerAddress): void {
    if (this.busyId() !== null) return;
    if (this.deleteConfirmId() !== item.id) { this.deleteConfirmId.set(item.id); return; }
    this.busyId.set(item.id);
    this.api.deleteAddress(item.id).subscribe({
      next: () => { this.busyId.set(null); this.deleteConfirmId.set(null); this.load(); },
      error: (error: unknown) => { this.busyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف نشانی انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) this.showEditor.set(false); }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای مدیریت نشانی‌ها باید با حساب مشتری وارد شوید.';
      if (error.status === 409) return error.error?.detail ?? 'نشانی هم‌زمان تغییر کرده است؛ دوباره دریافت کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
