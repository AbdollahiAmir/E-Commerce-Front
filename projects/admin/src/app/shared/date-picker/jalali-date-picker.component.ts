import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, signal } from '@angular/core';

interface CalendarDay { key: string; iso: string; day: string; inMonth: boolean; selected: boolean; }

@Component({
  selector: 'app-jalali-date-picker',
  standalone: true,
  template: `
    <div class="relative">
      <div class="flex items-center gap-2">
        <input [value]="displayValue()" readonly (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-haspopup="dialog"
          [placeholder]="showTime ? 'انتخاب تاریخ و ساعت' : 'انتخاب تاریخ'"
          class="h-11 min-w-0 flex-1 cursor-pointer rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100">
        @if (showTime) {
          <input type="time" [value]="timeValue()" (change)="changeTime($any($event.target).value)"
            aria-label="ساعت" class="h-11 w-28 rounded-xl border border-slate-200 bg-white px-2 text-sm text-slate-700" dir="ltr">
        }
        <button type="button" (click)="open.set(!open())" class="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50" aria-label="باز کردن تقویم">▦</button>
      </div>
      @if (open()) {
        <div class="absolute right-0 z-50 mt-2 w-[min(19rem,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl" role="dialog" aria-label="تقویم جلالی">
          <div class="mb-3 flex items-center justify-between">
            <button type="button" (click)="moveMonth(-1)" class="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="ماه قبل">›</button>
            <div class="text-sm font-bold text-slate-800">{{ monthTitle() }}</div>
            <button type="button" (click)="moveMonth(1)" class="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="ماه بعد">‹</button>
          </div>
          <div class="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-400">
            @for (day of weekDays; track day) { <span class="py-2">{{ day }}</span> }
          </div>
          <div class="grid grid-cols-7 gap-1">
            @for (day of calendarDays(); track day.key) {
              <button type="button" [disabled]="!day.inMonth" (click)="selectDate(day.iso)"
                [class]="day.selected ? 'rounded-lg bg-indigo-600 py-2 text-xs font-bold text-white' : day.inMonth ? 'rounded-lg py-2 text-xs text-slate-700 hover:bg-slate-100' : 'rounded-lg py-2 text-xs text-slate-300'"
                [attr.aria-pressed]="day.selected">{{ day.day }}</button>
            }
          </div>
          <div class="mt-3 flex justify-between border-t border-slate-100 pt-3">
            <button type="button" (click)="selectToday()" class="text-xs font-semibold text-indigo-600">امروز</button>
            <button type="button" (click)="clear()" class="text-xs font-semibold text-slate-500">پاک‌کردن</button>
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
