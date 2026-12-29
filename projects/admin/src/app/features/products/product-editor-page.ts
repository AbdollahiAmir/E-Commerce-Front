import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { BrandOption, CategoryTreeItem, ProductDetails, ProductImage } from '../../core/products/product.models';
import { ProductApiService } from '../../core/products/product-api.service';
import { ProductLookupService } from '../../core/products/product-lookup.service';
import { VariantApiService } from '../../core/products/variant-api.service';
import { CreateVariantRequest, EditVariantRequest, ProductAttributeOption, ProductVariant, VariantAttributeInput } from '../../core/products/variant.models';
import { SeoApiService } from '../../core/seo/seo-api.service';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import { AuthService } from '../../core/auth/auth.service';

type CategoryOption = CategoryTreeItem & { depth: number };
type VariantDraftAttribute = { attributeId: number; value: string; colorCode: string };
type VariantDraft = { sku: string; price: string; costPrice: string; stockQuantity: string; attributes: VariantDraftAttribute[] };

import { IconComponent } from '../../shared/ui/icon.component';

@Component({
  selector: 'app-product-editor',
  imports: [IconComponent, ReactiveFormsModule, RouterLink, MediaCenterComponent, HasPermissionDirective],
  template: `
    <section class="fixed inset-0 z-[90] overflow-y-auto bg-slate-950/45 p-3 sm:p-6"><div class="mx-auto max-w-4xl rounded-2xl bg-[var(--color-background)]">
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
          <div role="alert" class="mb-5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }} @if (createdProductId(); as createdId) { <a [routerLink]="['/admin/products', createdId, 'variants']" class="mr-2 font-bold underline">مدیریت تنوع‌های محصول</a> }</div>
        }
        <form [formGroup]="form" (ngSubmit)="save()" class="rounded-2xl border border-slate-200 bg-white px-5 py-6 shadow-sm sm:px-7 sm:py-8">
          <div class="mb-6 grid grid-cols-3 gap-2">@for (label of ['اطلاعات محصول','دسته‌بندی و تنوع','تصاویر']; track $index) { <button type="button" (click)="formStep.set($index)" [disabled]="$index > formStep()" [class.bg-indigo-600]="formStep()===$index" [class.text-white]="formStep()===$index" class="rounded-lg bg-slate-100 px-2 py-3 text-xs font-semibold">{{ label }}</button> }</div>
          <section class="pb-7" [hidden]="formStep() !== 0">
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
                <span class="mb-2 block text-sm font-semibold text-slate-700">نشانی محصول</span>
                <input formControlName="slug"  dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-left text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="product-url">
                <span class="mt-1 block text-xs text-slate-400">در صورت خالی‌بودن، نشانی از نام محصول ساخته می‌شود.</span>
              </label>
              <label class="block sm:col-span-2">
                <span class="mb-2 block text-sm font-semibold text-slate-700">توضیحات</span>
                <textarea formControlName="description"  rows="5" class="w-full rounded-xl border border-slate-200 p-4 text-sm leading-7 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" placeholder="توضیح کوتاهی درباره محصول..."></textarea>
              </label>
              @if (form.controls.type.value !== 'Variable') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">کد محصول</span><input formControlName="sku" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت فروش <span class="text-rose-500">*</span></span><input formControlName="price" type="number" min="0" step="0.01" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label><label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">قیمت تمام‌شده</span><input formControlName="costPrice" type="number" min="0" step="0.01" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label>@if (form.controls.type.value === 'Simple') { <label class="block"><span class="mb-2 block text-sm font-semibold text-slate-700">موجودی</span><input formControlName="stockQuantity" type="number" min="0" step="1" dir="ltr" class="h-12 w-full rounded-xl border border-slate-200 px-4 text-sm"></label> } }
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

                    <section class="border-t border-slate-100 py-7" [hidden]="formStep() !== 1">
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
            <section class="border-t border-slate-100 py-7" [hidden]="formStep() !== 1">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">تنوع‌های محصول</h2><p class="mt-1 text-xs leading-6 text-slate-500">تنوع‌ها همراه محصول ثبت می‌شوند؛ SKU خالی را بک‌اند به‌صورت یکتا تولید می‌کند.</p></div>
                <button type="button" (click)="addVariantDraft()" class="h-9 rounded-lg border border-indigo-200 px-3 text-xs font-semibold text-indigo-700 hover:bg-indigo-50">افزودن تنوع</button>
              </div>
              @if (attributesLoading()) { <p class="mt-3 text-xs text-slate-500">در حال دریافت ویژگی‌ها...</p> }
              @if (!attributeOptions().length && !attributesLoading()) { <p class="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-6 text-amber-800">برای تعریف تنوع، ابتدا از بخش ویژگی‌های محصولات حداقل یک ویژگی فعال ایجاد کنید.</p> }
              <div class="mt-4 space-y-4">
                @for (variant of variantDrafts(); track $index; let variantIndex = $index) {
                  <article class="rounded-xl border border-slate-200 p-4">
                    <div class="mb-3 flex items-center justify-between gap-3"><h3 class="text-sm font-bold text-slate-800">تنوع {{ (variantIndex + 1).toLocaleString('fa-IR') }}</h3><button type="button" (click)="removeVariantDraft(variantIndex)" [disabled]="variantDrafts().length <= 1" class="text-xs font-semibold text-rose-600 disabled:opacity-30">حذف تنوع</button></div>
                    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label class="text-xs font-semibold text-slate-600">کد محصول (اختیاری)<input [value]="variant.sku" (input)="updateVariantDraft(variantIndex,'sku',$any($event.target).value)" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                      <label class="text-xs font-semibold text-slate-600">قیمت فروش *<input type="number" min="0" step="0.01" [value]="variant.price" (input)="updateVariantDraft(variantIndex,'price',$any($event.target).value)" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                      <label class="text-xs font-semibold text-slate-600">قیمت تمام‌شده<input type="number" min="0" step="0.01" [value]="variant.costPrice" (input)="updateVariantDraft(variantIndex,'costPrice',$any($event.target).value)" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                      <label class="text-xs font-semibold text-slate-600">موجودی اولیه<input type="number" min="0" step="1" [value]="variant.stockQuantity" (input)="updateVariantDraft(variantIndex,'stockQuantity',$any($event.target).value)" dir="ltr" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm font-normal"></label>
                    </div>
                    <div class="mt-4 border-t border-slate-100 pt-3">
                      <div class="mb-2 flex items-center justify-between"><span class="text-xs font-bold text-slate-700">ویژگی‌های این تنوع</span><button type="button" (click)="addVariantAttribute(variantIndex)" class="text-xs font-semibold text-indigo-600">افزودن ویژگی</button></div>
                      @for (attribute of variant.attributes; track $index; let attributeIndex = $index) {
                        <div class="mb-2 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                          <select [value]="attribute.attributeId || ''" (change)="updateVariantAttribute(variantIndex,attributeIndex,'attributeId',$any($event.target).value)" class="h-10 min-w-0 rounded-lg border border-slate-200 bg-white px-2 text-xs"><option value="">انتخاب ویژگی</option>@for (option of attributeOptions(); track option.id) { <option [value]="option.id">{{ option.name }}</option> }</select>
                          <input [value]="attribute.value" (input)="updateVariantAttribute(variantIndex,attributeIndex,'value',$any($event.target).value)" placeholder="مقدار ویژگی" class="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-xs">
                          <input [value]="attribute.colorCode" (input)="updateVariantAttribute(variantIndex,attributeIndex,'colorCode',$any($event.target).value)" placeholder="کد رنگ، در صورت نیاز" dir="ltr" class="h-10 min-w-0 rounded-lg border border-slate-200 px-3 text-xs">
                          <button type="button" (click)="removeVariantAttribute(variantIndex,attributeIndex)" [disabled]="variant.attributes.length <= 1" class="px-2 text-xs text-rose-600 disabled:opacity-30">حذف</button>
                        </div>
                      }
                    </div>
                  </article>
                }
              </div>
            </section>
          }

          <section class="border-t border-slate-100 py-7" [hidden]="formStep() !== 2">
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



          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
            <button type="button" (click)="previousFormStep()" [disabled]="formStep()===0" class="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold disabled:opacity-40">مرحله قبل</button>
            <div class="flex flex-wrap gap-2">
            <a routerLink="/admin/products" class="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-600 hover:bg-slate-50">انصراف</a>
            @if (formStep() < 2) { <button type="button" (click)="nextFormStep()" class="h-11 rounded-xl bg-indigo-600 px-7 text-sm font-bold text-white">مرحله بعد</button> } @else { <button *appHasPermission="['products.create', 'products.edit']" type="submit" [disabled]="isSaving() || !!createdProductId()" class="inline-flex h-12 items-center justify-center rounded-xl bg-indigo-600 px-8 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">
              {{ isSaving() ? 'در حال ذخیره...' : (productId ? 'ذخیره تغییرات' : 'ایجاد محصول') }}
            </button> }
            </div>
          </div>
        </form>
      }
    </div></section>
  `,
})
export class ProductEditorPage {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ProductApiService);
  private readonly variantApi = inject(VariantApiService);
  private readonly lookups = inject(ProductLookupService);
  private readonly seoApi = inject(SeoApiService);

  readonly productId = Number(this.route.snapshot.paramMap.get('id')) || null;
  protected readonly formStep = signal(0);
  protected readonly isLoading = signal(true);
  protected readonly isSaving = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly categoryError = signal('');
  protected readonly brands = signal<BrandOption[]>([]);
  protected readonly categories = signal<CategoryOption[]>([]);
  protected readonly selectedCategoryIds = signal<number[]>([]);
  protected readonly selectedImageIds = signal<string[]>([]);
  protected readonly productImages = signal<ProductImage[]>([]);
  protected readonly productImagesLoading = signal(false);
  protected readonly productImagesBusy = signal(false);
  protected readonly productImagesError = signal('');
  protected readonly editingProductAltId = signal<number | null>(null);
  protected readonly productAltDraft = signal('');
  protected readonly attributeOptions = signal<ProductAttributeOption[]>([]);
  protected readonly attributesLoading = signal(false);
  protected readonly variantDrafts = signal<VariantDraft[]>([{ sku: '', price: '', costPrice: '', stockQuantity: '0', attributes: [{ attributeId: 0, value: '', colorCode: '' }] }]);
  protected readonly defaultVariant = signal<ProductVariant | null>(null);
  protected readonly createdProductId = signal<number | null>(null);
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
    if (!this.productId) {
      this.attributesLoading.set(true);
      this.variantApi.getAttributes().subscribe({ next: result => { this.attributeOptions.set(result.items.filter(item => item.isActive)); this.attributesLoading.set(false); }, error: () => this.attributesLoading.set(false) });
    }
    forkJoin({
      brands: this.lookups.getBrands(),
      categories: this.lookups.getCategoryTree(),
      product: this.productId ? this.api.getById(this.productId) : of(null),
    }).subscribe({
      next: ({ brands, categories, product }) => {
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
          if (product.defaultVariantId) {
            this.variantApi.getById(product.defaultVariantId).subscribe({
              next: (variant) => {
                this.defaultVariant.set(variant);
                this.form.patchValue({ sku: variant.sku, price: variant.price, costPrice: variant.costPrice ?? null, stockQuantity: variant.stockQuantity });
                this.isLoading.set(false);
              },
              error: (error: unknown) => {
                this.isLoading.set(false);
                this.errorMessage.set(this.readError(error, 'اطلاعات قیمت و مشخصات محصول دریافت نشد.'));
              },
            });
            return;
          }
        }
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'اطلاعات محصول یا گزینه‌های انتخابی دریافت نشدند.'));
      },
    });
  }


  protected previousFormStep(): void { this.formStep.update(step => Math.max(0, step - 1)); }
  protected nextFormStep(): void {
    if (this.formStep() === 0) { this.form.controls.name.markAsTouched(); if (this.form.controls.name.invalid) { this.errorMessage.set('نام محصول را وارد کنید.'); return; } }
    this.errorMessage.set('');
    this.formStep.update(step => Math.min(2, step + 1));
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

  protected toggleCategory(id: number, checked: boolean): void {
    const selected = this.selectedCategoryIds();
    this.categoryError.set('');
    this.selectedCategoryIds.set(checked ? [...selected, id] : selected.filter((value) => value !== id));
  }

  protected addVariantDraft(): void { this.variantDrafts.update(items => [...items, { sku: '', price: '', costPrice: '', stockQuantity: '0', attributes: [{ attributeId: 0, value: '', colorCode: '' }] }]); }
  protected removeVariantDraft(index: number): void { this.variantDrafts.update(items => items.filter((_, i) => i !== index)); }
  protected updateVariantDraft(index: number, key: 'sku' | 'price' | 'costPrice' | 'stockQuantity', value: string): void {
    this.variantDrafts.update(items => items.map((item, i) => i === index ? { ...item, [key]: value } : item));
  }
  protected addVariantAttribute(index: number): void {
    this.variantDrafts.update(items => items.map((item, i) => i === index ? { ...item, attributes: [...item.attributes, { attributeId: 0, value: '', colorCode: '' }] } : item));
  }
  protected removeVariantAttribute(index: number, attributeIndex: number): void {
    this.variantDrafts.update(items => items.map((item, i) => i === index ? { ...item, attributes: item.attributes.filter((_, j) => j !== attributeIndex) } : item));
  }
  protected updateVariantAttribute(index: number, attributeIndex: number, key: 'attributeId' | 'value' | 'colorCode', value: string): void {
    this.variantDrafts.update(items => items.map((item, i) => i === index ? { ...item, attributes: item.attributes.map((attribute, j) => j === attributeIndex ? { ...attribute, [key]: key === 'attributeId' ? Number(value) || 0 : value } : attribute) } : item));
  }
  private buildVariantRequests(productId: number): CreateVariantRequest[] {
    return this.variantDrafts().map(item => ({
      productId,
      sku: item.sku.trim() || null,
      description: null,
      useProductDescription: true,
      useProductImages: true,
      price: Number(item.price),
      costPrice: item.costPrice.trim() ? Number(item.costPrice) : null,
      stockQuantity: Number(item.stockQuantity || 0),
      isActive: false,
      attributes: item.attributes.filter(attribute => attribute.attributeId > 0 && attribute.value.trim()).map(attribute => ({
        attributeId: attribute.attributeId,
        value: attribute.value.trim(),
        colorCode: attribute.colorCode.trim() || null,
      } satisfies VariantAttributeInput)),
    }));
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;

    if (this.createdProductId()) return;
    const value = this.form.getRawValue();
    if (!this.productId && value.type === 'Variable') {
      if (!this.variantDrafts().length || this.variantDrafts().some(item => !item.price.trim() || !Number.isFinite(Number(item.price)) || item.attributes.filter(attribute => attribute.attributeId > 0 && attribute.value.trim()).length === 0)) {
        this.errorMessage.set('برای هر تنوع، قیمت و دست‌کم یک ویژگی با مقدار معتبر وارد کنید.');
        return;
      }
    }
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
        if (this.productId) this.product = saved;
        const imageIds = this.productId ? [] : this.selectedImageIds();
        const variantRequests = !this.productId && value.type === 'Variable' ? this.buildVariantRequests(saved.id) : [];
        const finish = () => {
          if (!imageIds.length) {
            this.isSaving.set(false);
            void this.router.navigateByUrl(`/admin/products/${saved.id}`);
            return;
          }
          this.attachProductImages(saved.id, imageIds, 0);
        };
        const defaultVariant = this.defaultVariant();
        if (this.productId && this.product && this.product.type !== 'Variable' && defaultVariant) {
          const variantRequest: EditVariantRequest = {
            ...(value.sku.trim() ? { sku: value.sku.trim() } : {}),
            price: Number(value.price),
            ...(value.costPrice === null ? { removeCostPrice: true } : { costPrice: Number(value.costPrice) }),
            ...(this.product.type === 'Simple' ? { stockQuantity: Number(value.stockQuantity) } : {}),
            rowVersion: defaultVariant.rowVersion,
          };
          this.variantApi.edit(defaultVariant.id, variantRequest).subscribe({
            next: () => finish(),
            error: (error: unknown) => {
              this.isSaving.set(false);
              this.errorMessage.set(this.readError(error, 'اطلاعات عمومی محصول ذخیره شد، اما قیمت و مشخصات آن ذخیره نشد. دوباره تلاش کنید.'));
            },
          });
          return;
        }
        if (variantRequests.length) {
          this.variantApi.createBatch(saved.id, variantRequests).subscribe({
            next: () => finish(),
            error: (error: unknown) => {
              this.isSaving.set(false);
              this.createdProductId.set(saved.id);
              this.errorMessage.set(this.readError(error, 'محصول ایجاد شد، اما ثبت گروهی تنوع‌ها انجام نشد. از لینک مدیریت تنوع‌ها برای تکمیل آن‌ها استفاده کنید.'));
            },
          });
          return;
        }
        finish();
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
