import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { SiteSettingsApiService } from '../../core/settings/site-settings-api.service';
import {
  EditSiteAppearanceRequest,
  SettingItem,
  SiteAppearance,
  ThemeColor,
} from '../../core/settings/site-settings.models';

@Component({
  selector: 'app-settings-page',
  imports: [FormsModule, DatePipe],
  template: `
    <section class="mx-auto max-w-7xl space-y-6">
      <header>
        <p class="text-sm font-semibold text-indigo-600">پیکربندی فروشگاه</p>
        <h1 class="mt-2 text-2xl font-bold text-slate-900">تنظیمات سایت</h1>
        <p class="mt-2 text-sm leading-7 text-slate-500">تنظیمات عمومی فروشگاه و هویت بصری وب‌سایت را مدیریت کنید.</p>
      </header>

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm leading-7 text-rose-700">{{ errorMessage() }}</div>
      }
      @if (successMessage()) {
        <div role="status" class="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-7 text-emerald-700">{{ successMessage() }}</div>
      }

      <nav class="flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="بخش‌های تنظیمات">
        <button type="button" (click)="activeTab.set('general')" [class]="activeTab() === 'general' ? 'rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white' : 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600'">تنظیمات عمومی</button>
        <button type="button" (click)="activeTab.set('appearance')" [class]="activeTab() === 'appearance' ? 'rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white' : 'rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600'">ظاهر سایت</button>
      </nav>

      @if (isLoading()) {
        <div class="rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">در حال دریافت تنظیمات از سرور...</div>
      } @else if (activeTab() === 'general') {
        <div class="space-y-5">
          @for (group of settingGroups(); track group.name) {
            <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div class="border-b border-slate-100 px-5 py-4">
                <h2 class="font-bold text-slate-900">{{ group.name }}</h2>
              </div>
              <div class="divide-y divide-slate-100">
                @for (item of group.items; track item.key) {
                  <article class="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0 flex-1">
                      <h3 class="text-sm font-semibold text-slate-800">{{ item.displayName }}</h3>
                      <p class="mt-1 text-xs text-slate-400" dir="ltr">{{ item.key }}</p>
                      <p class="mt-1 text-xs text-slate-500">مقدار پیش‌فرض: {{ item.defaultValue.toLocaleString('fa-IR') }} · بازه مجاز: {{ item.min.toLocaleString('fa-IR') }} تا {{ item.max.toLocaleString('fa-IR') }}</p>
                    </div>
                    <div class="flex items-center gap-2">
                      <input type="number" [min]="item.min" [max]="item.max" step="1" [ngModel]="settingDrafts()[item.key] ?? item.value" (ngModelChange)="updateSettingDraft(item.key, $event)" [name]="item.key" class="h-11 w-32 rounded-xl border border-slate-200 px-3 text-center text-sm" dir="ltr" [attr.aria-label]="item.displayName">
                      <button type="button" (click)="saveSetting(item)" [disabled]="savingSettingKey() === item.key || (settingDrafts()[item.key] ?? item.value) < item.min || (settingDrafts()[item.key] ?? item.value) > item.max || !Number.isInteger(settingDrafts()[item.key] ?? item.value)" class="h-11 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{{ savingSettingKey() === item.key ? 'ذخیره...' : 'ذخیره' }}</button>
                    </div>
                  </article>
                }
              </div>
            </section>
          }
          <p class="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">هر تنظیم جداگانه ذخیره می‌شود. محدودیت مقدار و معنای هر گزینه مستقیماً از تعریف‌های بک‌اند دریافت شده است.</p>
        </div>
      } @else {
        @if (appearance(); as site) {
          <div class="space-y-6">
            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div>
                <h2 class="font-bold text-slate-900">لوگو و فاوآیکون</h2>
                <p class="mt-1 text-xs leading-6 text-slate-500">تصاویر از مدیاسنتر بک‌اند بارگذاری می‌شوند؛ فاوآیکون باید مربع و حداقل ۱۹۲ در ۱۹۲ پیکسل باشد.</p>
              </div>
              <div class="mt-5 grid gap-6 lg:grid-cols-2">
                <div class="rounded-xl border border-slate-100 p-4">
                  <h3 class="text-sm font-semibold text-slate-800">لوگوی سایت</h3>
                  <div class="mt-3 flex min-h-24 items-center justify-center rounded-xl bg-slate-50 p-4">
                    @if (site.logoMediaId) {
                      <img [src]="mediaFileUrl(site.logoMediaId)" [alt]="site.logoAlt ?? 'لوگوی سایت'" class="max-h-20 max-w-full object-contain">
                    } @else { <span class="text-xs text-slate-400">لوگویی ثبت نشده است</span> }
                  </div>
                  <label class="mt-4 block text-xs font-semibold text-slate-600">انتخاب فایل لوگو
                    <input type="file" accept="image/*" (change)="selectLogo($event)" class="mt-2 block w-full text-xs file:me-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700">
                  </label>
                  @if (logoFile()) { <p class="mt-2 text-xs text-indigo-700">{{ logoFile()?.name }}</p> }
                  <label class="mt-4 block text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)
                    <input type="text" maxlength="200" [(ngModel)]="logoAlt" name="logoAlt" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm">
                  </label>
                  <label class="mt-3 flex items-center gap-2 text-xs text-rose-600"><input type="checkbox" [(ngModel)]="removeLogo" name="removeLogo" class="size-4 accent-rose-600"> حذف لوگوی فعلی</label>
                </div>
                <div class="rounded-xl border border-slate-100 p-4">
                  <h3 class="text-sm font-semibold text-slate-800">فاوآیکون</h3>
                  <div class="mt-3 flex min-h-24 items-center justify-center rounded-xl bg-slate-50 p-4">
                    @if (site.faviconMediaId) {
                      <img [src]="mediaFileUrl(site.faviconMediaId)" alt="فاوآیکون سایت" class="size-16 object-contain">
                    } @else { <span class="text-xs text-slate-400">فاوآیکونی ثبت نشده است</span> }
                  </div>
                  <label class="mt-4 block text-xs font-semibold text-slate-600">انتخاب فایل فاوآیکون
                    <input type="file" accept="image/*" (change)="selectFavicon($event)" class="mt-2 block w-full text-xs file:me-3 file:rounded-lg file:border-0 file:rounded-lg file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700">
                  </label>
                  @if (faviconFile()) { <p class="mt-2 text-xs text-indigo-700">{{ faviconFile()?.name }}</p> }
                  <label class="mt-3 flex items-center gap-2 text-xs text-rose-600"><input type="checkbox" [(ngModel)]="removeFavicon" name="removeFavicon" class="size-4 accent-rose-600"> حذف فاوآیکون فعلی</label>
                </div>
              </div>
            </section>

            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">نشان اعتماد الکترونیکی (اینماد)</h2><p class="mt-1 text-xs leading-6 text-slate-500">کد HTML دریافتی از پنل اینماد را بدون تغییر وارد کنید؛ بک‌اند کد را اعتبارسنجی و لینک و تصویر را استخراج می‌کند.</p></div>
                <span [class]="site.enamadEnabled && site.enamad ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ site.enamadEnabled && site.enamad ? 'فعال' : 'غیرفعال' }}</span>
              </div>
              @if (site.enamad) {
                <div class="mt-4 flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4">
                  <img [src]="site.enamad.imageUrl" alt="نشان اینماد" class="max-h-20 max-w-28 object-contain">
                  <a [href]="site.enamad.linkUrl" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-indigo-700 underline">مشاهده صفحه اعتبارسنجی اینماد</a>
                </div>
              }
              <label class="mt-4 block text-xs font-semibold text-slate-600">کد HTML اینماد
                <textarea [(ngModel)]="enamadCode" name="enamadCode" rows="4" maxlength="2000" dir="ltr" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left text-xs" placeholder="<a ...><img ...></a>"></textarea>
              </label>
              <label class="mt-4 block text-xs font-semibold text-slate-600">کد تأیید اینماد
                <input [(ngModel)]="enamadVerificationCode" name="enamadVerificationCode" maxlength="50" inputmode="numeric" dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm" placeholder="فقط عدد">
              </label>
              <div class="mt-4 flex flex-wrap gap-5">
                <label class="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" [(ngModel)]="enamadEnabled" name="enamadEnabled" class="size-4 accent-indigo-600"> نمایش اینماد در سایت</label>
                <label class="flex items-center gap-2 text-sm text-rose-600"><input type="checkbox" [(ngModel)]="removeEnamad" name="removeEnamad" class="size-4 accent-rose-600"> حذف کد اینماد</label>
              </div>
            </section>

            <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" (click)="reload()" class="h-12 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-600">بازخوانی اطلاعات</button>
              <button type="button" (click)="saveAppearance()" [disabled]="savingAppearance()" class="h-12 rounded-xl bg-indigo-600 px-7 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{{ savingAppearance() ? 'در حال ذخیره...' : 'ذخیره تنظیمات ظاهر' }}</button>
            </div>

            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">پالت رنگ سایت</h2><p class="mt-1 text-xs leading-6 text-slate-500">هر رنگ با کلید تعریف‌شده در بک‌اند ذخیره می‌شود. فرمت مجاز #RRGGBB یا #RRGGBBAA است.</p></div>
                <div class="flex gap-2">
                  <button type="button" (click)="paletteMode.set('light')" [class]="paletteMode() === 'light' ? 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white' : 'rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold'">روشن</button>
                  <button type="button" (click)="paletteMode.set('dark')" [class]="paletteMode() === 'dark' ? 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white' : 'rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold'">تاریک</button>
                </div>
              </div>
              @for (group of colorGroups(); track group.name) {
                <div class="mt-6">
                  <h3 class="mb-3 text-sm font-bold text-slate-700">{{ group.name }}</h3>
                  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    @for (color of group.colors; track color.key) {
                      <label class="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3">
                        <span class="size-9 shrink-0 rounded-lg border border-black/10" [style.background]="paletteDraft()[paletteMode()][color.key]"></span>
                        <span class="min-w-0 flex-1"><span class="block truncate text-xs font-semibold text-slate-700">{{ color.displayName }}</span><span class="mt-1 block truncate text-[10px] text-slate-400" dir="ltr">{{ color.key }}</span></span>
                        <input type="text" maxlength="9" spellcheck="false" [ngModel]="paletteDraft()[paletteMode()][color.key]" (ngModelChange)="updateColor(paletteMode(), color.key, $event)" [name]="paletteMode() + '-' + color.key" class="h-9 w-28 rounded-lg border border-slate-200 px-2 text-center text-xs uppercase" dir="ltr">
                      </label>
                    }
                  </div>
                </div>
              }
              <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" (click)="resetPalette()" class="text-xs font-semibold text-slate-500 underline">بازگردانی رنگ‌های پیش‌فرض</button>
                <button type="button" (click)="savePalette()" [disabled]="savingPalette() || !isPaletteValid()" class="h-11 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ savingPalette() ? 'در حال ذخیره...' : 'ذخیره پالت ' + (paletteMode() === 'light' ? 'روشن' : 'تاریک') }}</button>
              </div>
              @if (!isPaletteValid()) { <p class="mt-3 text-xs text-rose-600">یکی از کدهای رنگ نامعتبر است. فقط #RRGGBB یا #RRGGBBAA وارد کنید.</p> }
            </section>
            <p class="text-xs leading-6 text-slate-400">اطلاعات آخرین ویرایش: {{ site.updatedAt ? (site.updatedAt | date) : 'هنوز ویرایش نشده' }}</p>
          </div>
        }
      }
    </section>
  `,
})
export class SettingsPage {
  private readonly api = inject(SiteSettingsApiService);

  protected readonly Number = Number;
  protected readonly activeTab = signal<'general' | 'appearance'>('general');
  protected readonly paletteMode = signal<'light' | 'dark'>('light');
  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly settings = signal<SettingItem[]>([]);
  protected readonly settingDrafts = signal<Record<string, number>>({});
  protected readonly savingSettingKey = signal<string | null>(null);
  protected readonly appearance = signal<SiteAppearance | null>(null);
  protected readonly paletteDraft = signal<{ light: Record<string, string>; dark: Record<string, string> }>({ light: {}, dark: {} });
  protected readonly savingPalette = signal(false);
  protected readonly savingAppearance = signal(false);
  protected readonly logoFile = signal<File | null>(null);
  protected readonly faviconFile = signal<File | null>(null);
  protected logoAlt = '';
  protected removeLogo = false;
  protected removeFavicon = false;
  protected enamadCode = '';
  protected enamadEnabled = false;
  protected enamadVerificationCode = '';
  protected removeEnamad = false;

  constructor() {
    this.reload();
  }

  protected reload(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({ settings: this.api.getSettings(), appearance: this.api.getAppearance() }).subscribe({
      next: ({ settings, appearance }) => {
        this.settings.set(settings);
        this.settingDrafts.set(Object.fromEntries(settings.map((item) => [item.key, item.value])));
        this.setAppearance(appearance);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.errorMessage.set(this.readError(error, 'دریافت تنظیمات سایت انجام نشد.'));
      },
    });
  }

  protected settingGroups(): { name: string; items: SettingItem[] }[] {
    const groups = new Map<string, SettingItem[]>();
    for (const item of this.settings()) {
      const current = groups.get(item.group) ?? [];
      current.push(item);
      groups.set(item.group, current);
    }
    return Array.from(groups, ([name, items]) => ({ name, items }));
  }

  protected updateSettingDraft(key: string, value: number): void {
    this.settingDrafts.update((drafts) => ({ ...drafts, [key]: value }));
  }

  protected saveSetting(item: SettingItem): void {
    const value = this.settingDrafts()[item.key] ?? item.value;
    if (!Number.isInteger(value) || value < item.min || value > item.max) {
      this.errorMessage.set(`مقدار «${item.displayName}» باید بین ${item.min} و ${item.max} باشد.`);
      return;
    }
    this.savingSettingKey.set(item.key);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.editSetting(item.key, { value }).subscribe({
      next: (updated) => {
        this.settings.update((items) => items.map((current) => current.key === updated.key ? updated : current));
        this.settingDrafts.update((drafts) => ({ ...drafts, [updated.key]: updated.value }));
        this.savingSettingKey.set(null);
        this.successMessage.set(`تنظیم «${updated.displayName}» ذخیره شد.`);
      },
      error: (error: unknown) => {
        this.savingSettingKey.set(null);
        this.errorMessage.set(this.readError(error, 'ذخیره تنظیم انجام نشد.'));
      },
    });
  }

  protected setAppearance(site: SiteAppearance): void {
    this.appearance.set(site);
    this.logoAlt = site.logoAlt ?? '';
    this.removeLogo = false;
    this.removeFavicon = false;
    this.enamadCode = '';
    this.enamadEnabled = site.enamadEnabled;
    this.enamadVerificationCode = site.enamadVerificationCode ?? '';
    this.removeEnamad = false;
    this.logoFile.set(null);
    this.faviconFile.set(null);
    this.paletteDraft.set({
      light: Object.fromEntries(site.colors.map((color) => [color.key, color.light])),
      dark: Object.fromEntries(site.colors.map((color) => [color.key, color.dark])),
    });
  }

  protected selectLogo(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024)) {
      this.errorMessage.set('فایل لوگو باید تصویر و حداکثر ۱۰ مگابایت باشد.');
      input.value = '';
      return;
    }
    this.errorMessage.set('');
    this.logoFile.set(file);
    if (file) this.removeLogo = false;
  }

  protected selectFavicon(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    if (file && (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024)) {
      this.errorMessage.set('فایل فاوآیکون باید تصویر و حداکثر ۱۰ مگابایت باشد.');
      input.value = '';
      return;
    }
    this.errorMessage.set('');
    this.faviconFile.set(file);
    if (file) this.removeFavicon = false;
  }

  protected mediaFileUrl(mediaId: string): string {
    return this.api.mediaFileUrl(mediaId);
  }

  protected colorGroups(): { name: string; colors: ThemeColor[] }[] {
    const groups = new Map<string, ThemeColor[]>();
    for (const color of this.appearance()?.colors ?? []) {
      const current = groups.get(color.group) ?? [];
      current.push(color);
      groups.set(color.group, current);
    }
    return Array.from(groups, ([name, colors]) => ({ name, colors }));
  }

  protected updateColor(mode: 'light' | 'dark', key: string, value: string): void {
    this.paletteDraft.update((draft) => ({ ...draft, [mode]: { ...draft[mode], [key]: value.trim() } }));
  }

  protected isPaletteValid(): boolean {
    const colors = this.paletteDraft()[this.paletteMode()];
    return Object.values(colors).every((value) => /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(value));
  }

  protected resetPalette(): void {
    const site = this.appearance();
    if (!site) return;
    const mode = this.paletteMode();
    const defaults = Object.fromEntries(site.colors.map((color) => [color.key, mode === 'light' ? color.defaultLight : color.defaultDark]));
    this.paletteDraft.update((draft) => ({ ...draft, [mode]: defaults }));
  }

  protected savePalette(): void {
    const site = this.appearance();
    if (!site || !this.isPaletteValid()) return;
    const mode = this.paletteMode();
    this.savingPalette.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.editPalette(mode, { colors: this.paletteDraft()[mode], rowVersion: site.rowVersion }).subscribe({
      next: (updated) => {
        this.setAppearance(updated);
        this.savingPalette.set(false);
        this.successMessage.set(`پالت رنگ ${mode === 'light' ? 'روشن' : 'تاریک'} ذخیره شد.`);
      },
      error: (error: unknown) => {
        this.savingPalette.set(false);
        this.errorMessage.set(this.readError(error, 'ذخیره پالت رنگ انجام نشد.'));
      },
    });
  }

  protected saveAppearance(): void {
    const site = this.appearance();
    if (!site) return;
    if (this.enamadVerificationCode && !/^[0-9]{1,50}$/.test(this.enamadVerificationCode)) {
      this.errorMessage.set('کد تأیید اینماد باید فقط شامل عدد و حداکثر ۵۰ رقم باشد.');
      return;
    }
    if (this.logoAlt.length > 200 || this.enamadCode.length > 2000) {
      this.errorMessage.set('طول یکی از فیلدها بیشتر از محدودیت تعیین‌شده در بک‌اند است.');
      return;
    }
    if (this.logoFile() && this.removeLogo || this.faviconFile() && this.removeFavicon || this.enamadCode.trim() && this.removeEnamad) {
      this.errorMessage.set('برای هر مورد، یا فایل/کد جدید انتخاب کنید یا گزینه حذف را فعال کنید؛ هر دو هم‌زمان مجاز نیستند.');
      return;
    }

    this.savingAppearance.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    const logoUpload$ = this.logoFile() ? this.api.uploadMedia(this.logoFile()!) : of(null);
    const faviconUpload$ = this.faviconFile() ? this.api.uploadMedia(this.faviconFile()!) : of(null);

    forkJoin({ logo: logoUpload$, favicon: faviconUpload$ }).pipe(
      switchMap(({ logo, favicon }) => {
        const request: EditSiteAppearanceRequest = {
          logoMediaId: logo?.id ?? null,
          logoAlt: this.logoAlt,
          removeLogo: this.removeLogo,
          faviconMediaId: favicon?.id ?? null,
          removeFavicon: this.removeFavicon,
          enamadCode: this.enamadCode.trim() || null,
          removeEnamad: this.removeEnamad,
          enamadEnabled: this.removeEnamad ? false : this.enamadEnabled,
          enamadVerificationCode: this.enamadVerificationCode,
          rowVersion: site.rowVersion,
        };
        return this.api.editAppearance(request);
      }),
    ).subscribe({
      next: (updated) => {
        this.setAppearance(updated);
        this.savingAppearance.set(false);
        this.successMessage.set('تنظیمات ظاهر سایت ذخیره شد.');
      },
      error: (error: unknown) => {
        this.savingAppearance.set(false);
        this.errorMessage.set(this.readError(error, 'ذخیره تنظیمات ظاهر سایت انجام نشد.'));
      },
    });
  }

  private readError(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 403) return 'حساب کاربری شما مجوز مدیریت تنظیمات سایت را ندارد (settings.manage).';
      if (error.status === 409) return error.error?.detail ?? 'تنظیمات هم‌زمان توسط کاربر دیگری تغییر کرده است. اطلاعات را بازخوانی و دوباره تلاش کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با API برقرار نشد. اجرای بک‌اند و پراکسی فرانت‌اند را بررسی کنید.';
    }
    return fallback;
  }
}
