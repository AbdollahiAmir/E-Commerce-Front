# Frontend

این مخزن یک Angular Application واحد دارد که دو ناحیه مستقل فروشگاه و پنل مدیریت را ارائه می‌کند.

## پیش‌نیازها

- Node.js سازگار با نسخه Angular پروژه
- npm
- اجرای Backend روی `https://localhost:7269`

## اجرای برنامه در حالت توسعه

از ریشه مخزن اجرا کنید:

```bash
npm install
npm start
```

برنامه روی آدرس زیر در دسترس است:

- فروشگاه: `http://localhost:4200/`
- پنل مدیریت: `http://localhost:4200/admin`

درخواست‌های `/api` از طریق Proxy توسعه به Backend در `https://localhost:7269` ارسال می‌شوند.

برای سازگاری با فرمان‌های قبلی، این دو دستور هم همان برنامه واحد را اجرا می‌کنند:

```bash
npm run start:storefront
npm run start:admin
```

فقط یکی از آن‌ها را اجرا کنید؛ هر دو از پورت 4200 استفاده می‌کنند و نباید هم‌زمان اجرا شوند.

## ساخت نسخه Production

```bash
npm run build
```

خروجی در مسیر `dist/application` قرار می‌گیرد. فروشگاه و پنل در یک خروجی deploy می‌شوند و مسیرهای آن‌ها با Angular Router مدیریت می‌شود.

## آزمون‌ها

```bash
npm test
```

## ساختار معماری

- `projects/storefront/src`: نقطه ورود برنامه، Routing اصلی، Layout و Featureهای فروشگاه
- `projects/admin/src/app`: Featureها، Layout، احراز هویت و قابلیت‌های پنل مدیریت
- `projects/admin/src/styles.css`: استایل پایه و توکن‌های مشترک تم
- `projects/storefront/proxy.conf.json`: Proxy توسعه API

Routing پنل از طریق `/admin` به برنامه واحد اضافه شده است. سرویس‌های مشترک و احراز هویت فقط یک بار در DI Container برنامه ثبت می‌شوند؛ بارگذاری صفحات هر دو ناحیه همچنان با Lazy Loading انجام می‌شود.
