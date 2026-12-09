import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MediaCenterComponent } from '../../shared/media-center/media-center.component';
import { MediaApiService } from '../../core/media/media-api.service';
import { forkJoin } from 'rxjs';
import { SiteSettingsApiService } from '../../core/settings/site-settings-api.service';
import { HasPermissionDirective } from '../../core/auth/has-permission.directive';
import {
  SettingItem,
  SiteAppearance,
  ThemeColor,
} from '../../core/settings/site-settings.models';

@Component({
  selector: 'app-settings-page',
  imports: [FormsModule, MediaCenterComponent, HasPermissionDirective],
  styles: [`
    .settings-page { interpolate-size: allow-keywords; }
    .settings-page details::details-content {
      block-size: 0;
      overflow: clip;
      transition: block-size 280ms ease, content-visibility 280ms allow-discrete;
    }
    .settings-page details[open]::details-content { block-size: auto; }
    .settings-page summary { list-style: none; }
    .settings-page summary::-webkit-details-marker { display: none; }
    .settings-page .settings-accordion__indicator::before {
      content: '+';
      display: inline-block;
      min-width: 1rem;
      text-align: center;
      font-size: 1.25rem;
      font-weight: 500;
      line-height: 1;
    }
    .settings-page details[open] > summary .settings-accordion__indicator::before {
      content: '−';
    }
    @media (prefers-reduced-motion: reduce) {
      .settings-page details::details-content { transition: none; }
    }
  `],
  template: `
    <section class="settings-page mx-auto max-w-7xl space-y-6">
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
            <details class="settings-accordion overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold text-slate-900"><span>{{ group.name }}</span><span aria-hidden="true" class="settings-accordion__indicator text-slate-400"></span></summary>
              <div class="divide-y divide-slate-100">
                @for (item of group.items; track item.key) {
                  <article class="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
                    <div class="min-w-0 flex-1">
                      <h3 class="text-sm font-semibold text-slate-800">{{ settingTitle(item) }}</h3>
                      @if (settingDescription(item); as description) {
                        <p class="mt-1 text-xs leading-6 text-slate-500">{{ description }}</p>
                      }
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      @if (item.key === 'blog.autoApproveComments') {
                        <div class="flex items-center gap-1 rounded-xl bg-slate-100 p-1" role="group" aria-label="تأیید خودکار دیدگاه‌ها">
                          <button type="button" (click)="updateSettingDraft(item.key, 1)" [attr.aria-pressed]="(settingDrafts()[item.key] ?? item.value) === 1" [class]="(settingDrafts()[item.key] ?? item.value) === 1 ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:bg-white/70'" class="rounded-lg px-4 py-2 text-sm font-semibold">بله</button>
                          <button type="button" (click)="updateSettingDraft(item.key, 0)" [attr.aria-pressed]="(settingDrafts()[item.key] ?? item.value) === 0" [class]="(settingDrafts()[item.key] ?? item.value) === 0 ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:bg-white/70'" class="rounded-lg px-4 py-2 text-sm font-semibold">خیر</button>
                        </div>
                      } @else {
                        <input type="number" [min]="item.min" [max]="item.max" step="1" [ngModel]="settingDrafts()[item.key] ?? item.value" (ngModelChange)="updateSettingDraft(item.key, $event)" [name]="item.key" class="h-11 w-32 rounded-xl border border-slate-200 px-3 text-center text-sm" dir="ltr" [attr.aria-label]="item.displayName">
                      }
                      <button *appHasPermission="'settings.manage'" type="button" (click)="saveSetting(item)" [disabled]="savingSettingKey() === item.key || (settingDrafts()[item.key] ?? item.value) < item.min || (settingDrafts()[item.key] ?? item.value) > item.max || !Number.isInteger(settingDrafts()[item.key] ?? item.value)" class="h-11 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50">{{ savingSettingKey() === item.key ? 'ذخیره...' : 'ذخیره' }}</button>
                    </div>
                  </article>
                }
              </div>
            </details>
          }
          @if (appearance(); as site) {
            <details class="settings-accordion overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold text-slate-900"><span>اطلاعات هویتی و نماد اعتماد</span><span aria-hidden="true" class="settings-accordion__indicator text-slate-400"></span></summary>
              <div class="settings-accordion__content">
                <div class="p-5 sm:p-7">
              <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div><h2 class="font-bold text-slate-900">نشان اعتماد الکترونیکی (اینماد)</h2><p class="mt-1 text-xs leading-6 text-slate-500">کد نمایش دریافتی از پنل اینماد را بدون تغییر وارد کنید.</p></div>
                  <span [class]="site.enamadEnabled && site.enamad ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'" class="rounded-full px-3 py-1.5 text-xs font-semibold">{{ site.enamadEnabled && site.enamad ? 'فعال' : 'غیرفعال' }}</span>
                </div>
                @if (site.enamad) {
                  <div class="mt-4 flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4">
                    <img [src]="site.enamad.imageUrl" alt="نشان اینماد" class="max-h-20 max-w-28 object-contain">
                    <a [href]="site.enamad.linkUrl" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-indigo-700 underline">مشاهده صفحه اعتبارسنجی اینماد</a>
                  </div>
                }
                <label class="mt-4 block text-xs font-semibold text-slate-600">کد HTML اینماد
                  <textarea [(ngModel)]="enamadCode" name="enamadCode" rows="4"  dir="ltr" class="mt-2 w-full rounded-xl border border-slate-200 p-3 text-left text-xs" placeholder="<a ...><img ...></a>"></textarea>
                </label>
                <label class="mt-4 block text-xs font-semibold text-slate-600">کد تأیید اینماد
                  <input [(ngModel)]="enamadVerificationCode" name="enamadVerificationCode"  inputmode="numeric" dir="ltr" class="mt-2 h-11 w-full rounded-xl border border-slate-200 px-3 text-left text-sm" placeholder="فقط عدد">
                </label>
                <div class="mt-4 flex flex-wrap gap-5">
                  <label class="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" [(ngModel)]="enamadEnabled" name="enamadEnabled" class="size-4 accent-indigo-600"> نمایش اینماد در سایت</label>
                  <button *appHasPermission="'settings.manage'" type="button" (click)="removeEnamadNow()" [disabled]="savingAppearance() || !site.enamad" class="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-40">حذف اینماد</button>
                </div>
              </section>
                  <div class="mt-6 flex justify-end">
                    <button *appHasPermission="'settings.manage'" type="button" (click)="saveAppearance()" [disabled]="savingAppearance()" class="h-11 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{{ savingAppearance() ? 'در حال ذخیره...' : 'ذخیره اطلاعات اینماد' }}</button>
                  </div>
                </div>
              </div>
            </details>
          }
          <p class="rounded-xl bg-slate-50 p-4 text-xs leading-6 text-slate-500">هر تنظیم جداگانه ذخیره می‌شود.</p>
        </div>
      } @else {
        @if (appearance(); as site) {
          <div class="space-y-6">
            <details open class="settings-accordion overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold text-slate-900"><span>هویت بصری</span><span aria-hidden="true" class="settings-accordion__indicator text-slate-400"></span></summary>
              <div class="settings-accordion__content"><div class="space-y-5 p-5 sm:p-7">
            <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
              <div>
                <h2 class="font-bold text-slate-900">لوگو و فاوآیکون</h2>
                <p class="mt-1 text-xs leading-6 text-slate-500">برای بهترین نمایش، فاوآیکون مربعی و حداقل ۱۹۲ در ۱۹۲ پیکسل باشد.</p>
              </div>
              <div class="mt-5 grid gap-6 lg:grid-cols-2">
                <div class="rounded-xl border border-slate-100 p-4">
                  <h3 class="text-sm font-semibold text-slate-800">لوگوی سایت</h3>
                  <app-media-center class="mt-3 block" label="لوگوی سایت" [selectedIds]="logoMediaId() ? [logoMediaId()!] : []" (selectedIdsChange)="setLogoSelection($event)" />
                  <label class="mt-4 block text-xs font-semibold text-slate-600">متن جایگزین تصویر (Alt)
                    <input type="text"  [(ngModel)]="logoAlt" name="logoAlt" class="mt-2 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm">
                  </label>
                  <button *appHasPermission="'settings.manage'" type="button" (click)="removeLogoNow()" [disabled]="savingAppearance() || !site.logoMediaId" class="mt-3 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-40">حذف لوگوی فعلی</button>
                </div>
                <div class="rounded-xl border border-slate-100 p-4">
                  <h3 class="text-sm font-semibold text-slate-800">فاوآیکون</h3>
                  <app-media-center class="mt-3 block" label="فاوآیکون سایت" [selectedIds]="faviconMediaId() ? [faviconMediaId()!] : []" (selectedIdsChange)="setFaviconSelection($event)" />
                  <button *appHasPermission="'settings.manage'" type="button" (click)="removeFaviconNow()" [disabled]="savingAppearance() || !site.faviconMediaId" class="mt-3 rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 disabled:opacity-40">حذف فاوآیکون فعلی</button>
                </div>
              </div>
            </section>


              </div></div>
            </details>

            <details open class="settings-accordion overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 font-bold text-slate-900"><span>پالت‌های رنگی سایت</span><span aria-hidden="true" class="settings-accordion__indicator text-slate-400"></span></summary>
              <div class="settings-accordion__content"><section class="p-5 sm:p-7">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div><h2 class="font-bold text-slate-900">پالت رنگ سایت</h2><p class="mt-1 text-xs leading-6 text-slate-500">کد رنگ را با فرمت HEX وارد کنید؛ مانند #3366FF.</p></div>
                <div class="flex gap-2">
                  <button type="button" (click)="paletteMode.set('light')" [class]="paletteMode() === 'light' ? 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white' : 'rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold'">روشن</button>
                  <button type="button" (click)="paletteMode.set('dark')" [class]="paletteMode() === 'dark' ? 'rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white' : 'rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold'">تاریک</button>
                </div>
              </div>
              @for (group of colorGroups(); track group.name) {
                <details class="settings-accordion settings-accordion--nested mt-4 rounded-xl border border-slate-100 bg-slate-50">
                  <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-bold text-slate-700"><span>{{ group.name }}</span><span aria-hidden="true" class="settings-accordion__indicator text-slate-400"></span></summary>
                  <div class="p-4 pt-1">
                  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    @for (color of group.colors; track color.key) {
                      <label class="flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 p-3">
                        <span class="size-9 shrink-0 rounded-lg border border-black/10" [style.background]="paletteDraft()[paletteMode()][color.key]"></span>
                        <span class="min-w-0 flex-1"><span class="block truncate text-xs font-semibold text-slate-700">{{ color.displayName }}</span><span class="mt-1 block truncate text-[10px] text-slate-400" dir="ltr">{{ color.key }}</span></span>
                        <input type="text"  spellcheck="false" [ngModel]="paletteDraft()[paletteMode()][color.key]" (ngModelChange)="updateColor(paletteMode(), color.key, $event)" [name]="paletteMode() + '-' + color.key" class="h-9 w-28 rounded-lg border border-slate-200 px-2 text-center text-xs uppercase" dir="ltr">
                      </label>
                    }
                  </div>
                  </div>
                </details>
              }
              <div class="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button *appHasPermission="'settings.manage'" type="button" (click)="resetPalette()" class="text-xs font-semibold text-slate-500 underline">بازگردانی رنگ‌های پیش‌فرض</button>
                <button *appHasPermission="'settings.manage'" type="button" (click)="savePalette()" [disabled]="savingPalette()" class="h-11 rounded-xl bg-indigo-600 px-6 text-sm font-bold text-white disabled:opacity-50">{{ savingPalette() ? 'در حال ذخیره...' : 'ذخیره پالت ' + (paletteMode() === 'light' ? 'روشن' : 'تاریک') }}</button>
              </div>
              </section></div>
            </details>
            <div class="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
              <button type="button" (click)="reload()" class="h-11 rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-600">بازخوانی اطلاعات</button>
              <button *appHasPermission="'settings.manage'" type="button" (click)="saveAppearance()" [disabled]="savingAppearance()" class="h-11 rounded-xl bg-indigo-600 px-7 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50">{{ savingAppearance() ? 'در حال ذخیره...' : 'ذخیره هویت بصری' }}</button>
            </div>
            <p class="text-xs leading-6 text-slate-400">اطلاعات آخرین ویرایش: {{ site.updatedAt ? formatJalaliDate(site.updatedAt) : 'هنوز ویرایش نشده' }}</p>
          </div>
        }
      }
    </section>
  `,
})
export class SettingsPage {
  protected formatJalaliDate(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'medium' }).format(date);
  }

  private readonly api = inject(SiteSettingsApiService);
  private readonly mediaApi = inject(MediaApiService);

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
  protected readonly logoMediaId = signal<string | null>(null);
  protected readonly faviconMediaId = signal<string | null>(null);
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

  protected settingTitle(item: SettingItem): string {
    const titles: Record<string, string> = {
      'orders.returnWindowDays': 'مهلت درخواست مرجوعی',
      'orders.paymentWindowMinutes': 'مهلت پرداخت سفارش',
      'orders.maxPendingOrdersPerUser': 'حداکثر سفارش‌های پرداخت‌نشده برای هر مشتری',
      'media.unusedRetentionHours': 'مدت نگهداری رسانه‌های استفاده‌نشده',
      'files.unusedRetentionHours': 'مدت نگهداری فایل‌های استفاده‌نشده',
      'blog.autoApproveComments': 'تأیید خودکار دیدگاه‌های بلاگ',
    };
    return titles[item.key] ?? item.displayName;
  }

  protected settingDescription(item: SettingItem): string {
    const descriptions: Record<string, string> = {
      'orders.returnWindowDays': 'مشتری تا چند روز پس از ثبت سفارش فرصت دارد درخواست مرجوعی ثبت کند.',
      'orders.paymentWindowMinutes': 'اگر پرداخت تا این زمان انجام نشود، سفارش در مسیر انقضا و لغو قرار می‌گیرد.',
      'orders.maxPendingOrdersPerUser': 'تعداد سفارش‌های پرداخت‌نشده‌ای که هر مشتری می‌تواند هم‌زمان داشته باشد.',
      'media.unusedRetentionHours': 'رسانه‌هایی که به هیچ بخشی از فروشگاه متصل نیستند، پس از این مدت پاک می‌شوند. صفر یعنی پاک‌سازی خودکار غیرفعال است.',
      'files.unusedRetentionHours': 'فایل‌هایی که به هیچ محصولی متصل نیستند، پس از این مدت پاک می‌شوند. صفر یعنی پاک‌سازی خودکار غیرفعال است.',
      'blog.autoApproveComments': 'با فعال‌کردن این گزینه، دیدگاه‌های جدید بلافاصله منتشر می‌شوند. با غیرفعال‌بودن آن، دیدگاه‌ها تا تأیید مدیر منتشر نخواهند شد.',
    };
    return descriptions[item.key] ?? '';
  }

  protected updateSettingDraft(key: string, value: number): void {
    this.settingDrafts.update((drafts) => ({ ...drafts, [key]: value }));
  }

  protected saveSetting(item: SettingItem): void {
    const value = this.settingDrafts()[item.key] ?? item.value;
    if (!Number.isInteger(value) || value < item.min || value > item.max) {
      this.errorMessage.set(`مقدار «${this.settingTitle(item)}» خارج از محدوده مجاز است.`);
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
        this.successMessage.set(`تنظیم «${this.settingTitle(updated)}» ذخیره شد.`);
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
    this.logoMediaId.set(site.logoMediaId);
    this.faviconMediaId.set(site.faviconMediaId);
    this.paletteDraft.set({
      light: Object.fromEntries(site.colors.map((color) => [color.key, color.light])),
      dark: Object.fromEntries(site.colors.map((color) => [color.key, color.dark])),
    });
  }

  protected setLogoSelection(ids: string[]): void {
    this.logoMediaId.set(ids[0] ?? null);
    this.removeLogo = ids.length ? false : !!this.appearance()?.logoMediaId;
  }

  protected setFaviconSelection(ids: string[]): void {
    const id = ids[0];
    if (!id) {
      this.faviconMediaId.set(null);
      this.removeFavicon = !!this.appearance()?.faviconMediaId;
      return;
    }
    this.removeFavicon = false;
    this.errorMessage.set('');
    this.mediaApi.getById(id).subscribe({
      next: (media) => {
        if (media.width !== media.height || media.width < 192) {
          this.errorMessage.set('فاوآیکون باید تصویر مربع و حداقل ۱۹۲×۱۹۲ پیکسل باشد. تصویر دیگری انتخاب کنید.');
          return;
        }
        this.faviconMediaId.set(id);
        this.removeFavicon = false;
      },
      error: (error: unknown) => this.errorMessage.set(this.readError(error, 'بررسی ابعاد فاوآیکون انجام نشد.')),
    });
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

  protected resetPalette(): void {
    const site = this.appearance();
    if (!site) return;
    const mode = this.paletteMode();
    const defaults = Object.fromEntries(site.colors.map((color) => [color.key, mode === 'light' ? color.defaultLight : color.defaultDark]));
    this.paletteDraft.update((draft) => ({ ...draft, [mode]: defaults }));
  }

  protected savePalette(): void {
    const site = this.appearance();
    if (!site) return;
    const mode = this.paletteMode();
    this.savingPalette.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.editPalette(mode, { colors: this.paletteDraft()[mode], rowVersion: site.rowVersion }).subscribe({
      next: (updated) => {
        this.setAppearance(updated);
        const themeLink = document.querySelector<HTMLLinkElement>('link[href^="/api/site/theme.css"]');
        if (themeLink) themeLink.href = `/api/site/theme.css?v=${Date.now()}`;
        this.savingPalette.set(false);
        this.successMessage.set(`پالت رنگ ${mode === 'light' ? 'روشن' : 'تاریک'} ذخیره شد.`);
      },
      error: (error: unknown) => {
        this.savingPalette.set(false);
        this.errorMessage.set(this.readError(error, 'ذخیره پالت رنگ انجام نشد.'));
      },
    });
  }

  protected removeLogoNow(): void {
    const site = this.appearance();
    if (!site?.logoMediaId || this.savingAppearance()) return;
    this.savingAppearance.set(true);
    this.api.editAppearance({
      logoMediaId: null, logoAlt: null, removeLogo: true,
      faviconMediaId: site.faviconMediaId, removeFavicon: false,
      enamadCode: null, removeEnamad: false, enamadEnabled: site.enamadEnabled,
      enamadVerificationCode: site.enamadVerificationCode ?? '', rowVersion: site.rowVersion,
    }).subscribe({
      next: (updated) => { this.setAppearance(updated); this.api.getPublicSite().subscribe({ error: () => undefined }); this.savingAppearance.set(false); this.successMessage.set('لوگو حذف شد.'); },
      error: (error: unknown) => { this.savingAppearance.set(false); this.errorMessage.set(this.readError(error, 'حذف لوگو انجام نشد.')); },
    });
  }

  protected removeFaviconNow(): void {
    const site = this.appearance();
    if (!site?.faviconMediaId || this.savingAppearance()) return;
    this.savingAppearance.set(true);
    this.api.editAppearance({
      logoMediaId: site.logoMediaId, logoAlt: site.logoAlt, removeLogo: false,
      faviconMediaId: null, removeFavicon: true,
      enamadCode: null, removeEnamad: false, enamadEnabled: site.enamadEnabled,
      enamadVerificationCode: site.enamadVerificationCode ?? '', rowVersion: site.rowVersion,
    }).subscribe({
      next: (updated) => { this.setAppearance(updated); this.api.getPublicSite().subscribe({ error: () => undefined }); this.savingAppearance.set(false); this.successMessage.set('فاوآیکون حذف شد.'); },
      error: (error: unknown) => { this.savingAppearance.set(false); this.errorMessage.set(this.readError(error, 'حذف فاوآیکون انجام نشد.')); },
    });
  }

  protected removeEnamadNow(): void {
    const site = this.appearance();
    if (!site?.enamad || this.savingAppearance()) return;
    this.savingAppearance.set(true);
    this.api.editAppearance({
      logoMediaId: site.logoMediaId, logoAlt: site.logoAlt, removeLogo: false,
      faviconMediaId: site.faviconMediaId, removeFavicon: false,
      enamadCode: null, removeEnamad: true, enamadEnabled: false,
      enamadVerificationCode: site.enamadVerificationCode ?? '', rowVersion: site.rowVersion,
    }).subscribe({
      next: (updated) => { this.setAppearance(updated); this.api.getPublicSite().subscribe({ error: () => undefined }); this.savingAppearance.set(false); this.successMessage.set('اینماد حذف شد.'); },
      error: (error: unknown) => { this.savingAppearance.set(false); this.errorMessage.set(this.readError(error, 'حذف اینماد انجام نشد.')); },
    });
  }

  protected saveAppearance(): void {
    const site = this.appearance();
    if (!site) return;

    this.savingAppearance.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.api.editAppearance({
      logoMediaId: this.logoMediaId(),
      logoAlt: this.logoAlt,
      removeLogo: false,
      faviconMediaId: this.faviconMediaId(),
      removeFavicon: false,
      enamadCode: this.enamadCode.trim() || null,
      removeEnamad: false,
      enamadEnabled: this.enamadEnabled,
      enamadVerificationCode: this.enamadVerificationCode,
      rowVersion: site.rowVersion,
    }).subscribe({

      next: (updated) => {
        this.setAppearance(updated);
        this.api.getPublicSite().subscribe({ error: () => undefined });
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
      if (error.status === 403) return 'شما به این بخش دسترسی ندارید.';
      if (error.status === 409) return error.error?.detail ?? 'تنظیمات هم‌زمان توسط کاربر دیگری تغییر کرده است. اطلاعات را بازخوانی و دوباره تلاش کنید.';
      const message = error.error?.detail ?? error.error?.message ?? error.error?.title;
      if (typeof message === 'string') return message;
      if (error.status === 0) return 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    }
    return fallback;
  }
}
