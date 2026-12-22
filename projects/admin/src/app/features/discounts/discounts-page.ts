import { HttpErrorResponse } from '@angular/common/http';
import { JalaliDatePickerComponent } from '../../shared/date-picker/jalali-date-picker.component';
import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DiscountsApiService } from '../../core/discounts/discounts-api.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import {
  CustomerLookup,
  DiscountAudience,
  DiscountDetails,
  DiscountListItem,
  DiscountProduct,
  DiscountCategory,
  DiscountProductScope,
  DiscountType,
  DiscountUsage,
  SaveDiscountRequest,
} from '../../core/discounts/discounts.models';

@Component({
  selector: 'app-discounts-page',
  imports: [ReactiveFormsModule, JalaliDatePickerComponent, HasPermissionDirective],
  template: `
    <section>
      <div class="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><p class="text-sm font-semibold text-indigo-600">بازاریابی فروشگاه</p><h1 class="mt-2 text-2xl font-bold text-slate-900">کدهای تخفیف</h1><p class="mt-2 text-sm leading-7 text-slate-500">کدهای تخفیف عمومی یا اختصاصی، محدودیت مصرف و محصولات مشمول را مدیریت کنید.</p></div><button *appHasPermission="'discounts.manage'" type="button" (click)="startCreate()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white">ایجاد کد تخفیف</button></div>
      @if (pageError()) { <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ pageError() }}</div> }
      <section class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><form [formGroup]="filterForm" (ngSubmit)="applyFilters()" class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_200px_auto]"><label class="block text-xs font-semibold text-slate-500">جست‌وجوی کد تخفیف<input formControlName="search"  placeholder="مثلاً WINTER20" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal" dir="ltr"></label><label class="block text-xs font-semibold text-slate-500">وضعیت<select formControlName="status" class="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-normal"><option value="all">همه</option><option value="active">فعال</option><option value="inactive">غیرفعال</option></select></label><div class="flex items-end gap-2"><button type="submit" [disabled]="isLoading()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white disabled:opacity-50">فیلتر</button><button type="button" (click)="clearFilters()" [disabled]="isLoading()" class="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold disabled:opacity-50">پاک‌کردن</button></div></form></section>
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div class="flex items-center justify-between border-b border-slate-100 px-5 py-4"><h2 class="font-bold text-slate-900">فهرست کدها</h2><span class="text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} کد</span></div>
        @if (isLoading()) { <div class="p-6 text-sm text-slate-500">در حال دریافت کدهای تخفیف...</div> }
        @else if (discounts().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[900px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">کد</th><th class="px-4 py-4">نوع تخفیف</th><th class="px-4 py-4">مخاطب / محصولات</th><th class="px-4 py-4">مصرف</th><th class="px-4 py-4">اعتبار</th><th class="px-4 py-4">وضعیت</th><th class="px-5 py-4">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">@for (item of discounts(); track item.id) { <tr><td class="px-5 py-4"><p class="font-bold text-slate-800" dir="ltr">{{ item.code }}</p><p class="mt-1 max-w-xs truncate text-[11px] text-slate-400">{{ item.description || 'بدون توضیح' }}</p></td><td class="px-4 py-4 text-sm text-slate-600">{{ typeLabel(item.type) }} · {{ formatMoney(item.value) }}{{ item.type === 'Percentage' ? '٪' : '' }}</td><td class="px-4 py-4 text-xs text-slate-600">{{ audienceLabel(item.audience) }}<p class="mt-1 text-[11px] text-slate-400">{{ scopeLabel(item.productScope) }}</p></td><td class="px-4 py-4 text-sm text-slate-600">{{ item.usedCount }} / {{ item.totalUsageLimit ?? '∞' }}</td><td class="px-4 py-4 text-xs text-slate-500">{{ dateRange(item) }}</td><td class="px-4 py-4"><button *appHasPermission="'discounts.manage'" type="button" (click)="toggleDiscountActive(item)" [disabled]="statusBusyId() === item.id" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ statusBusyId() === item.id ? '...' : (item.isActive ? 'فعال' : 'غیرفعال') }}</button></td><td class="px-5 py-4"><div class="flex gap-2"><button *appHasPermission="'discounts.manage'" type="button" (click)="editDiscount(item)" [disabled]="editorLoadingId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">ویرایش</button><button type="button" (click)="openUsages(item)" [disabled]="usageLoading()" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs text-indigo-700 disabled:opacity-40">مصرف‌ها</button>@if (deleteConfirmId() === item.id) { <button *appHasPermission="'discounts.manage'" type="button" (click)="deleteDiscount(item)" [disabled]="deleteBusyId() === item.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white disabled:opacity-40">تأیید</button> } @else { <button *appHasPermission="'discounts.manage'" type="button" (click)="deleteConfirmId.set(item.id)" [disabled]="deleteBusyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">حذف</button> }</div></td></tr> }</tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (item of discounts(); track item.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-start justify-between gap-3"><div><p class="font-bold text-slate-800" dir="ltr">{{ item.code }}</p><p class="mt-1 text-xs text-slate-500">{{ typeLabel(item.type) }} · {{ formatMoney(item.value) }}{{ item.type === 'Percentage' ? '٪' : '' }}</p></div><button *appHasPermission="'discounts.manage'" type="button" (click)="toggleDiscountActive(item)" [disabled]="statusBusyId() === item.id" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-2.5 py-1 text-[11px] font-semibold disabled:opacity-50">{{ statusBusyId() === item.id ? '...' : (item.isActive ? 'فعال' : 'غیرفعال') }}</button></div><div class="mt-3 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 text-xs"><div><p class="text-slate-400">مصرف</p><p class="mt-1 font-semibold">{{ item.usedCount }} / {{ item.totalUsageLimit ?? '∞' }}</p></div><div><p class="text-slate-400">مخاطب</p><p class="mt-1 font-semibold">{{ audienceLabel(item.audience) }}</p></div><div class="col-span-2"><p class="text-slate-400">محدوده کالاها</p><p class="mt-1 font-semibold">{{ scopeLabel(item.productScope) }}</p></div></div><div class="mt-3 flex flex-wrap gap-2"><button *appHasPermission="'discounts.manage'" type="button" (click)="editDiscount(item)" [disabled]="editorLoadingId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">ویرایش</button><button type="button" (click)="openUsages(item)" [disabled]="usageLoading()" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs text-indigo-700">مصرف‌ها</button><button *appHasPermission="'discounts.manage'" type="button" (click)="deleteConfirmId.set(item.id)" [disabled]="deleteBusyId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600">حذف</button>@if (deleteConfirmId() === item.id) { <button *appHasPermission="'discounts.manage'" type="button" (click)="deleteDiscount(item)" [disabled]="deleteBusyId() === item.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white">تأیید حذف</button> }</div></article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ currentPage() }} از {{ totalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changePage(currentPage()-1)" [disabled]="currentPage()<=1 || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changePage(currentPage()+1)" [disabled]="currentPage()>=totalPages() || isLoading()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">کد تخفیفی پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">فیلترها را تغییر دهید یا کد جدیدی بسازید.</p></div> }
      </section>

      @if (showEditor()) {
        <div class="fixed inset-0 z-[80] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="فرم کد تخفیف"><section class="mx-auto my-4 max-w-4xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
          <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">مدیریت تخفیف</p><h2 class="mt-1 text-xl font-bold text-slate-900">{{ editingDiscount() ? 'ویرایش کد تخفیف' : 'ایجاد کد تخفیف' }}</h2></div><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>
          @if (editorError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ editorError() }}</p> }
          <form [formGroup]="form" (ngSubmit)="saveDiscount()" class="mt-5 space-y-5">
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-xs font-semibold text-slate-600">کد تخفیف<input formControlName="code"  [readOnly]="codeLocked()" dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal uppercase" placeholder="WINTER20"></label>
              <label class="block text-xs font-semibold text-slate-600">نوع تخفیف<select formControlName="type" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"><option value="Percentage">درصدی</option><option value="FixedAmount">مبلغ ثابت</option></select></label>
              <label class="block text-xs font-semibold text-slate-600">مقدار تخفیف<input formControlName="value" type="number" step="any"   class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" dir="ltr"></label>
              <label class="block text-xs font-semibold text-slate-600">سقف مبلغ تخفیف (اختیاری)<input formControlName="maxDiscountAmount" type="number" step="any"   [readOnly]="form.controls.type.value !== 'Percentage'" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal read-only:bg-slate-50" dir="ltr"></label>
              <label class="block text-xs font-semibold text-slate-600">حداقل مبلغ اقلام (اختیاری)<input formControlName="minItemsTotal" type="number" step="any"   class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" dir="ltr"></label>
              <label class="block text-xs font-semibold text-slate-600">سقف کل استفاده<input formControlName="totalUsageLimit" type="number" step="any"  class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" dir="ltr" placeholder="بدون محدودیت"></label>
              <label class="block text-xs font-semibold text-slate-600">سقف استفاده هر کاربر<input formControlName="perUserLimit" type="number" step="any"  class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal" dir="ltr" placeholder="بدون محدودیت"></label>
              <label class="block text-xs font-semibold text-slate-600">شروع اعتبار<app-jalali-date-picker class="mt-2 block" [showTime]="true" [value]="form.controls.startsAt.value" (valueChange)="form.controls.startsAt.setValue($event)" /></label>
              <label class="block text-xs font-semibold text-slate-600">پایان اعتبار<app-jalali-date-picker class="mt-2 block" [showTime]="true" [value]="form.controls.endsAt.value" (valueChange)="form.controls.endsAt.setValue($event)" /></label>
            </div>
            <label class="block text-xs font-semibold text-slate-600">توضیحات<textarea formControlName="description"  rows="2" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-sm font-normal"></textarea></label>
            <div class="grid gap-3 sm:grid-cols-3"><label class="block text-xs font-semibold text-slate-600">مخاطب<select formControlName="audience" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"><option value="AllCustomers">همه مشتریان</option><option value="SpecificUsers">مشتریان انتخاب‌شده</option></select></label><label class="block text-xs font-semibold text-slate-600">محدوده کالاها<select formControlName="productScope" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm font-normal"><option value="AllProducts">همه محصولات</option><option value="SelectedProducts">محصولات انتخاب‌شده</option></select></label><label class="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-semibold text-slate-700"><input type="checkbox" formControlName="isActive" class="size-4 accent-indigo-600"> کد تخفیف فعال باشد</label></div>
            @if (form.controls.audience.value === 'SpecificUsers') {
              <section class="rounded-xl border border-slate-200 p-4"><div class="flex items-center justify-between gap-2"><div><h3 class="text-sm font-bold text-slate-800">مشتریان مجاز</h3><p class="mt-1 text-xs text-slate-500">{{ selectedUsers().length }} مشتری انتخاب شده</p></div></div><div class="mt-3 flex gap-2"><input [value]="customerQuery()" [disabled]="customerLoading() || saving()" (input)="customerQuery.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); searchCustomers()" placeholder="نام یا شماره موبایل" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-xs"><button type="button" (click)="searchCustomers()" [disabled]="customerLoading()" class="rounded-lg border border-slate-200 px-4 text-xs disabled:opacity-40">جست‌وجو</button></div>@if (customerLoading()) { <p class="mt-3 text-xs text-slate-400">در حال جست‌وجو...</p> }<div class="mt-3 grid gap-2 sm:grid-cols-2">@for (customer of customerResults(); track customer.id) { <label class="flex items-center gap-2 rounded-lg bg-slate-50 p-2 text-xs"><input type="checkbox" [checked]="hasUser(customer.id)" (change)="toggleUser(customer, $any($event.target).checked)" class="size-4 accent-indigo-600"><span class="min-w-0"><span class="block font-semibold text-slate-700">{{ customer.fullName }}</span><span class="text-[10px] text-slate-400" dir="ltr">{{ customer.phoneNumber || 'بدون شماره' }}</span></span></label> }</div><div class="mt-3 flex flex-wrap gap-2">@for (customer of selectedUsers(); track customer.id) { <button *appHasPermission="'discounts.manage'" type="button" (click)="toggleUser(customer, false)" class="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[11px] text-indigo-700">{{ customer.fullName }} ×</button> }</div></section>
            }
            @if (form.controls.productScope.value === 'SelectedProducts') {
              <section class="space-y-5 rounded-xl border border-slate-200 p-4">
                <div><h3 class="text-sm font-bold text-slate-800">محدوده کالاهای مشمول</h3><p class="mt-1 text-xs leading-6 text-slate-500">می‌توانید یک یا چند محصول، دسته‌بندی یا برند انتخاب کنید. تخفیف برای کالاهایی اعمال می‌شود که با حداقل یکی از انتخاب‌ها مطابقت داشته باشند. انتخاب دسته‌بندی شامل زیر‌دسته‌های آن هم می‌شود.</p><p class="mt-2 text-xs font-semibold text-indigo-700">{{ selectedProducts().length }} محصول · {{ selectedCategories().length }} دسته‌بندی · {{ selectedBrands().length }} برند انتخاب شده</p></div>
                <div class="grid gap-4 lg:grid-cols-3">
                  <section class="min-w-0 rounded-lg bg-slate-50 p-3"><h4 class="text-xs font-bold text-slate-700">محصولات</h4><div class="mt-2 flex gap-2"><input [value]="productQuery()" [disabled]="productLoading() || saving()" (input)="productQuery.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); searchProducts()" placeholder="نام محصول" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs"><button type="button" (click)="searchProducts()" [disabled]="productLoading()" class="rounded-lg border border-slate-200 bg-white px-3 text-xs disabled:opacity-40">{{ productLoading() ? '...' : 'جست‌وجو' }}</button></div>@if (productLoading()) { <p class="mt-2 text-[11px] text-slate-400">در حال جست‌وجو...</p> }<div class="mt-2 max-h-44 space-y-1 overflow-y-auto">@for (product of productResults(); track product.id) { <label class="flex cursor-pointer items-center gap-2 rounded-md bg-white p-2 text-xs"><input type="checkbox" [checked]="hasProduct(product.id)" (change)="toggleProduct(product, $any($event.target).checked)" [disabled]="saving()" class="size-4 accent-indigo-600"><span class="font-semibold text-slate-700">{{ product.name }}</span></label> } @empty { @if (!productLoading()) { <p class="p-2 text-[11px] text-slate-400">محصولی برای نمایش نیست.</p> } }</div><div class="mt-2 flex flex-wrap gap-1">@for (product of selectedProducts(); track product.id) { <button type="button" (click)="toggleProduct(product, false)" [disabled]="saving()" class="rounded-md bg-indigo-100 px-2 py-1 text-[10px] text-indigo-800">{{ product.name }} ×</button> }</div></section>
                  <section class="min-w-0 rounded-lg bg-slate-50 p-3"><h4 class="text-xs font-bold text-slate-700">دسته‌بندی‌ها</h4><div class="mt-2 flex gap-2"><input [value]="categoryQuery()" [disabled]="categoryLoading() || saving()" (input)="categoryQuery.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); searchCategories()" placeholder="نام دسته‌بندی" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs"><button type="button" (click)="searchCategories()" [disabled]="categoryLoading()" class="rounded-lg border border-slate-200 bg-white px-3 text-xs disabled:opacity-40">{{ categoryLoading() ? '...' : 'جست‌وجو' }}</button></div>@if (categoryLoading()) { <p class="mt-2 text-[11px] text-slate-400">در حال جست‌وجو...</p> }<div class="mt-2 max-h-44 space-y-1 overflow-y-auto">@for (category of categoryResults(); track category.id) { <label class="flex cursor-pointer items-start gap-2 rounded-md bg-white p-2 text-xs"><input type="checkbox" [checked]="hasCategory(category.id)" (change)="toggleCategory(category, $any($event.target).checked)" [disabled]="saving()" class="mt-0.5 size-4 accent-indigo-600"><span class="min-w-0"><span class="block font-semibold text-slate-700">{{ category.name }}</span><span class="mt-0.5 block text-[10px] text-slate-400">{{ category.path }}</span></span></label> } @empty { @if (!categoryLoading()) { <p class="p-2 text-[11px] text-slate-400">دسته‌بندی‌ای برای نمایش نیست.</p> } }</div><div class="mt-2 flex flex-wrap gap-1">@for (category of selectedCategories(); track category.id) { <button type="button" (click)="toggleCategory(category, false)" [disabled]="saving()" class="rounded-md bg-indigo-100 px-2 py-1 text-[10px] text-indigo-800">{{ category.name }} ×</button> }</div></section>
                  <section class="min-w-0 rounded-lg bg-slate-50 p-3"><h4 class="text-xs font-bold text-slate-700">برندها</h4><div class="mt-2 flex gap-2"><input [value]="brandQuery()" [disabled]="brandLoading() || saving()" (input)="brandQuery.set($any($event.target).value)" (keydown.enter)="$event.preventDefault(); searchBrands()" placeholder="نام برند" class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs"><button type="button" (click)="searchBrands()" [disabled]="brandLoading()" class="rounded-lg border border-slate-200 bg-white px-3 text-xs disabled:opacity-40">{{ brandLoading() ? '...' : 'جست‌وجو' }}</button></div>@if (brandLoading()) { <p class="mt-2 text-[11px] text-slate-400">در حال جست‌وجو...</p> }<div class="mt-2 max-h-44 space-y-1 overflow-y-auto">@for (brand of brandResults(); track brand.id) { <label class="flex cursor-pointer items-center gap-2 rounded-md bg-white p-2 text-xs"><input type="checkbox" [checked]="hasBrand(brand.id)" (change)="toggleBrand(brand, $any($event.target).checked)" [disabled]="saving()" class="size-4 accent-indigo-600"><span class="font-semibold text-slate-700">{{ brand.name }}</span></label> } @empty { @if (!brandLoading()) { <p class="p-2 text-[11px] text-slate-400">برندی برای نمایش نیست.</p> } }</div><div class="mt-2 flex flex-wrap gap-1">@for (brand of selectedBrands(); track brand.id) { <button type="button" (click)="toggleBrand(brand, false)" [disabled]="saving()" class="rounded-md bg-indigo-100 px-2 py-1 text-[10px] text-indigo-800">{{ brand.name }} ×</button> }</div></section>
                </div>
              </section>
            }
            <div class="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" (click)="closeEditor()" [disabled]="saving()" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold disabled:opacity-40">انصراف</button><button *appHasPermission="'discounts.manage'" type="submit" [disabled]="saving() || form.invalid" class="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : 'ذخیره کد تخفیف' }}</button></div>
          </form>
        </section></div>
      }

      @if (usageDiscount(); as item) {
        <div class="fixed inset-0 z-[85] overflow-y-auto bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="سوابق مصرف کد تخفیف"><section class="mx-auto my-8 max-w-2xl rounded-2xl bg-white p-5 shadow-xl"><div class="flex items-start justify-between"><div><h2 class="text-lg font-bold text-slate-900">سوابق مصرف {{ item.code }}</h2><p class="mt-1 text-xs text-slate-500">سفارش‌هایی که این کد روی آن‌ها اعمال شده است.</p></div><button type="button" (click)="usageDiscount.set(null)" [disabled]="usageLoading()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40">بستن</button></div>@if (usageLoading()) { <p class="py-8 text-sm text-slate-500">در حال دریافت سوابق...</p> } @else if (usageError()) { <div class="py-6 text-center"><p role="alert" class="text-sm text-rose-700">{{ usageError() }}</p><button type="button" (click)="loadUsagePage()" class="mt-3 rounded-lg border border-slate-200 px-4 py-2 text-xs">تلاش دوباره</button></div> } @else if (usageItems().length) { <div class="mt-4 divide-y divide-slate-100">@for (usage of usageItems(); track usage.orderId) { <div class="flex items-center justify-between gap-3 py-3"><div><p class="text-sm font-semibold text-slate-800">سفارش #{{ usage.orderId }}</p><p class="mt-1 text-xs text-slate-400">کاربر {{ usage.userId }} · {{ formatDate(usage.createdAt) }}</p><p class="mt-1 text-[11px] text-slate-500">{{ usageStatusLabel(usage.status) }}</p></div><div class="text-left text-xs"><p class="font-semibold">{{ formatMoney(usage.discountAmount) }} تخفیف</p><p class="mt-1 text-slate-400">مبلغ سفارش {{ formatMoney(usage.total) }}</p></div></div> }</div><div class="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><span class="text-[11px] text-slate-500">{{ usageTotalCount() }} مورد · صفحه {{ usagePage() }} از {{ usageTotalPages() }}</span><div class="flex gap-2"><button type="button" (click)="changeUsagePage(usagePage()-1)" [disabled]="usagePage() <= 1 || usageLoading()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه قبل">→</button><button type="button" (click)="changeUsagePage(usagePage()+1)" [disabled]="usagePage() >= usageTotalPages() || usageLoading()" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40" aria-label="صفحه بعد">←</button></div></div> } @else { <p class="py-8 text-center text-sm text-slate-500">سابقه مصرفی وجود ندارد.</p> }</section></div>
      }
    </section>
  `,
})
export class DiscountsPage {
  private readonly api = inject(DiscountsApiService);
  private requestNumber = 0;

  protected readonly filterForm = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    status: new FormControl('all', { nonNullable: true }),
  });
  protected readonly form = new FormGroup({
    code: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3), Validators.maxLength(32), Validators.pattern(/^[a-zA-Z0-9_-]+$/)] }),
    description: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(200)] }),
    type: new FormControl<DiscountType>('Percentage', { nonNullable: true, validators: [Validators.required] }),
    value: new FormControl(0, { nonNullable: true, validators: [Validators.required] }),
    maxDiscountAmount: new FormControl('', { nonNullable: true }),
    minItemsTotal: new FormControl('', { nonNullable: true }),
    startsAt: new FormControl('', { nonNullable: true }),
    endsAt: new FormControl('', { nonNullable: true }),
    totalUsageLimit: new FormControl('', { nonNullable: true }),
    perUserLimit: new FormControl('', { nonNullable: true }),
    audience: new FormControl<DiscountAudience>('AllCustomers', { nonNullable: true }),
    productScope: new FormControl<DiscountProductScope>('AllProducts', { nonNullable: true }),
    isActive: new FormControl(true, { nonNullable: true }),
  });
  protected readonly discounts = signal<DiscountListItem[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly pageError = signal('');
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly totalPages = signal(1);
  protected readonly showEditor = signal(false);
  protected readonly editingDiscount = signal<DiscountDetails | null>(null);
  protected readonly editorLoadingId = signal<number | null>(null);
  protected readonly editorError = signal('');
  protected readonly saving = signal(false);
  protected readonly deleteConfirmId = signal<number | null>(null);
  protected readonly statusBusyId = signal<number | null>(null);
  protected readonly deleteBusyId = signal<number | null>(null);
  protected readonly selectedUsers = signal<CustomerLookup[]>([]);
  protected readonly selectedProducts = signal<DiscountProduct[]>([]);
  protected readonly selectedCategories = signal<DiscountCategory[]>([]);
  protected readonly selectedBrands = signal<DiscountProduct[]>([]);
  protected readonly customerResults = signal<CustomerLookup[]>([]);
  protected readonly productResults = signal<DiscountProduct[]>([]);
  protected readonly categoryResults = signal<DiscountCategory[]>([]);
  protected readonly brandResults = signal<DiscountProduct[]>([]);
  protected readonly customerQuery = signal('');
  protected readonly productQuery = signal('');
  protected readonly categoryQuery = signal('');
  protected readonly brandQuery = signal('');
  protected readonly customerLoading = signal(false);
  protected readonly productLoading = signal(false);
  protected readonly categoryLoading = signal(false);
  protected readonly brandLoading = signal(false);
  protected readonly usageDiscount = signal<DiscountListItem | null>(null);
  protected readonly usageItems = signal<DiscountUsage[]>([]);
  protected readonly usageLoading = signal(false);
  protected readonly usageError = signal('');
  protected readonly usagePage = signal(1);
  protected readonly usageTotalPages = signal(1);
  protected readonly usageTotalCount = signal(0);

  constructor() { this.loadDiscounts(); }

  protected applyFilters(): void { this.currentPage.set(1); this.loadDiscounts(); }
  protected clearFilters(): void { this.filterForm.reset({ search: '', status: 'all' }); this.currentPage.set(1); this.loadDiscounts(); }
  protected changePage(page: number): void { if (page < 1 || page > this.totalPages() || this.isLoading()) return; this.currentPage.set(page); this.loadDiscounts(); }

  protected loadDiscounts(): void {
    const requestId = ++this.requestNumber;
    const value = this.filterForm.getRawValue();
    this.isLoading.set(true);
    this.pageError.set('');
    this.api.getPaged(this.currentPage(), 20, value.search.trim(), value.status === 'all' ? undefined : value.status === 'active').subscribe({
      next: (result) => { if (requestId !== this.requestNumber) return; this.discounts.set(result.items); this.totalCount.set(result.totalCount); this.totalPages.set(Math.max(1, result.totalPages)); this.isLoading.set(false); },
      error: (error: unknown) => { if (requestId !== this.requestNumber) return; this.isLoading.set(false); this.pageError.set(this.errorMessage(error, 'دریافت کدهای تخفیف انجام نشد.')); },
    });
  }

  protected startCreate(): void {
    this.editingDiscount.set(null);
    this.form.reset({ code: '', description: '', type: 'Percentage', value: 0, maxDiscountAmount: '', minItemsTotal: '', startsAt: '', endsAt: '', totalUsageLimit: '', perUserLimit: '', audience: 'AllCustomers', productScope: 'AllProducts', isActive: true });
    this.form.controls.code.enable();
    this.selectedUsers.set([]);
    this.selectedProducts.set([]);
    this.selectedCategories.set([]);
    this.selectedBrands.set([]);
    this.customerResults.set([]);
    this.productResults.set([]);
    this.categoryResults.set([]);
    this.brandResults.set([]);
    this.productQuery.set(''); this.categoryQuery.set(''); this.brandQuery.set('');
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected toggleDiscountActive(item: DiscountListItem): void {
    if (this.statusBusyId() !== null) return;
    this.statusBusyId.set(item.id);
    this.api.getById(item.id).subscribe({
      next: (detail) => this.api.edit(item.id, {
        code: detail.code, description: detail.description, type: detail.type, value: detail.value,
        maxDiscountAmount: detail.maxDiscountAmount, minItemsTotal: detail.minItemsTotal,
        startsAt: detail.startsAt, endsAt: detail.endsAt, totalUsageLimit: detail.totalUsageLimit,
        perUserLimit: detail.perUserLimit, audience: detail.audience, productScope: detail.productScope,
        userIds: detail.users.map((user) => user.id), productIds: detail.products.map((product) => product.id),
        categoryIds: detail.categories.map((category) => category.id), brandIds: detail.brands.map((brand) => brand.id),
        isActive: !detail.isActive, rowVersion: detail.rowVersion,
      }).subscribe({
        next: () => { this.statusBusyId.set(null); this.loadDiscounts(); },
        error: (error: unknown) => { this.statusBusyId.set(null); this.pageError.set(this.errorMessage(error, 'تغییر وضعیت کد تخفیف انجام نشد.')); },
      }),
      error: (error: unknown) => { this.statusBusyId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت اطلاعات کد تخفیف انجام نشد.')); },
    });
  }

  protected editDiscount(item: DiscountListItem): void {
    if (this.editorLoadingId() !== null || this.saving()) return;
    this.editorLoadingId.set(item.id);
    this.api.getById(item.id).subscribe({
      next: (detail) => {
        this.editorLoadingId.set(null);
        this.editingDiscount.set(detail);
        this.form.reset({
          code: detail.code,
          description: detail.description ?? '',
          type: detail.type,
          value: detail.value,
          maxDiscountAmount: detail.maxDiscountAmount?.toString() ?? '',
          minItemsTotal: detail.minItemsTotal?.toString() ?? '',
          startsAt: this.toLocalInput(detail.startsAt),
          endsAt: this.toLocalInput(detail.endsAt),
          totalUsageLimit: detail.totalUsageLimit?.toString() ?? '',
          perUserLimit: detail.perUserLimit?.toString() ?? '',
          audience: detail.audience,
          productScope: detail.productScope,
          isActive: detail.isActive,
        });
        if (detail.usedCount > 0) this.form.controls.code.disable();
        else this.form.controls.code.enable();
        this.selectedUsers.set(detail.users.map((user) => ({ id: user.id, fullName: user.fullName, phoneNumber: user.phoneNumber })));
        this.selectedProducts.set(detail.products.map((product) => ({ ...product })));
        this.selectedCategories.set(detail.categories.map((category) => ({ ...category, parentId: null, path: category.name })));
        this.selectedBrands.set(detail.brands.map((brand) => ({ ...brand })));
        this.editorError.set('');
        this.showEditor.set(true);
      },
      error: (error: unknown) => { this.editorLoadingId.set(null); this.pageError.set(this.errorMessage(error, 'دریافت اطلاعات کد تخفیف انجام نشد.')); },
    });
  }

  protected codeLocked(): boolean { return !!this.editingDiscount() && this.form.controls.code.disabled; }

  protected searchCustomers(): void {
    if (this.customerLoading()) return;
    this.customerLoading.set(true);
    this.api.searchCustomers(this.customerQuery(), 1, 10).subscribe({
      next: (result) => { this.customerResults.set(result.items); this.customerLoading.set(false); },
      error: (error: unknown) => { this.customerLoading.set(false); this.editorError.set(this.errorMessage(error, 'جست‌وجوی مشتریان انجام نشد.')); },
    });
  }

  protected searchProducts(): void {
    if (this.productLoading()) return;
    this.productLoading.set(true);
    this.api.searchProducts(this.productQuery()).subscribe({
      next: (result) => { this.productResults.set(result); this.productLoading.set(false); },
      error: (error: unknown) => { this.productLoading.set(false); this.editorError.set(this.errorMessage(error, 'جست‌وجوی محصولات انجام نشد.')); },
    });
  }

  protected searchCategories(): void {
    if (this.categoryLoading()) return;
    this.categoryLoading.set(true);
    this.api.searchCategories(this.categoryQuery()).subscribe({
      next: (result) => { this.categoryResults.set(result); this.categoryLoading.set(false); },
      error: (error: unknown) => { this.categoryLoading.set(false); this.editorError.set(this.errorMessage(error, 'جست‌وجوی دسته‌بندی‌ها انجام نشد.')); },
    });
  }

  protected searchBrands(): void {
    if (this.brandLoading()) return;
    this.brandLoading.set(true);
    this.api.searchBrands(this.brandQuery()).subscribe({
      next: (result) => { this.brandResults.set(result); this.brandLoading.set(false); },
      error: (error: unknown) => { this.brandLoading.set(false); this.editorError.set(this.errorMessage(error, 'جست‌وجوی برندها انجام نشد.')); },
    });
  }

  protected hasUser(id: number): boolean { return this.selectedUsers().some((user) => user.id === id); }
  protected hasProduct(id: number): boolean { return this.selectedProducts().some((product) => product.id === id); }
  protected hasCategory(id: number): boolean { return this.selectedCategories().some((category) => category.id === id); }
  protected hasBrand(id: number): boolean { return this.selectedBrands().some((brand) => brand.id === id); }
  protected toggleUser(user: CustomerLookup, checked: boolean): void {
    if (this.saving()) return;
    this.selectedUsers.update((current) => checked ? current.some((item) => item.id === user.id) ? current : [...current, user] : current.filter((item) => item.id !== user.id));
  }
  protected toggleProduct(product: DiscountProduct, checked: boolean): void {
    if (this.saving()) return;
    this.selectedProducts.update((current) => checked ? current.some((item) => item.id === product.id) ? current : [...current, { id: product.id, name: product.name }] : current.filter((item) => item.id !== product.id));
  }
  protected toggleCategory(category: DiscountCategory, checked: boolean): void {
    if (this.saving()) return;
    this.selectedCategories.update((current) => checked ? current.some((item) => item.id === category.id) ? current : [...current, category] : current.filter((item) => item.id !== category.id));
  }
  protected toggleBrand(brand: DiscountProduct, checked: boolean): void {
    if (this.saving()) return;
    this.selectedBrands.update((current) => checked ? current.some((item) => item.id === brand.id) ? current : [...current, brand] : current.filter((item) => item.id !== brand.id));
  }

  protected saveDiscount(): void {
    if (this.saving() || this.form.invalid) return;
    const value = this.form.getRawValue();
    const optionalNumber = (input: string): number | null => input.trim() ? Number(input) : null;
    const amount = Number(value.value);
    const maxDiscount = optionalNumber(value.maxDiscountAmount);
    const minimumTotal = optionalNumber(value.minItemsTotal);
    const totalLimit = optionalNumber(value.totalUsageLimit);
    const userLimit = optionalNumber(value.perUserLimit);
    const starts = value.startsAt ? new Date(value.startsAt) : null;
    const ends = value.endsAt ? new Date(value.endsAt) : null;
    if (value.type === 'Percentage' ? !(amount > 0 && amount <= 100) : !(Number.isInteger(amount) && amount >= 1)) {
      this.editorError.set(value.type === 'Percentage' ? 'درصد تخفیف باید بیشتر از صفر و حداکثر ۱۰۰ باشد.' : 'مبلغ تخفیف باید عدد صحیح و حداقل ۱ باشد.'); return;
    }
    if (maxDiscount !== null && !(maxDiscount > 0)) { this.editorError.set('سقف مبلغ تخفیف باید بیشتر از صفر باشد.'); return; }
    if (minimumTotal !== null && !(minimumTotal > 0)) { this.editorError.set('حداقل مبلغ خرید باید بیشتر از صفر باشد.'); return; }
    if ([totalLimit, userLimit].some((limit) => limit !== null && (!Number.isInteger(limit) || limit < 1))) { this.editorError.set('سقف استفاده باید عدد صحیح و حداقل ۱ باشد.'); return; }
    if (starts && ends && (!Number.isFinite(starts.getTime()) || !Number.isFinite(ends.getTime()) || ends <= starts)) { this.editorError.set('زمان پایان اعتبار باید بعد از زمان شروع باشد.'); return; }
    if (value.audience === 'SpecificUsers' && this.selectedUsers().length === 0) { this.editorError.set('برای کد تخفیف اختصاصی حداقل یک مشتری انتخاب کنید.'); return; }
    if (value.productScope === 'SelectedProducts' && !this.selectedProducts().length && !this.selectedCategories().length && !this.selectedBrands().length) { this.editorError.set('برای محدوده محدود، حداقل یک محصول، دسته‌بندی یا برند انتخاب کنید.'); return; }
    const toIso = (input: string): string | null => input ? new Date(input).toISOString() : null;
    const request: SaveDiscountRequest = {
      code: value.code.trim().toUpperCase(),
      description: value.description.trim() || null,
      type: value.type,
      value: Number(value.value),
      maxDiscountAmount: value.type === 'Percentage' ? maxDiscount : null,
      minItemsTotal: minimumTotal,
      startsAt: toIso(value.startsAt),
      endsAt: toIso(value.endsAt),
      totalUsageLimit: totalLimit,
      perUserLimit: userLimit,
      audience: value.audience,
      productScope: value.productScope,
      userIds: value.audience === 'SpecificUsers' ? this.selectedUsers().map((user) => user.id) : [],
      productIds: value.productScope === 'SelectedProducts' ? this.selectedProducts().map((product) => product.id) : [],
      categoryIds: value.productScope === 'SelectedProducts' ? this.selectedCategories().map((category) => category.id) : [],
      brandIds: value.productScope === 'SelectedProducts' ? this.selectedBrands().map((brand) => brand.id) : [],
      isActive: value.isActive,
    };
    this.saving.set(true);
    this.editorError.set('');
    const current = this.editingDiscount();
    const operation = current ? this.api.edit(current.id, { ...request, rowVersion: current.rowVersion }) : this.api.create(request);
    operation.subscribe({
      next: () => { this.saving.set(false); this.showEditor.set(false); this.loadDiscounts(); },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.errorMessage(error, 'ذخیره کد تخفیف انجام نشد.')); },
    });
  }

  protected closeEditor(): void { if (!this.saving()) this.showEditor.set(false); }

  protected deleteDiscount(item: DiscountListItem): void {
    if (this.deleteBusyId() !== null || this.deleteConfirmId() !== item.id) return;
    this.deleteBusyId.set(item.id);
    this.api.delete(item.id).subscribe({
      next: () => { this.deleteBusyId.set(null); this.deleteConfirmId.set(null); this.loadDiscounts(); },
      error: (error: unknown) => { this.deleteBusyId.set(null); this.deleteConfirmId.set(null); this.pageError.set(this.errorMessage(error, 'حذف کد تخفیف انجام نشد. اگر قبلاً در سفارشی استفاده شده باشد، باید آن را غیرفعال کنید.')); },
    });
  }

  protected openUsages(item: DiscountListItem): void {
    if (this.usageLoading()) return;
    this.usageDiscount.set(item);
    this.usagePage.set(1);
    this.usageItems.set([]);
    this.loadUsagePage(item.id);
  }

  protected loadUsagePage(discountId = this.usageDiscount()?.id): void {
    if (!discountId || this.usageLoading()) return;
    this.usageLoading.set(true);
    this.usageError.set('');
    this.api.getUsages(discountId, this.usagePage(), 20).subscribe({
      next: (result) => { this.usageItems.set(result.items); this.usageTotalPages.set(Math.max(1, result.totalPages)); this.usageTotalCount.set(result.totalCount); this.usageLoading.set(false); },
      error: (error: unknown) => { this.usageLoading.set(false); this.usageError.set(this.errorMessage(error, 'دریافت سوابق مصرف انجام نشد.')); },
    });
  }

  protected changeUsagePage(page: number): void {
    if (page < 1 || page > this.usageTotalPages() || this.usageLoading()) return;
    this.usagePage.set(page);
    this.loadUsagePage();
  }

  protected usageStatusLabel(status: string): string {
    const labels: Record<string, string> = { PendingPayment: 'در انتظار پرداخت', Paid: 'پرداخت‌شده', Processing: 'در حال پردازش', Shipped: 'ارسال‌شده', Delivered: 'تحویل‌شده', Cancelled: 'لغوشده', Expired: 'منقضی‌شده' };
    return labels[status] ?? status;
  }

  protected typeLabel(type: DiscountType): string { return type === 'Percentage' ? 'درصدی' : 'مبلغ ثابت'; }
  protected audienceLabel(audience: DiscountAudience): string { return audience === 'AllCustomers' ? 'همه مشتریان' : 'مشتریان انتخاب‌شده'; }
  protected scopeLabel(scope: DiscountProductScope): string { return scope === 'AllProducts' ? 'همه محصولات' : 'محصولات، دسته‌بندی‌ها یا برندهای منتخب'; }
  protected formatMoney(value: number): string { return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value); }
  protected dateRange(item: DiscountListItem): string { return item.startsAt || item.endsAt ? `${item.startsAt ? this.formatDate(item.startsAt) : 'از ابتدا'} تا ${item.endsAt ? this.formatDate(item.endsAt) : 'بدون پایان'}` : 'بدون محدودیت زمانی'; }
  protected formatDate(value: string): string { const date = new Date(value); return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date); }

  private toLocalInput(value: string | null): string {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 16);
  }

  private errorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب شما مجوز مشاهده یا مدیریت کدهای تخفیف را ندارد.';
      if (error.status === 409) return error.error?.detail ?? 'کد تخفیف تکراری است یا به‌دلیل مصرف قبلی قابل حذف/تغییر نیست.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
