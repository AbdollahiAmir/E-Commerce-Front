import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { BrandOption, CategoryTreeItem, ProductDetails, ProductImage } from '../../core/products/product.models';
import { ProductAttributeOption, VariantAttributeInput } from '../../core/products/variant.models';
import { VariantApiService } from '../../core/products/variant-api.service';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductLookupService } from '../../core/products/product-lookup.service';
import { SeoApiService } from '../../core/seo/seo-api.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { AuthService } from '../../core/auth/auth.service';

type AttributeValueDraft = { value: string; colorCode: string };
type AttributeDraft = { attributeId: number; values: AttributeValueDraft[] };
type VariantDraft = { label: string; sku: string; price: number | null; costPrice: number | null; stockQuantity: number | null; attributes: VariantAttributeInput[] };
type CategoryOption = CategoryTreeItem & { depth: number };

import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-product-editor',
  imports: [IconComponent, ReactiveFormsModule, RouterLink, MediaCenterComponent, HasPermissionDirective],
  template: `
    <section class="mx-auto max-w-4xl">
      <div class="mb-6">
        <a routerLink="/admin/products" class="text-sm font-semibold text-indigo-600 hover:text-indigo-700"><app-icon name="arrow-left" size="15" /> بازگشت به محصولات</a>
        <p class="mt-5 text-sm font-semibold text-indigo-600">مدیریت فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">{{ productId ? 'ویرایش محصول' : 'افزودن محصول' }}</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">{{ form.controls.type.value === 'Downloadable' ? 'اطلاعات محصول دانلودی و محدودیت‌های دریافت فایل را مشخص کنید.' : form.controls.type.value === 'Simple' ? 'اطلاعات محصول ساده، قیمت و موجودی اولیه را وارد کنید.' : 'اطلاعات محصول متغیر را وارد کنید؛ قیمت و موجودی هر تنوع جداگانه مدیریت می‌شود.' }}</p>
      </div>

      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت اطلاعات فرم...</div>
      } @else {
        @if (errorMessage()) {
          <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
        }
        <form [formGroup]="form" (ngSubmit)="save()" class="rounded-2xl border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-7 sm:py-8">
          <section class="pb-7">
            <h2 class="font-bold text-slate-900">اطلاعات عمومی</h2>
            <div class="mt-5 grid gap-5 sm:grid-cols-2">
              @if (!productId) { <label class="block sm:col-span-2"><span class="mb-2 block text-sm font-semibold text-slate-700">نوع محصول</span><select formControlName="type" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option value="Variable">متغیر (دارای چند تنوع)</option><option value="Simple">ساده (یک قیمت و موجودی)</option><option value="Downloadable">دانلودی (فایل یا لینک)</option></select><span class="mt-1 block text-xs text-slate-400">نوع محصول پس از ایجاد قابل تغییر نیست.</span></label> }
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">نام محصول <span class="text-rose-500">*</span></span>
                <input formControlName="name"  class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="مثلاً گوشی موبایل">
                @if (form.controls.name.touched && form.controls.name.invalid) {
                  <span class="mt-1 block text-xs text-rose-600">نام محصول الزامی است و حداکثر ۲۰۰ کاراکتر دارد.</span>
                }
              </label>
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">نشانی محصول (Slug)</span>
                <input formControlName="slug"  dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-left text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="product-url">
                <span class="mt-1 block text-xs text-slate-400">در صورت خالی‌بودن، نشانی از نام محصول ساخته می‌شود.</span>
              </label>
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">توضیحات</span>
                <textarea formControlName="description"  rows="5" class="w-full rounded-xl border border-slate-200 p-4 text-sm leading-7 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="توضیح کوتاهی درباره محصول..."></textarea>
              </label>
              @if (!productId && form.controls.type.value !== 'Variable') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">SKU <span class="text-rose-500">*</span></span><input formControlName="sku"  dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت فروش <span class="text-rose-500">*</span></span><input formControlName="price" type="number" step="any"   dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت تمام‌شده</span><input formControlName="costPrice" type="number" step="any"   dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label>@if (form.controls.type.value === 'Simple') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">موجودی اولیه</span><input formControlName="stockQuantity" type="number" step="any"  dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label> } }
              @if (!productId && form.controls.type.value !== 'Variable') { <label *appHasPermission="'products.activate'" class="flex items-center gap-2 text-sm font-semibold text-slate-700 sm:col-span-2"><input formControlName="isActive" type="checkbox" class="size-4 accent-indigo-600"> محصول پس از ایجاد فعال باشد</label> }
              @if ((!productId && form.controls.type.value === 'Downloadable') || (productId && product?.type === 'Downloadable')) { <div class="sm:col-span-2 grid gap-4 sm:grid-cols-2 rounded-xl border border-violet-100 bg-violet-50 p-4"><label class="block text-sm font-semibold text-slate-700">حداکثر دفعات دانلود<input formControlName="downloadLimit" type="number" step="any"   placeholder="خالی = بدون محدودیت" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal" dir="ltr"></label><label class="block text-sm font-semibold text-slate-700">اعتبار دانلود (روز)<input formControlName="downloadExpiryDays" type="number" step="any"   placeholder="خالی = بدون انقضا" class="mt-2 h-11 w-full rounded-lg border border-slate-200 px-3 font-normal" dir="ltr"></label><p class="sm:col-span-2 text-xs leading-6 text-violet-800">مقدار صفر یا خالی به معنی بدون محدودیت است. پس از ایجاد محصول، فایل یا لینک دانلود را در صفحه جزئیات ثبت کنید.</p></div> }
              @if (form.controls.type.value !== 'Downloadable') {
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">برند</span>
                <select formControlName="brandId" class="h-12 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10">
                  <option value="">بدون برند</option>
                  @for (brand of brands(); track brand.id) {
                    <option [value]="brand.id" [disabled]="!brand.isActive">{{ brand.name }}{{ brand.isActive ? '' : ' (غیرفعال)' }}</option>
                  }
                </select>
              </label>
              }
            </div>
          </section>

          @if (!productId && form.controls.type.value === 'Variable') {
            <section class="border-t border-slate-100 py-7">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">ویژگی‌ها و تنوع‌های محصول</h2><p class="mt-1 text-sm leading-7 text-slate-500">ویژگی‌ها را انتخاب و مقادیرشان را وارد کنید؛ ترکیب‌ها ساخته می‌شوند و قیمت، SKU و موجودی هر تنوع را همین‌جا تنظیم می‌کنید.</p></div>
                <span class="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">ساخت یک‌مرحله‌ای</span>
              </div>
              @if (!attributeOptions().length) {
                <p class="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-7 text-amber-800">ویژگی فعالی برای استفاده وجود ندارد. ابتدا از بخش «ویژگی‌های محصولات» ویژگی‌هایی مثل رنگ یا اندازه تعریف کنید.</p>
              } @else {
                <div class="mt-5 space-y-3">
                  @for (row of attributeRows(); track $index; let i = $index) {
                    <div class="grid gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:grid-cols-2">
                      <label class="block text-sm font-semibold text-slate-700">ویژگی
                        <select [value]="row.attributeId" (change)="updateAttributeId(i, $any($event.target).value)" class="mt-2 h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm">
                          @for (attribute of attributeOptions(); track attribute.id) { <option [value]="attribute.id" [disabled]="attributeRows().some((other, index) => index !== i && other.attributeId === attribute.id)">{{ attribute.name }}{{ attribute.isColor ? ' (رنگی)' : '' }}</option> }
                        </select>
                      </label>
                      <div class="sm:col-span-2">
                        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <p class="text-sm font-semibold text-slate-700">مقادیر این ویژگی</p>
                          <button type="button" (click)="addAttributeValue(i)" class="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">+ افزودن مقدار</button>
                        </div>
                        <div class="overflow-hidden rounded-lg border border-slate-200 bg-white">
                          <table class="w-full text-right text-sm">
                            <thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-3 py-2.5 font-semibold">مقدار</th>@if (attributeById(row.attributeId)?.isColor) { <th class="w-44 px-3 py-2.5 font-semibold">کد رنگ</th> }<th class="w-14 px-2 py-2.5"></th></tr></thead>
                            <tbody class="divide-y divide-slate-100">
                              @for (item of row.values; track $index; let valueIndex = $index) {
                                <tr>
                                  <td class="px-3 py-2"><input [value]="item.value" (input)="updateAttributeValue(i, valueIndex, $any($event.target).value)" class="h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-indigo-500" placeholder="مثلاً قرمز یا XL"></td>
                                  @if (attributeById(row.attributeId)?.isColor) { <td class="px-3 py-2"><div class="flex items-center gap-2"><input [value]="item.colorCode" (input)="updateAttributeColor(i, valueIndex, $any($event.target).value)" dir="ltr" class="h-10 min-w-0 w-full rounded-lg border border-slate-200 px-2 text-left text-sm" placeholder="#FF0000"><span class="size-5 shrink-0 rounded border border-slate-200" [style.backgroundColor]="item.colorCode"></span></div></td> }
                                  <td class="px-2 py-2 text-center"><button type="button" (click)="removeAttributeValue(i, valueIndex)" [disabled]="row.values.length === 1" class="rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30" aria-label="حذف مقدار"><app-icon name="trash-2" size="15" /></button></td>
                                </tr>
                              }
                            </tbody>
                          </table>
                        </div>
                      </div>
                      <div class="flex justify-end sm:col-span-2"><button type="button" (click)="removeAttributeRow(i)" class="text-xs font-semibold text-rose-600 hover:text-rose-700">حذف این ویژگی</button></div>
                    </div>
                  }
                </div>
                <div class="mt-4 flex flex-wrap gap-2">
                  <button type="button" (click)="addAttributeRow()" [disabled]="attributeRows().length >= attributeOptions().length" class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40">+ افزودن ویژگی</button>
                  <label class="flex items-center gap-2 text-sm text-slate-600">پیشوند SKU <input [value]="skuPrefix()" (input)="skuPrefix.set($any($event.target).value)" dir="ltr"  class="h-10 w-36 rounded-lg border border-slate-200 px-3 text-sm"></label>
                  <button type="button" (click)="generateVariantDrafts()" class="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700">ساخت ترکیب‌ها</button>
                </div>
                @if (variantDraftError()) { <p role="alert" class="mt-3 text-sm text-rose-600">{{ variantDraftError() }}</p> }
                @if (variantDrafts().length) {
                  <div class="mt-6">
                    <div class="mb-3 flex items-center justify-between gap-3"><h3 class="font-bold text-slate-800">تنوع‌های آماده ثبت</h3><span class="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700">{{ numberOfDrafts() }} ترکیب</span></div>
                    <div class="space-y-3">
                      @for (draft of variantDrafts(); track $index; let i = $index) {
                        <div class="rounded-xl border border-slate-200 p-4">
                          <div class="mb-3 flex flex-wrap items-center justify-between gap-2"><p class="text-sm font-bold text-slate-800">{{ draft.label }}</p><span class="text-xs text-slate-400">تنوع {{ i + 1 }}</span></div>
                          <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                            <label class="text-xs font-semibold text-slate-600">SKU<input [value]="draft.sku" (input)="updateDraftSku(i, $any($event.target).value)" dir="ltr"  class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal"></label>
                            <label class="text-xs font-semibold text-slate-600">قیمت فروش<input [value]="draft.price ?? ''" (input)="updateDraftPrice(i, $any($event.target).value)" type="number" min="0" step="any" required dir="ltr" class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal"></label>
                            <label class="text-xs font-semibold text-slate-600">قیمت تمام‌شده<input [value]="draft.costPrice ?? ''" (input)="updateDraftCost(i, $any($event.target).value)" type="number" min="0" step="any" dir="ltr" class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal"></label>
                            <label class="text-xs font-semibold text-slate-600">موجودی اولیه<input [value]="draft.stockQuantity ?? ''" (input)="updateDraftStock(i, $any($event.target).value)" type="number" min="0" step="1" required dir="ltr" class="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal"></label>
                          </div>
                        </div>
                      }
                    </div>
                    <p class="mt-3 text-xs leading-6 text-slate-500">همه تنوع‌ها در همین مرحله ساخته می‌شوند. برای هر ترکیب SKU مستقل لازم است؛ تنوع‌ها پس از ثبت به‌صورت غیرفعال ساخته می‌شوند و می‌توانید بعداً آن‌ها و خود محصول را فعال کنید.</p>
                  </div>
                }
              }
            </section>
          }

          <section class="border-t border-slate-100 py-7">
            <div class="flex items-center justify-between gap-3">
              <div>
                <h2 class="font-bold text-slate-900">دسته‌بندی‌ها</h2>
                <p class="mt-1 text-xs leading-6 text-slate-500">دسته‌بندی‌های مرتبط با محصول را انتخاب کنید.</p>
              </div>
              <span class="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{{ selectedCategoryIds().length.toLocaleString('fa-IR') }} انتخاب‌شده</span>
            </div>
            @if (categories().length) {
              <div class="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white">
                @for (category of categories(); track category.id) {
                  <label class="flex min-h-12 items-center gap-3 border-b border-slate-100 px-3 py-2.5 text-sm text-slate-700 last:border-b-0 hover:bg-slate-50" [style.paddingInlineStart.px]="12 + category.depth * 24">
                    <input type="checkbox" [checked]="selectedCategoryIds().includes(category.id)" [disabled]="!category.isActive && !selectedCategoryIds().includes(category.id)" (change)="toggleCategory(category.id, $any($event.target).checked)" class="size-4 shrink-0 accent-indigo-600">
                    @if (category.depth > 0) { <span aria-hidden="true" class="shrink-0 text-slate-300">└</span> }
                    <span class="min-w-0 flex-1">{{ category.name }}</span>
                    @if (!category.isActive) { <span class="shrink-0 text-[11px] text-slate-400">غیرفعال</span> }
                  </label>
                }
              </div>
            } @else {
              <p class="mt-4 rounded-xl bg-amber-50 p-4 text-sm leading-7 text-amber-800">دسته‌بندی فعالی برای انتخاب در دسترس نیست یا مجوز دریافت دسته‌بندی‌ها را ندارید.</p>
            }
            @if (categoryError()) {
              <p class="mt-3 text-xs text-rose-600">{{ categoryError() }}</p>
            }
          </section>

          @if (!productId && form.controls.type.value === 'Variable') {
            <div class="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-7 text-sky-800">برای فعال‌سازی محصول متغیر، ابتدا حداقل یک تنوع فعال به آن اضافه کنید.</div>
          }

          <section class="border-t border-slate-100 py-7">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div><h2 class="font-bold text-slate-900">تصاویر محصول</h2><p class="mt-1 text-xs leading-6 text-slate-500">{{ productId ? 'مدیریت تصاویر ثبت‌شده برای محصول' : 'تصاویر پس از ایجاد محصول به گالری آن اضافه می‌شوند.' }}</p></div>
              @if (productId && product?.type === 'Variable') { <a *appHasPermission="'products.edit'" [routerLink]="['/admin/products', productId, 'variants']" class="inline-flex min-h-10 items-center rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">مدیریت تنوع‌ها و تصاویر آن‌ها</a> }
            </div>
            @if (!productId) {
              <app-media-center class="mt-4 block" label="انتخاب تصاویر محصول" [multiple]="true" [selectedIds]="selectedImageIds()" (selectedIdsChange)="selectedImageIds.set($event)" />
              <p class="mt-2 text-xs text-slate-400">اولین تصویر به‌عنوان تصویر اصلی ثبت می‌شود.</p>
            } @else {
              @if (productImagesLoading()) { <p class="mt-4 text-sm text-slate-500">در حال دریافت تصاویر...</p> }
              @if (productImagesError()) { <p role="alert" class="mt-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{{ productImagesError() }}</p> }
              <app-media-center *appHasPermission="'products.edit'" class="mt-4 block" label="افزودن تصویر به گالری" [multiple]="true" (selectedIdsChange)="addProductImages($event)" />
              @if (productImages().length) {
                <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  @for (image of productImages(); track image.id) {
                    <article class="overflow-hidden rounded-xl border border-slate-200">
                      <img [src]="productImageUrl(image.mediaId)" [alt]="image.altText || product?.name || 'تصویر محصول'" class="aspect-square w-full bg-slate-50 object-contain">
                      <div class="space-y-2 p-3">
                        @if (image.isMain) { <span class="inline-flex rounded-full bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700">تصویر اصلی</span> }
                        @else { <button *appHasPermission="'products.edit'" type="button" (click)="setProductMainImage(image)" [disabled]="productImagesBusy()" class="text-xs font-semibold text-indigo-700 disabled:opacity-50">انتخاب به‌عنوان تصویر اصلی</button> }
                        @if (editingProductAltId() === image.id) {
                          <input [value]="productAltDraft()" (input)="productAltDraft.set($any($event.target).value)" [disabled]="productImagesBusy()" class="h-9 w-full rounded-lg border border-slate-200 px-2 text-xs" placeholder="متن جایگزین تصویر">
                          <div class="flex flex-wrap gap-2"><button *appHasPermission="'products.edit'" type="button" (click)="saveProductImageAlt(image)" [disabled]="productImagesBusy()" class="text-xs font-semibold text-indigo-700">ذخیره</button><button type="button" (click)="editingProductAltId.set(null)" class="text-xs text-slate-500">انصراف</button></div>
                        } @else {
                          <p class="line-clamp-2 text-[10px] text-slate-500">{{ image.altText || 'متن جایگزین ثبت نشده است.' }}</p>
                          <button *appHasPermission="'products.edit'" type="button" (click)="editProductImageAlt(image)" class="text-xs font-semibold text-indigo-700">ویرایش متن جایگزین</button>
                        }
                        <button *appHasPermission="'products.edit'" type="button" (click)="deleteProductImage(image)" [disabled]="productImagesBusy()" class="block text-xs font-semibold text-rose-600 disabled:opacity-50">حذف تصویر</button>
                      </div>
                    </article>
                  }
                </div>
              } @else if (!productImagesLoading()) { <p class="mt-4 rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">هنوز تصویری برای این محصول ثبت نشده است.</p> }
            }
          </section>



          <div class="flex flex-col-reverse gap-3 border-t border-slate-100 pt-6 sm:flex-row sm:justify-end">
            <a routerLink="/admin/products" class="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-600 hover:bg-slate-50">انصراف</a>
            <button *appHasPermission="['products.create', 'products.edit']" type="submit" [disabled]="isSaving()" class="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-8 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ isSaving() ? 'در حال ذخیره...' : (productId ? 'ذخیره تغییرات' : 'ایجاد محصول') }}
            </button>
          </div>
        </form>
      }
    </section>
  `,
})
export class ProductEditorPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ProductApiService);
  private readonly lookups = inject(ProductLookupService);
  private readonly variantApi = inject(VariantApiService);
  private readonly seoApi = inject(SeoApiService);

  readonly productId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly categoryError = signal('');
  protected readonly brands = signal<BrandOption[]>([]);
  protected readonly attributeOptions = signal<ProductAttributeOption[]>([]);
  protected readonly attributeRows = signal<AttributeDraft[]>([]);
  protected readonly variantDrafts = signal<VariantDraft[]>([]);
  protected readonly variantDraftError = signal('');
  protected readonly skuPrefix = signal('VAR');
  protected readonly categories = signal<CategoryOption[]>([]);
  protected readonly selectedCategoryIds = signal<number[]>([]);
  protected readonly selectedImageIds = signal<string[]>([]);
  protected readonly productImages = signal<ProductImage[]>([]);
  protected readonly productImagesLoading = signal(false);
  protected readonly productImagesBusy = signal(false);
  protected readonly productImagesError = signal('');
  protected readonly editingProductAltId = signal<number | null>(null);
  protected readonly productAltDraft = signal('');
  protected product: ProductDetails | null = null;

  protected readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    slug: [''],
    description: [''],
    brandId: [''],
    type: ['Variable' as 'Variable' | 'Simple' | 'Downloadable'],
    sku: [''],
    price: [0],
    costPrice: [null as number | null],
    stockQuantity: [0],
    isActive: [this.auth.hasPermission('products.activate')],
    downloadLimit: [null as number | null],
    downloadExpiryDays: [null as number | null],
  });

  constructor() {
    forkJoin({
      brands: this.lookups.getBrands(),
      categories: this.lookups.getCategoryTree(),
      attributes: this.variantApi.getAttributes(),
      product: this.productId ? this.api.getById(this.productId) : of(null),
    }).subscribe({
      next: ({ brands, categories, attributes, product }) => {
        this.attributeOptions.set(attributes.items.filter((attribute) => attribute.isActive));
        this.brands.set(brands.items.filter((brand) => brand.isActive || product?.brandId === brand.id));
        this.categories.set(this.flattenCategories(categories));
        this.product = product;
        if (product) {
          this.form.patchValue({
            name: product.name,
            slug: product.slug,
            description: product.description ?? '',
            brandId: product.brandId?.toString() ?? '',
            type: product.type,
            downloadLimit: product.downloadLimit,
            downloadExpiryDays: product.downloadExpiryDays,
          });
          this.selectedCategoryIds.set(product.categories.map((category) => category.id));
          this.loadProductImages(product.id);
        }
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'اطلاعات محصول یا گزینه‌های انتخابی دریافت نشدند.'));
      },
    });
  }


  protected productImageUrl(mediaId: string): string {
    return '/api/Media/' + encodeURIComponent(mediaId) + '/file?thumbnail=true';
  }

  private loadProductImages(productId: number): void {
    this.productImagesLoading.set(true);
    this.api.getImages(productId).subscribe({
      next: (images) => { this.productImages.set(images); this.productImagesLoading.set(false); },
      error: (error: unknown) => { this.productImagesLoading.set(false); this.productImagesError.set(this.readError(error, 'دریافت تصاویر محصول انجام نشد.')); },
    });
  }

  protected addProductImages(mediaIds: string[]): void {
    if (!this.productId || this.productImagesBusy() || !mediaIds.length) return;
    const existing = new Set(this.productImages().map((image) => image.mediaId));
    const ids = mediaIds.filter((id) => !existing.has(id));
    if (!ids.length) { this.productImagesError.set('تصاویر انتخاب‌شده از قبل در گالری وجود دارند.'); return; }
    this.productImagesBusy.set(true);
    this.productImagesError.set('');
    const attachNext = (index: number): void => {
      if (index >= ids.length) { this.productImagesBusy.set(false); this.loadProductImages(this.productId!); return; }
      this.api.addImage(this.productId!, { mediaId: ids[index], displayOrder: this.productImages().length + index, isMain: this.productImages().length === 0 && index === 0 }).subscribe({
        next: () => attachNext(index + 1),
        error: (error: unknown) => { this.productImagesBusy.set(false); this.productImagesError.set(this.readError(error, 'افزودن تصویر انجام نشد.')); this.loadProductImages(this.productId!); },
      });
    };
    attachNext(0);
  }

  protected setProductMainImage(image: ProductImage): void {
    if (!this.productId || this.productImagesBusy()) return;
    this.productImagesBusy.set(true);
    this.api.editImage(this.productId, image.id, { isMain: true, rowVersion: image.rowVersion }).subscribe({
      next: () => { this.productImagesBusy.set(false); this.loadProductImages(this.productId!); },
      error: (error: unknown) => { this.productImagesBusy.set(false); this.productImagesError.set(this.readError(error, 'انتخاب تصویر اصلی انجام نشد.')); },
    });
  }

  protected deleteProductImage(image: ProductImage): void {
    if (!this.productId || this.productImagesBusy()) return;
    this.productImagesBusy.set(true);
    this.api.deleteImage(this.productId, image.id).subscribe({
      next: () => { this.productImagesBusy.set(false); this.loadProductImages(this.productId!); },
      error: (error: unknown) => { this.productImagesBusy.set(false); this.productImagesError.set(this.readError(error, 'حذف تصویر انجام نشد.')); },
    });
  }

  protected editProductImageAlt(image: ProductImage): void {
    this.editingProductAltId.set(image.id);
    this.productAltDraft.set(image.altText ?? '');
  }

  protected saveProductImageAlt(image: ProductImage): void {
    if (!this.productId || this.productImagesBusy()) return;
    this.productImagesBusy.set(true);
    this.seoApi.updateProductImageAlt(image.id, { altText: this.productAltDraft().trim() || null, rowVersion: image.rowVersion }).subscribe({
      next: () => { this.editingProductAltId.set(null); this.productImagesBusy.set(false); this.loadProductImages(this.productId!); },
      error: (error: unknown) => { this.productImagesBusy.set(false); this.productImagesError.set(this.readError(error, 'ذخیره متن جایگزین انجام نشد.')); },
    });
  }

  protected numberOfDrafts(): number { return this.variantDrafts().length; }

  protected attributeById(id: number): ProductAttributeOption | undefined {
    return this.attributeOptions().find((item) => item.id === id);
  }

  protected addAttributeRow(): void {
    const used = new Set(this.attributeRows().map((row) => row.attributeId));
    const next = this.attributeOptions().find((item) => !used.has(item.id));
    if (!next) return;
    this.attributeRows.set([...this.attributeRows(), { attributeId: next.id, values: [{ value: '', colorCode: '' }] }]);
    this.variantDrafts.set([]);
    this.variantDraftError.set('');
  }

  protected removeAttributeRow(index: number): void {
    this.attributeRows.set(this.attributeRows().filter((_, i) => i !== index));
    this.variantDrafts.set([]);
  }

  protected updateAttributeId(index: number, value: string): void {
    const rows = [...this.attributeRows()];
    rows[index] = { ...rows[index], attributeId: Number(value), values: rows[index].values.map(item => ({ ...item, colorCode: '' })) };
    this.attributeRows.set(rows);
    this.variantDrafts.set([]);
  }

  protected addAttributeValue(index: number): void {
    const rows = [...this.attributeRows()];
    rows[index] = { ...rows[index], values: [...rows[index].values, { value: '', colorCode: '' }] };
    this.attributeRows.set(rows);
    this.variantDrafts.set([]);
  }

  protected removeAttributeValue(index: number, valueIndex: number): void {
    const rows = [...this.attributeRows()];
    if (rows[index].values.length <= 1) return;
    rows[index] = { ...rows[index], values: rows[index].values.filter((_, i) => i !== valueIndex) };
    this.attributeRows.set(rows);
    this.variantDrafts.set([]);
  }

  protected updateAttributeValue(index: number, valueIndex: number, value: string): void {
    this.updateAttributeValueDraft(index, valueIndex, { value });
  }

  protected updateAttributeColor(index: number, valueIndex: number, colorCode: string): void {
    this.updateAttributeValueDraft(index, valueIndex, { colorCode });
  }

  private updateAttributeValueDraft(index: number, valueIndex: number, patch: Partial<AttributeValueDraft>): void {
    const rows = [...this.attributeRows()];
    const values = [...rows[index].values];
    values[valueIndex] = { ...values[valueIndex], ...patch };
    rows[index] = { ...rows[index], values };
    this.attributeRows.set(rows);
    this.variantDrafts.set([]);
  }

  protected generateVariantDrafts(): void {
    const rows = this.attributeRows();
    if (!rows.length) { this.variantDraftError.set('حداقل یک ویژگی برای ساخت تنوع انتخاب کنید.'); return; }
    if (rows.length > 10) { this.variantDraftError.set('هر تنوع حداکثر می‌تواند ۱۰ ویژگی داشته باشد.'); return; }
    if (new Set(rows.map(row => row.attributeId)).size !== rows.length) { this.variantDraftError.set('هر ویژگی فقط یک‌بار می‌تواند انتخاب شود.'); return; }

    const selections: { attribute: ProductAttributeOption; values: { value: string; colorCode: string | null }[] }[] = [];
    for (const row of rows) {
      const attribute = this.attributeById(row.attributeId);
      const enteredValues = row.values.map(item => ({ value: item.value.trim(), colorCode: item.colorCode.trim() })).filter(item => item.value);
      if (!attribute || !enteredValues.length) { this.variantDraftError.set('برای تمام ویژگی‌ها حداقل یک مقدار وارد کنید.'); return; }
      if (enteredValues.some(item => item.value.length > 150)) { this.variantDraftError.set('مقدار هر ویژگی حداکثر می‌تواند ۱۵۰ کاراکتر باشد.'); return; }
      if (attribute.isColor && enteredValues.some(item => !/^#[0-9a-fA-F]{6}$/.test(item.colorCode))) {
        this.variantDraftError.set(`برای هر مقدار از ویژگی رنگی «${attribute.name}»، یک کد رنگ معتبر با قالب #RRGGBB وارد کنید.`);
        return;
      }
      if (!attribute.isColor && enteredValues.some(item => item.colorCode)) {
        this.variantDraftError.set(`ویژگی «${attribute.name}» رنگی نیست و نباید برای آن کد رنگ وارد شود.`);
        return;
      }

      selections.push({ attribute, values: enteredValues.map(item => ({ value: item.value, colorCode: attribute.isColor ? item.colorCode.toUpperCase() : null })) });
    }

    let combinations: VariantAttributeInput[][] = [[]];
    for (const selection of selections) {
      combinations = combinations.flatMap(existing => selection.values.map(item => [...existing, { attributeId: selection.attribute.id, value: item.value, colorCode: item.colorCode }]));
    }
    const prefix = this.skuPrefix().trim();
    const drafts = combinations.map((attributes, index) => ({
      label: attributes.map(item => `${this.attributeById(item.attributeId)?.name}: ${item.value}`).join(' / '),
      sku: `${prefix}-${String(index + 1).padStart(3, '0')}`,
      price: null,
      costPrice: null,
      stockQuantity: null,
      attributes,
    }));
    this.variantDrafts.set(drafts);
    this.variantDraftError.set('');
  }
  protected updateDraftSku(index: number, sku: string): void { this.updateDraft(index, { sku }); }
  protected updateDraftPrice(index: number, value: string): void { this.updateDraft(index, { price: value === '' ? null : Number(value) }); }
  protected updateDraftCost(index: number, value: string): void { this.updateDraft(index, { costPrice: value === '' ? null : Number(value) }); }
  protected updateDraftStock(index: number, value: string): void { this.updateDraft(index, { stockQuantity: value === '' ? null : Number(value) }); }
  private updateDraft(index: number, patch: Partial<VariantDraft>): void {
    const drafts = [...this.variantDrafts()];
    drafts[index] = { ...drafts[index], ...patch };
    this.variantDrafts.set(drafts);
  }

  private createVariants(productId: number, drafts: VariantDraft[], index: number): void {
    if (index >= drafts.length) {
      this.attachProductImages(productId, this.selectedImageIds(), 0);
      return;
    }
    const draft = drafts[index];
    this.variantApi.create({
      productId,
      sku: draft.sku.trim(),
      description: null,
      useProductDescription: true,
      useProductImages: true,
      price: draft.price!,
      ...(draft.costPrice === null ? {} : { costPrice: Number(draft.costPrice) }),
      stockQuantity: draft.stockQuantity!,
      isActive: false,
      attributes: draft.attributes,
    }).subscribe({
      next: () => this.createVariants(productId, drafts, index + 1),
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(`محصول ساخته شد، اما ثبت تنوع شماره ${index + 1} ناموفق بود: ${this.readError(error, 'خطای نامشخص')}. از صفحه مدیریت تنوع‌ها می‌توانید ادامه دهید.`);
        void this.router.navigateByUrl(`/admin/products/${productId}/variants`);
      },
    });
  }

  protected toggleCategory(id: number, checked: boolean): void {
    const selected = this.selectedCategoryIds();
    this.categoryError.set('');
    this.selectedCategoryIds.set(checked ? [...selected, id] : selected.filter((value) => value !== id));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    if (!this.productId && this.form.controls.type.value === 'Variable') {
      const drafts = this.variantDrafts();
      if (!drafts.length) {
        this.variantDraftError.set('ابتدا ترکیب‌های تنوع را بسازید.');
        return;
      }
      if (drafts.some((draft) => draft.price === null || !Number.isFinite(draft.price) || draft.price < 0 || draft.stockQuantity === null || !Number.isFinite(draft.stockQuantity) || draft.stockQuantity < 0 || !draft.sku.trim())) {
        this.variantDraftError.set('برای هر تنوع، SKU، قیمت فروش و موجودی معتبر وارد کنید. بهای تمام‌شده اختیاری است.');
        return;
      }
      this.variantDraftError.set('');
    }

    const value = this.form.getRawValue();
    const brandId = value.brandId ? Number(value.brandId) : null;
    const common = {
      name: value.name.trim(),
      description: value.description.trim(),
      categoryIds: this.selectedCategoryIds(),
    };
    this.isSaving.set(true);
    this.errorMessage.set('');

    const request = this.productId && this.product
      ? this.api.edit(this.productId, {
          ...common,
          ...(value.slug.trim() ? { slug: value.slug.trim() } : {}),
          ...(this.product.type !== 'Downloadable' && brandId ? { brandId } : {}),
          ...((this.product.type === 'Downloadable' || !brandId) && this.product.brandId ? { removeBrand: true } : {}),
          ...(this.product.type === 'Downloadable' ? { downloadLimit: Number(value.downloadLimit ?? 0), downloadExpiryDays: Number(value.downloadExpiryDays ?? 0) } : {}),
          rowVersion: this.product.rowVersion,
        })
      : this.api.create({
          ...common,
          slug: value.slug.trim() || null,
          ...(value.type !== 'Downloadable' && brandId ? { brandId } : {}),
          type: value.type,
          ...(value.type !== 'Variable' ? { sku: value.sku.trim(), price: Number(value.price), costPrice: value.costPrice === null ? null : Number(value.costPrice), stockQuantity: value.type === 'Downloadable' ? 0 : Number(value.stockQuantity) } : {}),
          ...(value.type === 'Downloadable' ? { downloadLimit: value.downloadLimit ? Number(value.downloadLimit) : null, downloadExpiryDays: value.downloadExpiryDays ? Number(value.downloadExpiryDays) : null } : {}),
          isActive: value.type === 'Variable' ? false : value.isActive,
        });

    request.subscribe({
      next: (saved) => {
        if (!this.productId && value.type === 'Variable') { this.createVariants(saved.id, this.variantDrafts(), 0); return; }
        const imageIds = this.productId ? [] : this.selectedImageIds();
        if (!imageIds.length) {
          this.isSaving.set(false);
          void this.router.navigateByUrl(`/admin/products/${saved.id}`);
          return;
        }
        this.attachProductImages(saved.id, imageIds, 0);
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(this.readError(error, 'ذخیره اطلاعات محصول انجام نشد.'));
      },
    });
  }

  private attachProductImages(productId: number, ids: string[], index: number): void {
    if (index >= ids.length) {
      this.isSaving.set(false);
      void this.router.navigateByUrl(`/admin/products/${productId}`);
      return;
    }
    this.api.addImage(productId, { mediaId: ids[index], displayOrder: index, isMain: index === 0 }).subscribe({
      next: () => this.attachProductImages(productId, ids, index + 1),
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.errorMessage.set(this.readError(error, 'محصول ایجاد شد، اما اتصال یکی از تصاویر انجام نشد. می‌توانید تصویر را از صفحه جزئیات محصول اضافه کنید.'));
        void this.router.navigateByUrl(`/admin/products/${productId}`);
      },
    });
  }

  private flattenCategories(tree: CategoryTreeItem[]): CategoryOption[] {
    const result: CategoryOption[] = [];
    const visit = (items: CategoryTreeItem[], depth: number) => {
      for (const item of items) {
        result.push({ ...item, depth });
        visit(item.children ?? [], depth + 1);
      }
    };
    visit(tree, 0);
    return result;
  }

  private readError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'برای این عملیات یا دریافت گزینه‌ها مجوز کافی ندارید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
