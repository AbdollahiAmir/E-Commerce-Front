import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { CatalogApiService } from '../../core/products/catalog-api.service';
import { CategoryDetails, CategoryListItem, CategoryTreeItem, CreateCategoryRequest, PagedCategories } from '../../core/products/catalog.models';

import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
interface ParentOption { id: number; label: string; }

@Component({
  selector: 'app-categories-page',
  imports: [FormsModule, MediaCenterComponent, HasPermissionDirective],
  template: `
    <section class="space-y-6">
      <header class="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div><p class="text-sm font-semibold text-indigo-600">مدیریت کاتالوگ</p><h1 class="mt-2 text-2xl font-bold text-slate-900">دسته‌بندی‌ها</h1><p class="mt-2 max-w-2xl text-sm leading-7 text-slate-500">ساختار درختی دسته‌بندی محصولات را بسازید؛ هر دسته می‌تواند زیرمجموعه‌ی دسته‌ی دیگری باشد.</p></div>
        <button *appHasPermission="'categories.manage'" type="button" (click)="showForm.set(!showForm())" class="h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white">{{ showForm() ? 'بستن فرم' : 'افزودن دسته‌بندی' }}</button>
      </header>
      @if (error()) { <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{{ error() }}</div> }
      @if (success()) { <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">{{ success() }}</div> }

      @if (showForm()) {
        <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <h2 class="font-bold text-slate-900">{{ editing() ? 'ویرایش دسته‌بندی' : 'ایجاد دسته‌بندی جدید' }}</h2>
          <form class="mt-5 grid gap-4 md:grid-cols-2" (ngSubmit)="save()">
            <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">نام دسته‌بندی *</span><input name="name" [(ngModel)]="name" required  class="h-11 w-full rounded-xl border border-slate-200 px-3 text-sm"></label>
            <label class="block"><span class="mb-2 block text-xs font-semibold text-slate-600">نشانی (Slug)</span><input name="slug" [(ngModel)]="slug"  dir="ltr" class="h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm" placeholder="mobile-phones"></label>
            <label class="block md:col-span-2"><span class="mb-2 block text-xs font-semibold text-slate-600">دسته‌بندی والد</span><select name="parentId" [(ngModel)]="parentId" class="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"><option [ngValue]="null">بدون والد (دسته‌ی اصلی)</option>@for (option of parentOptions(); track option.id) { <option [ngValue]="option.id">{{ option.label }}</option> }</select><span class="mt-1 block text-[11px] text-slate-400">در زمان ویرایش، خود دسته و زیرمجموعه‌هایش از گزینه‌ها حذف می‌شوند.</span></label>
            <label class="block md:col-span-2"><span class="mb-2 block text-xs font-semibold text-slate-600">توضیحات</span><textarea name="description" [(ngModel)]="description"  rows="3" class="w-full rounded-xl border border-slate-200 p-3 text-sm"></textarea></label>
            <div class="md:col-span-2">
              <app-media-center label="تصویر دسته‌بندی" [selectedIds]="imageId() ? [imageId()!] : []" (selectedIdsChange)="setImageSelection($event)" />
              <label class="mt-3 block"><span class="mb-2 block text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)</span><input name="imageAlt" [(ngModel)]="imageAlt"  class="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm"></label>
            </div>
            <label class="flex items-center gap-2 text-sm text-slate-700 md:col-span-2"><input type="checkbox" name="isActive" [(ngModel)]="isActive" class="size-4 accent-indigo-600"> دسته‌بندی فعال باشد</label>
            <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end md:col-span-2"><button type="button" (click)="cancelForm()" class="h-10 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600">انصراف</button><button *appHasPermission="'categories.manage'" type="submit" [disabled]="saving() || !name.trim()" class="h-10 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ saving() ? 'در حال ذخیره...' : 'ذخیره دسته‌بندی' }}</button></div>
          </form>
        </section>
      }

      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-end sm:justify-between sm:p-5"><div><h2 class="font-bold text-slate-900">فهرست دسته‌بندی‌ها</h2><p class="mt-1 text-xs text-slate-500">{{ totalCount().toLocaleString('fa-IR') }} دسته‌بندی در ساختار</p></div><form class="flex gap-2" (ngSubmit)="search()"><input name="query" [(ngModel)]="query" type="search" placeholder="جست‌وجوی دسته‌بندی..." class="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm sm:w-64"><button class="h-10 rounded-xl border border-slate-200 px-4 text-xs font-semibold">جست‌وجو</button></form></div>
        @if (loading()) { <div class="space-y-4 p-5">@for (n of [1,2,3,4]; track n) { <div class="h-12 animate-pulse rounded-xl bg-slate-100"></div> }</div> }
        @else if (items().length) {
          <div class="hidden overflow-x-auto md:block"><table class="w-full min-w-[820px] text-right"><thead class="bg-slate-50 text-xs text-slate-500"><tr><th class="px-5 py-4">دسته‌بندی</th><th class="px-4 py-4">Slug</th><th class="px-4 py-4">زیرمجموعه</th><th class="px-4 py-4">محصول مستقیم</th><th class="px-4 py-4">وضعیت</th><th class="px-5 py-4">عملیات</th></tr></thead><tbody class="divide-y divide-slate-100">@for (item of items(); track item.id) {
            <tr class="hover:bg-slate-50/70"><td class="px-5 py-4"><div class="flex items-center gap-3">@if (item.imageMediaId) { <img [src]="api.imageUrl(item.imageMediaId)" [alt]="item.name" class="size-10 rounded-lg object-cover"> } @else { <div class="size-10 rounded-lg bg-slate-100"></div> }<span class="text-sm font-semibold text-slate-800">{{ item.name }}</span></div></td><td class="px-4 py-4 text-xs text-slate-500" dir="ltr">{{ item.slug }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.childCount.toLocaleString('fa-IR') }}</td><td class="px-4 py-4 text-sm text-slate-600">{{ item.directProductCount.toLocaleString('fa-IR') }}</td><td class="px-4 py-4"><button *appHasPermission="'categories.manage'" type="button" (click)="toggleActive(item)" [disabled]="busyId() !== null" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-3 py-1 text-xs font-semibold disabled:opacity-50">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</button></td><td class="px-5 py-4"><div class="flex gap-2"><button *appHasPermission="'categories.manage'" type="button" (click)="edit(item)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold disabled:opacity-40">ویرایش</button><button *appHasPermission="'categories.manage'" type="button" (click)="delete(item)" [disabled]="busyId() !== null" class="rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40">{{ deletingId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>@if (deletingId() === item.id) { <button type="button" (click)="deletingId.set(null)" class="text-xs text-slate-500">لغو</button> }</div></td></tr>
          }</tbody></table></div>
          <div class="space-y-3 p-4 md:hidden">@for (item of items(); track item.id) { <article class="rounded-xl border border-slate-100 p-4"><div class="flex items-center gap-3">@if (item.imageMediaId) { <img [src]="api.imageUrl(item.imageMediaId)" [alt]="item.name" class="size-11 rounded-lg object-cover"> } @else { <div class="size-11 rounded-lg bg-slate-100"></div> }<div class="min-w-0 flex-1"><h3 class="font-semibold">{{ item.name }}</h3><p class="mt-1 truncate text-xs text-slate-400" dir="ltr">{{ item.slug }}</p></div><button *appHasPermission="'categories.manage'" type="button" (click)="toggleActive(item)" [disabled]="busyId() !== null" [class]="item.isActive ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'" class="rounded-full px-2 py-1 text-[11px] font-semibold disabled:opacity-50">{{ item.isActive ? 'فعال' : 'غیرفعال' }}</button></div><p class="mt-3 text-xs text-slate-500">{{ item.childCount }} زیرمجموعه · {{ item.directProductCount }} محصول مستقیم</p><div class="mt-3 flex gap-2 border-t border-slate-100 pt-3"><button *appHasPermission="'categories.manage'" type="button" (click)="edit(item)" [disabled]="busyId() !== null" class="rounded-lg border border-slate-200 px-3 py-2 text-xs disabled:opacity-40">ویرایش</button><button *appHasPermission="'categories.manage'" type="button" (click)="delete(item)" [disabled]="busyId() !== null" class="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 disabled:opacity-40">{{ deletingId() === item.id ? 'تأیید حذف؟' : 'حذف' }}</button>@if (deletingId() === item.id) { <button type="button" (click)="deletingId.set(null)" class="text-xs text-slate-500">لغو</button> }</div></article> }</div>
          <div class="flex items-center justify-between border-t border-slate-100 px-5 py-4"><span class="text-xs text-slate-500">صفحه {{ page().toLocaleString('fa-IR') }} از {{ pages().toLocaleString('fa-IR') }}</span><div class="flex gap-2"><button type="button" (click)="changePage(page()-1)" [disabled]="page() <= 1" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">قبلی</button><button type="button" (click)="changePage(page()+1)" [disabled]="page() >= pages()" class="rounded-lg border border-slate-200 px-4 py-2 text-xs disabled:opacity-40">بعدی</button></div></div>
        } @else { <div class="px-5 py-16 text-center"><h3 class="font-bold text-slate-900">دسته‌بندی‌ای پیدا نشد</h3><p class="mt-2 text-sm text-slate-500">عبارت جست‌وجو را تغییر دهید یا دسته‌بندی جدیدی بسازید.</p></div> }
      </section>
      <p class="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">پیش از حذف دسته‌بندی، مطمئن شوید زیرمجموعه یا محصولی به آن وابسته نیست.</p>
    </section>
  `,
})
export class CategoriesPage {
  protected readonly api = inject(CatalogApiService);
  protected readonly items = signal<CategoryListItem[]>([]);
  protected readonly parentOptions = signal<ParentOption[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly showForm = signal(false);
  protected readonly editing = signal<CategoryDetails | null>(null);
  protected readonly imageId = signal<string | null>(null);
  protected readonly busyId = signal<number | null>(null);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly success = signal('');
  protected readonly page = signal(1);
  protected readonly pages = signal(1);
  protected readonly totalCount = signal(0);
  protected query = '';
  private appliedQuery = '';
  protected name = '';
  protected slug = '';
  protected description = '';
  protected imageAlt = '';
  protected parentId: number | null = null;
  protected isActive = false;

  constructor() { this.load(); this.loadTree(); }

  protected load(): void {
    this.loading.set(true);
    this.api.getCategories(this.page(), 20, this.appliedQuery).subscribe({
      next: (result: PagedCategories) => { this.items.set(result.items); this.pages.set(Math.max(result.totalPages, 1)); this.totalCount.set(result.totalCount); this.loading.set(false); },
      error: (error: unknown) => { this.loading.set(false); this.error.set(this.errorText(error, 'دریافت دسته‌بندی‌ها انجام نشد.')); },
    });
  }

  private loadTree(excludeIds: number[] = []): void {
    this.api.getCategoryTree().subscribe({
      next: (tree) => { const options: ParentOption[] = []; this.flattenTree(tree, 0, options, excludeIds); this.parentOptions.set(options); },
      error: (error: unknown) => this.error.set(this.errorText(error, 'دریافت ساختار دسته‌بندی‌ها انجام نشد.')),
    });
  }

  private flattenTree(nodes: CategoryTreeItem[], depth: number, output: ParentOption[], excluded: number[]): void {
    for (const node of nodes) {
      if (excluded.includes(node.id)) continue;
      output.push({ id: node.id, label: `${'— '.repeat(depth)}${node.name}` });
      this.flattenTree(node.children ?? [], depth + 1, output, excluded);
    }
  }

  private collectDescendants(nodeId: number, nodes: CategoryTreeItem[], result: number[]): void {
    for (const node of nodes) {
      if (node.id === nodeId) { this.collectIds(node, result); return; }
      this.collectDescendants(nodeId, node.children ?? [], result);
    }
  }

  private collectIds(node: CategoryTreeItem, result: number[]): void {
    result.push(node.id);
    for (const child of node.children ?? []) this.collectIds(child, result);
  }

  protected search(): void { this.appliedQuery = this.query.trim(); this.page.set(1); this.load(); }
  protected changePage(value: number): void { if (value < 1 || value > this.pages()) return; this.page.set(value); this.load(); }

  protected edit(item: CategoryListItem): void {
    this.busyId.set(item.id); this.error.set('');
    this.api.getCategory(item.id).subscribe({
      next: (detail) => {
        this.busyId.set(null); this.editing.set(detail); this.name=detail.name; this.slug=detail.slug; this.description=detail.description ?? ''; this.imageId.set(detail.imageMediaId); this.imageAlt=detail.imageAlt ?? ''; this.parentId=detail.parentCategoryId; this.isActive=detail.isActive; this.showForm.set(true);
        this.api.getCategoryTree().subscribe({ next: (tree) => { const excluded: number[]=[]; this.collectDescendants(detail.id, tree, excluded); const options: ParentOption[]=[]; this.flattenTree(tree,0,options,excluded); this.parentOptions.set(options); }, error: (error: unknown) => this.error.set(this.errorText(error,'دریافت ساختار دسته‌بندی‌ها انجام نشد.')) });
      },
      error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'دریافت اطلاعات دسته‌بندی انجام نشد.')); },
    });
  }

  protected save(): void {
    if(this.saving()) return;
    const cleanName=this.name.trim();
    if (!cleanName) return;
    this.saving.set(true); this.error.set(''); this.success.set('');
    const current=this.editing();
    if (!current) {
      const request: CreateCategoryRequest={ name:cleanName, slug:this.slug.trim() || null, description:this.description.trim() || null, imageMediaId:this.imageId(), imageAlt:this.imageAlt.trim() || null, parentCategoryId:this.parentId, isActive:this.isActive };
      this.api.createCategory(request).subscribe({ next:(created)=>{ this.saving.set(false); this.cancelForm(); this.success.set(`دسته‌بندی «${created.name}» ایجاد شد.`); this.page.set(1); this.load(); this.loadTree(); }, error:(error:unknown)=>{ this.saving.set(false); this.error.set(this.errorText(error,'ایجاد دسته‌بندی انجام نشد.')); } });
    } else {
      this.api.editCategory(current.id,{ name:cleanName, slug:this.slug.trim(), description:this.description.trim(), imageMediaId:this.imageId(), imageAlt:this.imageAlt.trim(), removeImage:!!current.imageMediaId && !this.imageId(), parentCategoryId:this.parentId ?? undefined, removeParent:this.parentId === null, isActive:this.isActive, rowVersion:current.rowVersion }).subscribe({
        next:(updated)=>{ this.saving.set(false); this.cancelForm(); this.success.set(`دسته‌بندی «${updated.name}» ذخیره شد.`); this.load(); this.loadTree(); },
        error:(error:unknown)=>{ this.saving.set(false); this.error.set(this.errorText(error,'ویرایش دسته‌بندی انجام نشد.')); },
      });
    }
  }

  protected setImageSelection(ids: string[]): void { this.imageId.set(ids[0] ?? null); }

  protected toggleActive(item: CategoryListItem): void {
    if (this.busyId() !== null) return;
    this.busyId.set(item.id);
    this.api.getCategory(item.id).subscribe({
      next: (detail) => this.api.editCategory(item.id, { isActive: !detail.isActive, rowVersion: detail.rowVersion }).subscribe({
        next: () => { this.busyId.set(null); this.load(); this.loadTree(); },
        error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'تغییر وضعیت دسته‌بندی انجام نشد.')); },
      }),
      error: (error: unknown) => { this.busyId.set(null); this.error.set(this.errorText(error, 'دریافت اطلاعات دسته‌بندی انجام نشد.')); },
    });
  }

  protected delete(item: CategoryListItem): void {
    if(this.busyId()!==null) return;
    if(this.deletingId()!==item.id){this.deletingId.set(item.id);return;}
    this.busyId.set(item.id);this.error.set('');this.success.set('');
    this.api.deleteCategory(item.id).subscribe({
      next:()=>{this.busyId.set(null);this.deletingId.set(null);this.success.set(`دسته‌بندی «${item.name}» حذف شد.`);if(this.items().length===1&&this.page()>1)this.page.update(v=>v-1);this.load();this.loadTree();},
      error:(error:unknown)=>{this.busyId.set(null);this.deletingId.set(null);this.error.set(this.errorText(error,'حذف دسته‌بندی انجام نشد؛ احتمالاً زیرمجموعه یا محصول وابسته دارد.'));},
    });
  }

  protected cancelForm(): void { this.showForm.set(false);this.editing.set(null);this.name='';this.slug='';this.description='';this.imageId.set(null);this.imageAlt='';this.parentId=null;this.isActive=false;this.loadTree(); }

  private errorText(error: unknown, fallback: string): string {
    if(error instanceof HttpErrorResponse){
      if(error.status===403)return 'شما به این بخش دسترسی ندارید.';
      if(error.status===409)return error.error?.detail ?? 'دسته‌بندی هم‌زمان تغییر کرده است؛ اطلاعات را دوباره دریافت کنید.';
      const message=error.error?.detail ?? error.error?.message ?? error.error?.title;
      if(typeof message==='string')return message;
      if(error.status===0)return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
