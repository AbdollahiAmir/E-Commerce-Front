import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';

interface CalendarDay { key: string; iso: string; day: string; inMonth: boolean; selected: boolean; }

import { IconComponent } from '../ui/icon.component';

@Component({
  selector: 'app-jalali-date-picker',
  standalone: true,
  imports: [IconComponent],
  template: `
    <div class="jalali-date-picker relative" (keydown.escape)="open.set(false)">
      <div class="flex items-center gap-2">
        <input [value]="displayValue()" readonly (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-haspopup="dialog"
          [placeholder]="showTime ? 'انتخاب تاریخ و ساعت' : 'انتخاب تاریخ'"
          class="jalali-date-picker__field h-11 min-w-0 flex-1 cursor-pointer rounded-xl border border-slate-200 px-3 text-sm outline-none transition">
        @if (showTime) {
          <input type="time" [value]="timeValue()" (change)="changeTime($any($event.target).value)"
            aria-label="ساعت" class="jalali-date-picker__time h-11 w-28 rounded-xl border px-2 text-sm" dir="ltr">
        }
        <button type="button" (click)="open.set(!open())" class="jalali-date-picker__trigger flex size-11 shrink-0 items-center justify-center rounded-lg border text-sm transition" aria-label="باز کردن تقویم"><app-icon name="calendar" size="18" /></button>
      </div>
      @if (open()) {
        <div class="jalali-date-picker__popover absolute right-0 z-[120] mt-2 w-[min(19rem,calc(100vw-2rem))] rounded-lg border p-3 shadow-xl" role="dialog" aria-label="تقویم جلالی">
          <div class="mb-3 flex items-center justify-between">
            <button type="button" (click)="moveMonth(-1)" class="jalali-date-picker__nav flex size-8 items-center justify-center rounded border text-sm transition" aria-label="ماه قبل">›</button>
            <div class="text-sm font-bold text-slate-800">{{ monthTitle() }}</div>
            <button type="button" (click)="moveMonth(1)" class="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="ماه بعد">‹</button>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            @for (day of weekDays; track day) { <span class="py-2">{{ day }}</span> }
          </div>
          <div class="grid grid-cols-7 gap-1">
            @for (day of calendarDays(); track day.key) {
              <button type="button" [disabled]="!day.inMonth" (click)="selectDate(day.iso)"
                [class]="day.selected ? 'jalali-date-picker__day jalali-date-picker__day--selected rounded py-2 text-xs font-bold' : day.inMonth ? 'jalali-date-picker__day rounded py-2 text-xs' : 'jalali-date-picker__day rounded py-2 text-xs'"
                [attr.aria-pressed]="day.selected">{{ day.day }}</button>
            }
          </div>
          <div class="jalali-date-picker__footer mt-3 flex justify-between border-t pt-3">
            <button type="button" (click)="selectToday()" class="jalali-date-picker__today text-xs font-semibold">امروز</button>
            <button type="button" (click)="clear()" class="jalali-date-picker__clear text-xs font-semibold">پاک‌کردن</button>
          </div>
        </div>
      }
    </div>
  `,
})
export class JalaliDatePickerComponent implements OnChanges {
  @Input() value = '';
  @Input() showTime = false;
  @Output() readonly valueChange = new EventEmitter<string>();

  protected readonly open = signal(false);
  protected readonly viewDate = signal(this.todayUtc());
  protected readonly weekDays = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['value'] && this.value) {
      const date = this.parseValue(this.value);
      if (date) this.viewDate.set(date);
    }
  }

  protected displayValue(): string {
    const date = this.parseValue(this.value);
    if (!date) return '';
    const formatted = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      calendar: 'persian', timeZone: 'UTC', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(date);
    return this.showTime && this.timeValue() ? formatted + '، ' + this.timeValue() : formatted;
  }

  protected timeValue(): string {
    if (!this.value || !this.showTime) return '00:00';
    const match = this.value.match(/T(\d{2}:\d{2})/);
    return match?.[1] ?? '00:00';
  }

  protected monthTitle(): string {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      calendar: 'persian', timeZone: 'UTC', month: 'long', year: 'numeric',
    }).format(this.viewDate());
  }

  protected calendarDays(): CalendarDay[] {
    const cursor = this.viewDate();
    const current = this.persianParts(cursor);
    const first = new Date(cursor.getTime());
    first.setUTCDate(first.getUTCDate() - current.day + 1);
    const offset = (first.getUTCDay() + 1) % 7;
    first.setUTCDate(first.getUTCDate() - offset);
    const selected = this.parseValue(this.value);
    const result: CalendarDay[] = [];
    for (let index = 0; index < 42; index++) {
      const date = new Date(first.getTime());
      date.setUTCDate(first.getUTCDate() + index);
      const parts = this.persianParts(date);
      result.push({
        key: this.isoDate(date),
        iso: this.isoDate(date),
        day: new Intl.NumberFormat('fa-IR').format(parts.day),
        inMonth: parts.year === current.year && parts.month === current.month,
        selected: !!selected && this.isoDate(selected) === this.isoDate(date),
      });
    }
    return result;
  }

  protected moveMonth(direction: number): void {
    const date = new Date(this.viewDate().getTime());
    date.setUTCDate(15);
    date.setUTCDate(date.getUTCDate() + direction * 35);
    this.viewDate.set(date);
  }

  protected selectDate(iso: string): void {
    const time = this.showTime ? this.timeValue() : '';
    this.valueChange.emit(this.showTime ? iso + 'T' + time : iso);
    this.open.set(false);
  }

  protected changeTime(time: string): void {
    const date = this.parseValue(this.value) ?? this.viewDate();
    this.valueChange.emit(this.isoDate(date) + 'T' + (time || '00:00'));
  }

  protected selectToday(): void { this.selectDate(this.isoDate(this.todayUtc())); }
  protected clear(): void { this.valueChange.emit(''); this.open.set(false); }

  private parseValue(value: string): Date | null {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!match) return null;
    const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12));
    return Number.isNaN(date.getTime()) ? null : date;
  }

  private persianParts(date: Date): { year: number; month: number; day: number } {
    const parts = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
      calendar: 'persian', timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric',
    }).formatToParts(date);
    return {
      year: Number(parts.find((part) => part.type === 'year')?.value),
      month: Number(parts.find((part) => part.type === 'month')?.value),
      day: Number(parts.find((part) => part.type === 'day')?.value),
    };
  }

  private todayUtc(): Date {
    const now = new Date();
    return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12));
  }

  private isoDate(date: Date): string {
    return date.getUTCFullYear() + '-' + String(date.getUTCMonth() + 1).padStart(2, '0') + '-' + String(date.getUTCDate()).padStart(2, '0');
  }
}
