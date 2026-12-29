import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductDetails } from '../../core/products/product.models';
import { VariantApiService } from '../../core/products/variant-api.service';
import { SeoApiService } from '../../core/seo/seo-api.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import {
  CreateVariantRequest,
  EditVariantRequest,
  ProductAttributeOption,
  ProductVariant,
  VariantAttributeInput,
  VariantListItem,
  VariantImage,
} from '../../core/products/variant.models';

type AttributeFormGroup = FormGroup<{
  attributeId: FormControl<number>;
  value: FormControl<string>;
  colorCode: FormControl<string>;
}>;

import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-product-variants-page',
  imports: [IconComponent, ReactiveFormsModule, RouterLink, MediaCenterComponent, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-6xl">
      <div class="mb-6">
        <a [routerLink]="['/admin/products', productId, 'edit']" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700"><app-icon name="arrow-left" size="15" /> بازگشت به ویرایش محصول</a>
        <div class="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p class="text-sm font-semibold text-indigo-600">مدیریت کاتالوگ</p>
            <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ product()?.type === 'Variable' ? 'تنوع‌های محصول' : 'اطلاعات محصول' }}</h1>
            <p class="mt-2 text-sm text-slate-500">{{ product()?.name ?? 'در حال دریافت محصول...' }}</p>
          </div>
          @if (product()?.type === 'Variable') { <button *appHasPermission="'products.create'" type="button" (click)="startCreate()" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">افزودن نوع محصول</button> }
        </div>
      </div>

      @if (errorMessage()) {
        <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
      }

      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت اطلاعات محصول...</div>
      } @else {
        <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div class="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <h2 class="font-bold text-slate-900">{{ product()?.type === 'Variable' ? 'فهرست تنوع‌ها' : 'مشخصات محصول' }}</h2>
            <span class="text-xs text-slate-500">{{ product()?.type === 'Variable' ? variants().length.toLocaleString('fa-IR') + ' تنوع' : 'اطلاعات پایه' }}</span>
          </div>
          @if (variants().length) {
            <div class="hidden overflow-x-auto md:block">
              <table class="w-full min-w-[760px] text-right">
                <thead class="bg-slate-50 text-xs text-slate-500"><tr>
                  <th class="px-5 py-4">کد محصول</th><th class="px-4 py-4">قیمت فروش</th><th class="px-4 py-4">قیمت تمام‌شده</th>@if (product()?.type !== 'Downloadable') { <th class="px-4 py-4">موجودی</th> }@if (product()?.type === 'Variable') { <th class="px-4 py-4">وضعیت</th> }<th class="px-5 py-4">عملیات</th>
                </tr></thead>
                <tbody class="divide-y divide-slate-100">
                  @for (variant of variants(); track variant.id) {
                    <tr>
                      <td class="px-5 py-4 text-sm font-semibold text-slate-800" dir="ltr">{{ variant.sku }}</td>
                      <td class="px-4 py-4 text-sm text-[var(--color-price)]">{{ formatMoney(variant.price) }}</td>
                      <td class="px-4 py-4 text-sm text-slate-600">{{ variant.costPrice == null ? '—' : formatMoney(variant.costPrice) }}</td>
                      @if (product()?.type !== 'Downloadable') { <td class="px-4 py-4 text-sm text-slate-600">{{ variant.stockQuantity.toLocaleString('fa-IR') }}</td> }
                      @if (product()?.type === 'Variable') { <td class="px-4 py-4"><button *appHasPermission="'products.activate'" type="button" (click)="toggleVariantActive(variant)" [disabled]="busyVariantId() === variant.id" [class]="variant.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ busyVariantId() === variant.id ? '...' : (variant.isActive ? 'فعال' : 'غیرفعال') }}</button></td> }
                      <td class="px-5 py-4"><div class="flex flex-wrap gap-2">
                        <button *appHasPermission="'products.edit'" type="button" (click)="editVariant(variant.id)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">{{ product()?.type === 'Variable' ? 'ویرایش' : 'ویرایش محصول' }}</button>
                        @if (product()?.type !== 'Downloadable') { <button *appHasPermission="'products.edit'" type="button" (click)="beginStock(variant)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">اصلاح موجودی</button> }
                        @if (product()?.type === 'Variable') { <button *appHasPermission="'products.edit'" type="button" (click)="openImages(variant)" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">تصاویر</button> }
                        @if (product()?.type === 'Variable' && deleteId() === variant.id) {
                          <button *appHasPermission="'products.delete'" type="button" (click)="deleteVariant(variant.id)" [disabled]="deletingVariantId() === variant.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{{ deletingVariantId() === variant.id ? 'در حال حذف...' : 'تأیید حذف' }}</button>
                          <button type="button" (click)="deleteId.set(null)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">لغو</button>
                        } @else if (product()?.type === 'Variable') {
                          <button *appHasPermission="'products.delete'" type="button" (click)="deleteId.set(variant.id)" [disabled]="deletingVariantId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40">حذف</button>
                        }
                      </div></td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
            <div class="space-y-3 p-4 md:hidden">
              @for (variant of variants(); track variant.id) {
                <article class="rounded-xl border border-slate-100 p-4">
                  <div class="flex items-center justify-between gap-3"><strong class="text-sm" dir="ltr">{{ variant.sku }}</strong>@if (product()?.type === 'Variable') { <button *appHasPermission="'products.activate'" type="button" (click)="toggleVariantActive(variant)" [disabled]="busyVariantId() === variant.id" [class]="variant.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1 text-xs disabled:opacity-50">{{ busyVariantId() === variant.id ? '...' : (variant.isActive ? 'فعال' : 'غیرفعال') }}</button> }</div>
                  <div class="mt-3 grid grid-cols-2 gap-3 text-xs"><div><p class="text-slate-400">قیمت فروش</p><p class="mt-1 font-semibold text-[var(--color-price)]">{{ formatMoney(variant.price) }}</p></div>@if (product()?.type !== 'Downloadable') { <div><p class="text-slate-400">موجودی</p><p class="mt-1 font-semibold">{{ variant.stockQuantity.toLocaleString('fa-IR') }}</p></div> }</div>
                  <div class="mt-4 flex flex-wrap gap-2">
                    <button *appHasPermission="'products.edit'" type="button" (click)="editVariant(variant.id)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">{{ product()?.type === 'Variable' ? 'ویرایش' : 'ویرایش محصول' }}</button>
                    @if (product()?.type !== 'Downloadable') { <button *appHasPermission="'products.edit'" type="button" (click)="beginStock(variant)" class="rounded-lg border border-slate-200 px-3 py-2 text-xs">اصلاح موجودی</button> }
                    @if (product()?.type === 'Variable') { <button *appHasPermission="'products.edit'" type="button" (click)="openImages(variant)" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs text-indigo-700">تصاویر</button> }
                    @if (product()?.type === 'Variable' && deleteId() === variant.id) { <button *appHasPermission="'products.delete'" type="button" (click)="deleteVariant(variant.id)" [disabled]="deletingVariantId() === variant.id" class="rounded-lg bg-rose-600 px-3 py-2 text-xs text-white disabled:opacity-50">{{ deletingVariantId() === variant.id ? 'در حال حذف...' : 'تأیید حذف' }}</button> }
                    @else if (product()?.type === 'Variable') { <button *appHasPermission="'products.delete'" type="button" (click)="deleteId.set(variant.id)" [disabled]="deletingVariantId() !== null" class="rounded-lg border border-rose-200 px-3 py-2 text-xs text-rose-600 disabled:opacity-40">حذف</button> }
                  </div>
                </article>
              }
            </div>
          } @else {
            <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">{{ product()?.type === 'Variable' ? 'هنوز تنوعی ثبت نشده است' : 'اطلاعات محصول در دسترس نیست' }}</h3><p class="mt-2 text-sm text-slate-500">{{ product()?.type === 'Variable' ? 'برای تعریف قیمت، موجودی و ویژگی‌هایی مثل رنگ یا اندازه، اولین تنوع را اضافه کنید.' : 'اطلاعات نسخه اصلی محصول دریافت نشد. صفحه را تازه‌سازی کنید.' }}</p>@if (product()?.type === 'Variable') { <button *appHasPermission="'products.create'" type="button" (click)="startCreate()" class="mt-5 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white">افزودن اولین نوع</button> }</div>
          }
        </section>
      }

      @if (imageVariant(); as selectedVariant) {
        <div class="fixed inset-0 z-[60] overflow-y-auto bg-slate-950/50 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label="مدیریت تصاویر نوع محصول">
          <section class="mx-auto my-4 max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">گالری نوع محصول</p><h2 class="mt-1 text-xl font-bold text-slate-900">تصاویر اختصاصی</h2><p class="mt-1 text-xs text-slate-500" dir="ltr">{{ selectedVariant.sku }}</p></div><button type="button" (click)="imageVariant.set(null)" class="rounded-lg border border-slate-200 px-3 py-2 text-sm">بستن</button></div>
            @if (imageError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{{ imageError() }}</p> }
            @if (imageUsesProductImages()) { <p class="mt-4 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">این نوع محصول در حال حاضر تصاویر محصول اصلی را استفاده می‌کند. برای مدیریت تصاویر مستقل، ابتدا ویرایش نوع را باز کنید و «استفاده از تصاویر محصول اصلی» را غیرفعال کنید.</p> }
            @if (!imageBusy() && !imageUsesProductImages()) {
              <div class="mt-5 rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p class="mb-3 text-sm font-semibold text-slate-800">افزودن تصاویر به گالری</p>
                <app-media-center *appHasPermission="'products.edit'" label="انتخاب تصاویر" [multiple]="true" (selectedIdsChange)="attachVariantImages($event)" />
                <p class="mt-2 text-[11px] text-slate-400">انتخاب تصویر اصلی در صورت خالی بودن گالری به‌صورت خودکار انجام می‌شود.</p>
              </div>
            }
            @if (images().length) { <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">@for (image of images(); track image.id) { <article class="overflow-hidden rounded-xl border border-slate-200"><img [src]="'/api/Media/' + image.mediaId + '/file?thumbnail=true'" [alt]="image.altText || selectedVariant.sku" class="aspect-square w-full bg-slate-100 object-cover"><div class="space-y-2 p-3">@if (image.isMain) { <span class="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">تصویر اصلی</span> } @else if (image.inherited) { <span class="inline-flex rounded-full bg-slate-100 px-2 py-1 text-[11px] text-slate-600">از محصول اصلی</span> } @else { <button *appHasPermission="'products.edit'" type="button" (click)="setMainImage(image)" [disabled]="imageBusy()" class="text-xs font-semibold text-indigo-700">انتخاب به‌عنوان تصویر اصلی</button> } @if (!image.inherited) {
                          @if (editingAltImageId() === image.id) {
                            <label class="mt-2 block text-[11px] font-semibold text-slate-600">متن جایگزین تصویر (Alt)
                              <input [value]="altTextDraft()" (input)="altTextDraft.set($any($event.target).value)"  [disabled]="imageBusy()" class="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2 text-xs">
                            </label>
                            <div class="mt-2 flex flex-wrap gap-2"><button *appHasPermission="'products.edit'" type="button" (click)="saveVariantImageAlt(image)" [disabled]="imageBusy()" class="rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-bold text-white">ذخیره Alt</button><button type="button" (click)="editingAltImageId.set(null)" [disabled]="imageBusy()" class="rounded-lg border border-slate-200 px-3 py-2 text-[11px]">انصراف</button></div>
                          } @else {
                            <p class="mt-2 line-clamp-2 text-[10px] text-slate-500">{{ image.altText || 'متن جایگزین ثبت نشده است.' }}</p>
                            <button *appHasPermission="'products.edit'" type="button" (click)="editVariantImageAlt(image)" [disabled]="imageBusy()" class="block text-xs font-semibold text-indigo-700">ویرایش متن جایگزین</button>
                          }
                          <button *appHasPermission="'products.edit'" type="button" (click)="removeImage(image)" [disabled]="imageBusy()" class="mt-2 block text-xs font-semibold text-rose-600">حذف تصویر</button>
                        }</div></article> }</div> } @else { <div class="py-10 text-center text-sm text-slate-500">هنوز تصویری برای این نوع محصول ثبت نشده است.</div> }
          </section>
        </div>
      }

      @if (stockVariant(); as item) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4" role="dialog" aria-modal="true" aria-label="اصلاح موجودی">
          <section class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 class="text-lg font-bold text-slate-900">اصلاح موجودی</h2><p class="mt-2 text-sm text-slate-500" dir="ltr">{{ item.sku }} · موجودی فعلی {{ item.stockQuantity }}</p>
            <label class="mt-5 block text-sm font-semibold text-slate-700">مقدار تغییر (مثبت برای افزایش، منفی برای کاهش)
              <input type="number" step="any" [value]="stockDelta()" (input)="stockDelta.set(Number($any($event.target).value))" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-left" dir="ltr">
            </label>
            <div class="mt-5 flex justify-end gap-2"><button type="button" (click)="stockVariant.set(null)" class="rounded-xl border border-slate-200 px-4 py-2 text-sm">انصراف</button><button *appHasPermission="'products.edit'" type="button" (click)="saveStock()" [disabled]="!stockDelta() || stockBusy()" class="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">ثبت تغییر</button></div>
          </section>
        </div>
      }

      @if (showEditor()) {
        <div class="fixed inset-0 z-50 overflow-y-auto bg-slate-950/40 p-3 sm:p-6">
          <section class="mx-auto my-4 max-w-3xl rounded-2xl bg-white p-5 shadow-xl sm:p-7">
            <div class="flex items-start justify-between gap-3"><div><p class="text-sm font-semibold text-indigo-600">مدیریت محصول</p><h2 class="mt-1 text-xl font-bold text-slate-900">{{ product()?.type === 'Variable' ? (editingVariant() ? 'ویرایش تنوع' : 'افزودن تنوع') : 'ویرایش محصول' }}</h2></div><button type="button" (click)="closeEditor()" class="rounded-lg border border-slate-200 px-3 py-2 text-sm">بستن</button></div>
            @if (editorError()) { <p role="alert" class="mt-4 rounded-xl bg-rose-50 p-3 text-sm leading-6 text-rose-700">{{ editorError() }}</p> }
            <form [formGroup]="form" (ngSubmit)="saveVariant()" class="mt-5 space-y-5">
              <div class="grid gap-4 sm:grid-cols-2">
                <label class="block text-sm font-semibold text-slate-700">{{ product()?.type === 'Variable' ? 'SKU' : 'کد محصول' }} <span class="text-rose-500">*</span><input formControlName="sku"  dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-left font-normal" placeholder="PHONE-BLK-256"></label>
                <label class="block text-sm font-semibold text-slate-700">قیمت فروش <span class="text-rose-500">*</span><input formControlName="price" type="number" step="any"   class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" dir="ltr"></label><label class="block text-sm font-semibold text-slate-700">قیمت تمام‌شده<input formControlName="costPrice" type="number" step="any"   class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" dir="ltr" placeholder="اختیاری"></label>
                @if (!editingVariant()) { @if (product()?.type !== 'Downloadable') { <label class="block text-sm font-semibold text-slate-700">موجودی اولیه<input formControlName="stockQuantity" type="number" step="any"  class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 font-normal" dir="ltr"></label> } }
                @if (product()?.type === 'Variable') { <label class="flex items-center gap-3 rounded-xl border border-slate-100 p-3 text-sm"><input type="checkbox" formControlName="isActive" class="size-4 accent-indigo-600"> فعال‌سازی این تنوع</label> }
              </div>
              @if (product()?.type === 'Variable') { <div class="grid gap-3 sm:grid-cols-2">
                <label class="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" formControlName="useProductDescription" class="size-4 accent-indigo-600"> استفاده از توضیحات محصول اصلی</label>
                <label class="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm"><input type="checkbox" formControlName="useProductImages" class="size-4 accent-indigo-600"> استفاده از تصاویر محصول اصلی</label>
              </div> }
              @if (!form.controls.useProductDescription.value) {
                <label class="block text-sm font-semibold text-slate-700">توضیحات اختصاصی<textarea formControlName="description" rows="3"  class="mt-2 w-full rounded-xl border border-slate-200 p-3 font-normal"></textarea></label>
              }
              @if (!editingVariant()) {
                <section class="rounded-xl border border-slate-200 p-4">
                  <h3 class="font-bold text-slate-900">تصاویر این تنوع</h3>
                  <p class="mt-1 text-xs text-slate-500">با انتخاب تصویر، استفاده از تصاویر مستقل برای این تنوع فعال می‌شود و تصاویر انتخابی پس از ایجاد به گالری آن متصل خواهند شد.</p>
                  <app-media-center *appHasPermission="'products.edit'" class="mt-3 block" label="انتخاب تصاویر تنوع" [multiple]="true" [selectedIds]="newVariantImageIds()" (selectedIdsChange)="setNewVariantImages($event)" />
                  <p class="mt-2 text-xs text-slate-400">اولین تصویر، تصویر اصلی خواهد بود.</p>
                </section>
              }
              @if (product()?.type === 'Variable') { <section class="rounded-xl border border-slate-200 p-4">
                <div class="flex items-center justify-between gap-3"><div><h3 class="font-bold text-slate-900">ویژگی‌ها</h3><p class="mt-1 text-xs text-slate-500">مثلاً رنگ، اندازه یا ظرفیت؛ ترکیب ویژگی‌ها باید یکتا باشد.</p></div><button *appHasPermission="'products.edit'" type="button" (click)="addAttributeRow()"  class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 disabled:opacity-40">افزودن ویژگی</button></div>
                <div formArrayName="attributes" class="mt-4 space-y-3">
                  @for (row of attributeRows.controls; track $index; let i = $index) {
                    <div [formGroupName]="i" class="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
                      <select formControlName="attributeId" (change)="onAttributeChanged(i)" class="h-10 min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-sm"><option value="">انتخاب ویژگی</option>@for (attribute of attributes(); track attribute.id) { <option [value]="attribute.id" [disabled]="!attribute.isActive">{{ attribute.name }}{{ attribute.isActive ? '' : ' (غیرفعال)' }}</option> }</select>
                      <input formControlName="value"  placeholder="مقدار؛ مثلاً مشکی" class="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-sm">
                      @if (isColorRow(i)) { <input formControlName="colorCode" type="color" class="h-10 w-full rounded-lg border border-slate-200 bg-white p-1"> } @else { <div class="flex items-center text-xs text-slate-400">مقدار ویژگی</div> }
                      <button *appHasPermission="'products.edit'" type="button" (click)="removeAttributeRow(i)" class="rounded-lg px-2 text-xs text-rose-600">حذف</button>
                    </div>
                  }
                </div>
                @if (!attributes().length) { <p class="mt-3 text-xs leading-6 text-amber-700">فهرست ویژگی‌ها خالی است. ابتدا از بخش ویژگی‌های محصولات، ویژگی‌هایی مثل رنگ یا اندازه تعریف کنید.</p> }
              </section> }
              <div class="flex flex-col-reverse justify-end gap-2 sm:flex-row"><button type="button" (click)="closeEditor()" class="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold">انصراف</button><button *appHasPermission="['products.create', 'products.edit']" type="submit" [disabled]="saving()" class="h-11 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : (product()?.type === 'Variable' ? 'ذخیره تنوع' : 'ذخیره محصول') }}</button></div>
            </form>
          </section>
        </div>
      }
    </section>
  `,
})
export class ProductVariantsPage {
  private readonly http = inject(HttpClient);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly productsApi = inject(ProductApiService);
  private readonly api = inject(VariantApiService);
  private readonly seoApi = inject(SeoApiService);
  readonly productId = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly product = signal<ProductDetails | null>(null);
  protected readonly variants = signal<VariantListItem[]>([]);
  protected readonly attributes = signal<ProductAttributeOption[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly editorError = signal('');
  protected readonly showEditor = signal(false);
  protected readonly saving = signal(false);
  protected readonly editingVariant = signal<ProductVariant | null>(null);
  protected readonly stockVariant = signal<VariantListItem | null>(null);
  protected readonly stockDelta = signal(0);
  protected readonly stockBusy = signal(false);
  protected readonly deleteId = signal<number | null>(null);
  protected readonly deletingVariantId = signal<number | null>(null);
  protected readonly imageVariant = signal<VariantListItem | null>(null);
  protected readonly images = signal<VariantImage[]>([]);
  protected readonly imageBusy = signal(false);
  protected readonly imageUsesProductImages = signal(true);
  protected readonly imageError = signal('');
  protected readonly editingAltImageId = signal<number | null>(null);
  protected readonly altTextDraft = signal('');
  protected readonly newVariantImageIds = signal<string[]>([]);
  protected readonly busyVariantId = signal<number | null>(null);
  protected readonly Number = Number;

  protected readonly form = this.fb.nonNullable.group({
    sku: ['', [Validators.required]],
    price: [0, [Validators.required]],
    costPrice: [null as number | null],
    stockQuantity: [0, [Validators.required]],
    description: [''],
    useProductDescription: [true],
    useProductImages: [true],
    isActive: [false],
    attributes: this.fb.array<AttributeFormGroup>([]),
  });

  constructor() {
    if (!Number.isInteger(this.productId) || this.productId < 1) {
      this.isLoading.set(false);
      this.errorMessage.set('شناسه محصول معتبر نیست.');
      return;
    }
    this.reload();
    this.api.getAttributes().subscribe({
      next: (result) => this.attributes.set(result.items),
      error: () => this.attributes.set([]),
    });
  }

  protected get attributeRows(): FormArray<AttributeFormGroup> {
    return this.form.controls.attributes;
  }

  protected reload(): void {
    this.isLoading.set(true);
    forkJoin({
      product: this.productsApi.getById(this.productId),
      variants: this.api.getForProduct(this.productId),
    }).subscribe({
      next: ({ product, variants }) => {
        this.product.set(product);
        this.variants.set(variants.items);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'دریافت اطلاعات نوع‌های محصول انجام نشد.'));
      },
    });
  }

  protected startCreate(): void {
    if (this.product()?.type !== 'Variable') { this.editorError.set('برای محصول ساده یا دانلودی امکان افزودن تنوع جدید وجود ندارد.'); return; }
    this.editingVariant.set(null);
    this.form.reset({ sku: '', price: 0, costPrice: null, stockQuantity: 0, description: '', useProductDescription: true, useProductImages: true, isActive: false });
    this.attributeRows.clear();
    this.newVariantImageIds.set([]);
    this.editorError.set('');
    this.showEditor.set(true);
  }

  protected editVariant(id: number): void {
    this.api.getById(id).subscribe({
      next: (variant) => {
        this.editingVariant.set(variant);
        this.form.reset({
          sku: variant.sku,
          price: variant.price,
          costPrice: variant.costPrice ?? null,
          stockQuantity: variant.stockQuantity,
          description: variant.useProductDescription ? '' : variant.description ?? '',
          useProductDescription: variant.useProductDescription,
          useProductImages: variant.useProductImages,
          isActive: variant.isActive,
        });
        this.attributeRows.clear();
        for (const item of variant.attributes) {
          this.attributeRows.push(this.attributeGroup(item.attributeId, item.value, item.colorCode ?? '#000000'));
        }
        this.editorError.set('');
        this.showEditor.set(true);
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error, 'دریافت اطلاعات این نوع محصول انجام نشد.')),
    });
  }

  protected addAttributeRow(): void {
    this.attributeRows.push(this.attributeGroup());
  }

  protected removeAttributeRow(index: number): void {
    this.attributeRows.removeAt(index);
  }

  protected onAttributeChanged(index: number): void {
    const group = this.attributeRows.at(index);
    if (!this.isColorRow(index)) group.get('colorCode')?.setValue('');
    else if (!group.get('colorCode')?.value) group.get('colorCode')?.setValue('#000000');
  }

  protected isColorRow(index: number): boolean {
    const id = Number(this.attributeRows.at(index)?.get('attributeId')?.value);
    return this.attributes().some((item) => item.id === id && item.isColor);
  }

  protected saveVariant(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.editorError.set('لطفاً فیلدهای ضروری را با مقادیر معتبر تکمیل کنید.');
      return;
    }
    const value = this.form.getRawValue();
    const attributes: VariantAttributeInput[] = value.attributes.map((item) => ({
      attributeId: Number(item.attributeId),
      value: item.value.trim(),
      ...(item.colorCode ? { colorCode: item.colorCode } : {}),
    }));
    if (attributes.some((item) => !item.attributeId || !item.value)) {
      this.editorError.set('برای هر ویژگی، هم نوع ویژگی و هم مقدار آن را انتخاب کنید.');
      return;
    }
    const duplicateIds = new Set<number>();
    for (const item of attributes) {
      if (duplicateIds.has(item.attributeId)) {
        this.editorError.set('هر ویژگی فقط یک‌بار می‌تواند برای یک نوع محصول ثبت شود.');
        return;
      }
      duplicateIds.add(item.attributeId);
    }
    const common = {
      sku: value.sku.trim(),
      description: value.useProductDescription ? null : value.description.trim() || null,
      useProductDescription: value.useProductDescription,
      useProductImages: value.useProductImages,
      price: Number(value.price),
      ...(value.costPrice === null ? { costPrice: null } : { costPrice: Number(value.costPrice) }),
      isActive: value.isActive,
      ...(this.product()?.type === 'Variable' ? { attributes } : {}),
    };
    const current = this.editingVariant();
    this.saving.set(true);
    this.editorError.set('');
    const request = current
      ? this.api.edit(current.id, { ...common, removeCostPrice: value.costPrice === null, rowVersion: current.rowVersion } as EditVariantRequest)
      : this.api.create({ ...common, productId: this.productId, stockQuantity: Number(value.stockQuantity) } as CreateVariantRequest);
    request.subscribe({
      next: (saved) => {
        const imageIds = current || value.useProductImages ? [] : this.newVariantImageIds();
        if (!imageIds.length) { this.saving.set(false); this.showEditor.set(false); this.reload(); return; }
        this.attachNewVariantImages(saved.id, imageIds, 0);
      },
      error: (error: unknown) => { this.saving.set(false); this.editorError.set(this.readError(error, 'ذخیره نوع محصول انجام نشد.')); },
    });
  }

  private attachNewVariantImages(variantId: number, ids: string[], index: number): void {
    if (index >= ids.length) { this.saving.set(false); this.showEditor.set(false); this.reload(); return; }
    this.api.addImage(variantId, { mediaId: ids[index], displayOrder: index, isMain: index === 0 }).subscribe({
      next: () => this.attachNewVariantImages(variantId, ids, index + 1),
      error: (error: unknown) => {
        this.saving.set(false);
        this.editorError.set(this.readError(error, 'تنوع ایجاد شد، اما اتصال یکی از تصاویر انجام نشد. می‌توانید تصاویر را از بخش تصاویر تنوع اضافه کنید.'));
        this.reload();
      },
    });
  }

  protected setNewVariantImages(ids: string[]): void {
    const selected = ids;
    this.newVariantImageIds.set(selected);
    if (selected.length) this.form.controls.useProductImages.setValue(false);
  }

  protected toggleVariantActive(variant: VariantListItem): void {
    if (this.busyVariantId() !== null) return;
    this.busyVariantId.set(variant.id);
    this.api.getById(variant.id).subscribe({
      next: (detail) => this.api.setActive(variant.id, !detail.isActive, detail.rowVersion).subscribe({
        next: () => { this.busyVariantId.set(null); this.reload(); },
        error: (error: unknown) => { this.busyVariantId.set(null); this.errorMessage.set(this.readError(error, 'تغییر وضعیت تنوع انجام نشد.')); },
      }),
      error: (error: unknown) => { this.busyVariantId.set(null); this.errorMessage.set(this.readError(error, 'دریافت اطلاعات تنوع انجام نشد.')); },
    });
  }

  protected closeEditor(): void {
    if (!this.saving()) this.showEditor.set(false);
  }

  protected openImages(variant: VariantListItem): void {
    this.imageVariant.set(variant); this.images.set([]); this.imageError.set(''); this.editingAltImageId.set(null); this.altTextDraft.set(''); this.imageBusy.set(true);
    forkJoin({ detail: this.api.getById(variant.id), images: this.api.getImages(variant.id) }).subscribe({ next: ({ detail, images }) => { this.imageUsesProductImages.set(detail.useProductImages); this.images.set(images); this.imageBusy.set(false); }, error: (error: unknown) => { this.imageBusy.set(false); this.imageError.set(this.readError(error, 'دریافت تصاویر این نوع محصول انجام نشد.')); } });
  }

  protected attachVariantImages(mediaIds: string[]): void {
    const variant = this.imageVariant();
    if (!variant || this.imageBusy() || !mediaIds.length) return;
    const existing = new Set(this.images().map((image) => image.mediaId));
    const ids = mediaIds.filter((id) => !existing.has(id));
    if (!ids.length) {
      this.imageError.set('تصاویر انتخاب‌شده از قبل در گالری این نوع محصول ثبت شده‌اند.');
      return;
    }
    this.imageError.set('');
    this.imageBusy.set(true);
    const attachNext = (index: number): void => {
      if (index >= ids.length) {
        this.refreshImages(variant.id);
        return;
      }
      this.api.addImage(variant.id, { mediaId: ids[index], isMain: this.images().length === 0 && index === 0 }).subscribe({
        next: () => attachNext(index + 1),
        error: (error: unknown) => {
          this.imageBusy.set(false);
          this.imageError.set(this.readError(error, 'اتصال یکی از تصاویر به نوع محصول انجام نشد.'));
          this.refreshImages(variant.id);
        },
      });
    };
    attachNext(0);
  }

  protected editVariantImageAlt(image: VariantImage): void {
    if (this.imageBusy() || image.inherited || !image.rowVersion) return;
    this.editingAltImageId.set(image.id);
    this.altTextDraft.set(image.altText ?? '');
  }

  protected saveVariantImageAlt(image: VariantImage): void {
    const variant = this.imageVariant();
    if (!variant || this.imageBusy() || image.inherited || !image.rowVersion || this.editingAltImageId() !== image.id) return;
    this.imageBusy.set(true);
    this.imageError.set('');
    this.seoApi.updateVariantImageAlt(image.id, {
      altText: this.altTextDraft().trim() || null,
      rowVersion: image.rowVersion,
    }).subscribe({
      next: () => {
        this.editingAltImageId.set(null);
        this.refreshImages(variant.id);
      },
      error: (error: unknown) => {
        this.imageBusy.set(false);
        this.imageError.set(this.readError(error, 'ذخیره متن جایگزین تصویر انجام نشد.'));
      },
    });
  }

  protected setMainImage(image: VariantImage): void {
    const variant = this.imageVariant(); if (!variant || !image.rowVersion) return;
    this.imageBusy.set(true);
    this.api.editImage(variant.id, image.id, { isMain: true, rowVersion: image.rowVersion }).subscribe({ next: () => this.refreshImages(variant.id), error: (error: unknown) => { this.imageBusy.set(false); this.imageError.set(this.readError(error, 'انتخاب تصویر اصلی انجام نشد.')); } });
  }

  protected removeImage(image: VariantImage): void {
    const variant = this.imageVariant(); if (!variant || image.inherited) return;
    this.imageBusy.set(true);
    this.api.deleteImage(variant.id, image.id).subscribe({ next: () => this.refreshImages(variant.id), error: (error: unknown) => { this.imageBusy.set(false); this.imageError.set(this.readError(error, 'حذف تصویر انجام نشد.')); } });
  }

  private refreshImages(variantId: number): void {
    this.api.getImages(variantId).subscribe({ next: (images) => { this.images.set(images); this.imageBusy.set(false); }, error: (error: unknown) => { this.imageBusy.set(false); this.imageError.set(this.readError(error, 'تازه‌سازی تصاویر انجام نشد.')); } });
  }

  protected beginStock(variant: VariantListItem): void {
    this.stockVariant.set(variant);
    this.stockDelta.set(0);
  }

  protected saveStock(): void {
    const item = this.stockVariant();
    const delta = this.stockDelta();
    if (!item || !Number.isInteger(delta) || delta === 0) return;
    this.stockBusy.set(true);
    this.api.adjustStock(item.id, delta).subscribe({
      next: () => { this.stockBusy.set(false); this.stockVariant.set(null); this.reload(); },
      error: (error: unknown) => { this.stockBusy.set(false); this.errorMessage.set(this.readError(error, 'اصلاح موجودی انجام نشد.')); },
    });
  }

  protected deleteVariant(id: number): void {
    if (this.deletingVariantId() !== null || this.deleteId() !== id) return;
    this.deletingVariantId.set(id);
    this.api.delete(id).subscribe({
      next: () => { this.deletingVariantId.set(null); this.deleteId.set(null); this.reload(); },
      error: (error: unknown) => { this.deletingVariantId.set(null); this.deleteId.set(null); this.errorMessage.set(this.readError(error, 'حذف نوع محصول انجام نشد.')); },
    });
  }

  protected formatMoney(value: number): string {
    return new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 2 }).format(value);
  }

  private attributeGroup(attributeId = 0, value = '', colorCode = ''): AttributeFormGroup {
    return this.fb.nonNullable.group({
      attributeId: [attributeId],
      value: [value, [Validators.required]],
      colorCode: [colorCode],
    });
  }

  private readError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'اطلاعات هم‌زمان تغییر کرده یا این SKU/ترکیب ویژگی قبلاً ثبت شده است. اطلاعات را تازه‌سازی کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
