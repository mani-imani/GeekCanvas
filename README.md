<p align="center">
  <img src="icons/geekcanvas-icon-128.png" width="96" height="96" alt="GeekCanvas icon">
</p>

<h1 align="center">GeekCanvas</h1>

<p align="center" dir="rtl">نوشتن متن روی هر عکس: با هر ابعادی، با هر فونتی، با خروجی هم‌ابعاد خود عکس. ساده، فارسی و آفلاین.</p>
<p align="center">Put text on any image: any size, any font, exported at the image’s own dimensions. Persian, right-to-left, fully offline.</p>

<p align="center"><a href="https://mani-imani.github.io/GeekCanvas/"><b>mani-imani.github.io/GeekCanvas</b></a></p>
<p align="center"><a href="#فارسی">فارسی</a> · <a href="#english">English</a> · <code>v1.0.0</code></p>

---

<div dir="rtl">

## فارسی

### چه کاری می‌کند

GeekCanvas برای نوشتن متن روی عکس ساخته شده است. عکس را از گالری انتخاب می‌کنید (یا می‌کشید و رها می‌کنید، یا با Ctrl+V می‌چسبانید)، متن را روی آن می‌نویسید و با انگشت یا کلیدهای جهت جابه‌جایش می‌کنید. بوم و خروجی دقیقاً هم‌ابعاد عکس شما هستند؛ نه نسبت ثابتی تحمیل می‌شود و نه عکس بریده یا کشیده می‌شود. فونت، چیدمان، رنگ، اندازه، عرض کادر، گردی گوشه و سایه قابل تنظیم است. فونت‌های آماده در یک پنجره‌ی جدا با پیش‌نمایش دیده می‌شوند و فونت خودتان را هم می‌توانید اضافه یا بعداً حذف کنید.

سرور ندارد، حساب کاربری ندارد و هیچ عکسی از دستگاه شما بیرون نمی‌رود. تنظیم‌ها و آخرین عکس در همین مرورگر می‌مانند و با «حذف عکس» پاک می‌شوند. روی دسکتاپ بوم و ابزارها کنار هم می‌آیند و روی موبایل ابزارها در یک شیت پایینی جمع می‌شوند تا بوم بزرگ بماند. خروجی روی دسکتاپ دانلود می‌شود و روی موبایل منوی اشتراک‌گذاری باز می‌شود.

### نمای اپ

![نسخه‌ی روشن GeekCanvas](docs/geekcanvas-v3-light-editor.png)

### استفاده

۱. با «انتخاب عکس» (یا کشیدن و رها کردن، یا چسباندن) تصویر را بگذارید. ۲. متن را در بخش «متن» بنویسید و فونتش را از فهرست انتخاب کنید. ۳. اندازه، عرض کادر، چیدمان و ضخیم را تنظیم کنید. ۴. در بخش «ظاهر» رنگ‌ها، پس‌زمینه، سایه و گردی را عوض کنید. ۵. متن را روی بوم بکشید؛ با کلیدهای جهت هم جابه‌جا می‌شود. ۶. «ذخیره‌ی عکس» را بزنید.

اندازه‌ها نسبی‌اند: با عوض شدن عکس، متن و کادر هم با ابعاد بوم جدید مقیاس می‌شوند. عکس‌های بزرگ‌تر از سقف امن مرورگر با پیام روشن و بدون شکستن صفحه کوچک می‌شوند.

### نصب روی گوشی

- **آیفون (Safari):** دکمه‌ی اشتراک‌گذاری، بعد Add to Home Screen.
- **اندروید (Chrome):** بنر «نصب» را بزنید، یا از منو گزینه‌ی Install app را انتخاب کنید.
- **کامپیوتر (Chrome یا Edge):** آیکون نصب در انتهای نوار آدرس.

در اولین بازدید، خود اپ هم پیشنهاد نصب را نشان می‌دهد (در آیفون با راهنمای افزودن به صفحه‌ی اصلی). بعد از اولین بازدید، بدون اینترنت هم کار می‌کند.

### اجرا روی سیستم خودتان

پروژه وابستگی ندارد: فقط HTML، CSS و جاوااسکریپت. همه‌ی فونت‌ها و آیکون‌ها محلی‌اند. سرویس‌ورکر روی <code dir="ltr">file://</code> کار نمی‌کند، پس از یک سرور ایستا استفاده کنید.

</div>

```bash
git clone https://github.com/mani-imani/GeekCanvas.git
cd GeekCanvas
python3 -m http.server 8080   # then open http://localhost:8080
```

<div dir="rtl">

### انتشار نسخه‌ی تازه

بعد از هر تغییر، <code dir="ltr">python3 build.py</code> را اجرا کنید. این فرمان <code dir="ltr">index.html</code> را از روی <code dir="ltr">index.src.html</code> و <code dir="ltr">sw.js</code> را از روی <code dir="ltr">sw.template.js</code> می‌سازد. نام کش از محتوای فایل‌ها ساخته می‌شود و فایل‌های تازه خودکار به فهرست آفلاین اضافه می‌شوند. هر دو فایل ساخته‌شده را هم commit کنید. شماره‌ی نسخه را در <code dir="ltr">js/app.js</code>، <code dir="ltr">index.src.html</code>، <code dir="ltr">README.md</code> و <code dir="ltr">CHANGELOG.md</code> یکی کنید.

### ساختار پروژه

</div>

```text
GeekCanvas/
├── index.src.html       منبع صفحه
├── index.html           صفحه‌ی ساخته‌شده
├── build.py             ساخت صفحه و سرویس‌ورکر
├── manifest.webmanifest مشخصات اپ نصب‌شدنی
├── sw.template.js       قالب سرویس‌ورکر
├── sw.js                سرویس‌ورکر ساخته‌شده
├── README.md
├── CHANGELOG.md
├── LICENSE              مجوز MIT
├── assets/              تصویر نمونه‌ی بوم
├── css/
│   ├── geek.css         سیستم طراحی مشترک، بدون تغییر
│   ├── geekcanvas.css   ظاهر محصول، فقط با توکن‌های --gm-*
│   └── text-fonts.css   اعلان فونت‌های آماده
├── js/
│   ├── app.js           بوم، ذخیره‌سازی محلی و خروجی
│   └── text-fonts.js    فهرست فونت‌های آماده
├── fonts/
│   ├── vazirmatn/
│   ├── jetbrains-mono/
│   └── display/
├── icons/               آیکون‌های محلی و مجوزها
├── docs/                اسکرین‌شات‌های روشن و تیره
└── archive/             آرشیو نسخه‌ها
```

<div dir="rtl">

### نسخه

<code>v1.0.0</code> · تاریخچه در [CHANGELOG.md](CHANGELOG.md).

</div>

---

## English

Pick an image from your gallery (or drop or paste one), type text over it, and drag the text into place with a finger or the arrow keys. The canvas and the export use the image’s own dimensions; there is no fixed ratio and the image is not cropped or stretched. Set font, alignment, color, size, text-box width, corner radius, and shadow. Preset fonts open in a separate preview dialog, and you can add or later remove your own font files.

![GeekCanvas dark theme](docs/geekcanvas-v3-dark-editor.png)

No server, no account, no tracking, no dependencies. Settings and the last photo stay in this browser (IndexedDB) and nothing is uploaded; “Remove photo” deletes it. On desktop the canvas and inspector sit side by side. On mobile the tools become a bottom sheet so the canvas stays large. Export downloads the image on desktop and opens the share sheet on mobile.

### Use

1. Pick an image with “انتخاب عکس” (Choose photo), or drop or paste one. 2. Type in the “متن” (Text) tab and choose a font. 3. Adjust size, box width, alignment, and bold. 4. In “ظاهر” (Style), change colors, background, shadow, and radius. 5. Drag the text on the canvas; arrow keys also move it. 6. Press “ذخیره‌ی عکس” (Save image).

Sizes are relative: when the image changes, the text and box scale with the new canvas. Images beyond the browser’s safe limit are resized with a clear message instead of breaking the page.

### Install on your phone

- **iPhone (Safari):** Share button, then Add to Home Screen.
- **Android (Chrome):** tap the “Install” banner, or choose Install app from the menu.
- **Desktop (Chrome or Edge):** the install icon at the end of the address bar.

The app offers to install itself on the first visit, with iPhone-specific steps on iOS, and works offline afterwards.

### Run locally

No dependencies and no build step to run it: plain HTML, CSS and JavaScript. The service worker does not run from `file://`, so use a static server (see the command above).

### Releasing a change

After any change, run `python3 build.py`. It regenerates `index.html` from `index.src.html` and `sw.js` from `sw.template.js`; the cache name is derived from the file contents and new files are precached automatically. Commit both generated files, and keep the version number in sync in `js/app.js`, `index.src.html`, `README.md` and `CHANGELOG.md`.

### Project structure

```text
GeekCanvas/
├── index.src.html       page source
├── index.html           generated page
├── build.py             builds the page and the service worker
├── manifest.webmanifest installable-app manifest
├── sw.template.js       service worker template
├── sw.js                generated service worker
├── README.md
├── CHANGELOG.md
├── LICENSE              MIT license
├── assets/              sample canvas image
├── css/
│   ├── geek.css         shared design system, unchanged
│   ├── geekcanvas.css   product styles, --gm-* tokens only
│   └── text-fonts.css   preset font-face declarations
├── js/
│   ├── app.js           canvas, local persistence, and export
│   └── text-fonts.js    preset font list
├── fonts/
│   ├── vazirmatn/
│   ├── jetbrains-mono/
│   └── display/
├── icons/               local icons and licenses
├── docs/                light and dark screenshots
└── archive/             version archives
```

### Version

`v1.0.0` · see [CHANGELOG.md](CHANGELOG.md).

Part of the [GeekMani](https://maniimani.ir) product family. MIT license. Fonts under the SIL Open Font License; icons from Bootstrap Icons (MIT).
