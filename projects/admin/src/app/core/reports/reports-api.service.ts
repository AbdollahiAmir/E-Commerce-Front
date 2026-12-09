import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ReportRange { from: string; to: string; }
export type PageViewType = 'product' | 'category' | 'brand' | 'blog';
export interface PageViewPoint { date: string; views: number; }
export interface PageViewTrend { from: string; to: string; total: number; points: PageViewPoint[]; }
export interface PageViewItem { id: number; name: string; slug: string; views: number; }
export interface ReportSummaryValues {
  sales: number; refunds: number; netSales: number; orders: number;
  averageOrderValue: number; itemsSold: number; discounts: number; shipping: number;
  grossProfit: number; costCoveragePercent: number; newCustomers: number;
}
export interface SummaryReport { from: string; to: string; current: ReportSummaryValues; previous: ReportSummaryValues; }
export interface SalesPoint {
  start: string; label: string; orders: number; itemsSold: number; sales: number;
  refunds: number; discounts: number; shipping: number; grossProfit: number;
}
export interface ReportChartItem { key: string; label: string; count: number; value: number; }
export interface TopProduct { productId: number; productName: string; quantity: number; revenue: number; profit: number; }
export interface InventoryReport {
  inStock: number; lowStock: number; outOfStock: number; stockValueAtPrice: number;
  stockValueAtCost: number; itemsWithoutCost: number;
  lowStockItems: { variantId: number; productId: number; productName: string; sku: string; stock: number }[];
}
export interface CustomerReport {
  buyers: number; newCustomers: number; returningCustomers: number;
  topCustomers: ReportChartItem[]; provinces: ReportChartItem[]; cities: ReportChartItem[];
}
export interface OperationsReport {
  orderStatuses: ReportChartItem[]; paymentStatuses: ReportChartItem[];
  paymentSuccessPercent: number; pendingRefunds: number;
  returnStatuses: ReportChartItem[]; mostReturnedProducts: ReportChartItem[];
}

@Injectable({ providedIn: 'root' })
export class ReportsApiService {
  private readonly http = inject(HttpClient);
  private rangeParams(range: ReportRange): HttpParams {
    return new HttpParams().set('from', range.from).set('to', range.to);
  }
  getPageViewTrend(type: PageViewType, range: ReportRange): Observable<PageViewTrend> {
    return this.http.get<PageViewTrend>('/api/admin/reports/views/trend', { params: this.rangeParams(range).set('type', type) });
  }
  getTopPageViews(type: PageViewType, range: ReportRange, limit = 10): Observable<PageViewItem[]> {
    return this.http.get<PageViewItem[]>('/api/admin/reports/views/top', { params: this.rangeParams(range).set('type', type).set('limit', limit) });
  }
  getSummary(range: ReportRange): Observable<SummaryReport> {
    return this.http.get<SummaryReport>('/api/admin/reports/summary', { params: this.rangeParams(range) });
  }
  getSalesTrend(range: ReportRange, interval: 'day' | 'week' | 'month'): Observable<SalesPoint[]> {
    return this.http.get<SalesPoint[]>('/api/admin/reports/sales-trend', { params: this.rangeParams(range).set('interval', interval) });
  }
  getTopProducts(range: ReportRange, sortBy: 'quantity' | 'revenue' | 'profit' = 'revenue', limit = 6): Observable<TopProduct[]> {
    return this.http.get<TopProduct[]>('/api/admin/reports/top-products', { params: this.rangeParams(range).set('sortBy', sortBy).set('limit', limit) });
  }
  getSalesBreakdown(range: ReportRange, by: 'category' | 'brand' | 'type' = 'category'): Observable<ReportChartItem[]> {
    return this.http.get<ReportChartItem[]>('/api/admin/reports/sales-breakdown', { params: this.rangeParams(range).set('by', by) });
  }
  getInventory(threshold?: number): Observable<InventoryReport> {
    const params = threshold === undefined ? undefined : new HttpParams().set('threshold', threshold);
    return this.http.get<InventoryReport>('/api/admin/reports/inventory', params ? { params } : {});
  }
  getCustomers(range: ReportRange): Observable<CustomerReport> {
    return this.http.get<CustomerReport>('/api/admin/reports/customers', { params: this.rangeParams(range) });
  }
  getDiscounts(range: ReportRange): Observable<ReportChartItem[]> {
    return this.http.get<ReportChartItem[]>('/api/admin/reports/discounts', { params: this.rangeParams(range) });
  }
  getOperations(range: ReportRange): Observable<OperationsReport> {
    return this.http.get<OperationsReport>('/api/admin/reports/operations', { params: this.rangeParams(range) });
  }
}
