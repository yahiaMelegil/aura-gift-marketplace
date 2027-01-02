# تصميم الباك اند ولوحة التحكم (المرحلة 0)

**الحالة: معتمد بتاريخ 2026-12-21 مع تعديلات المالك، وهي مدمجة بهذا المستند.** أي تغيير لاحق على القرارات يُسجَّل هنا وبـ`CLAUDE.md`.

المرجع: `CLAUDE.md`، `backend/CLAUDE.md`، القرارات الاثنا عشر، وجرد المحتوى المحلي.
العقد: [`backend/docs/openapi.yaml`](../backend/docs/openapi.yaml). عند أي اختلاف بين الملفين، العقد هو الأدق بأسماء الحقول.

## 0. الصورة العامة

```
المتصفح ── استضافة الفرونت (SPA: الموقع العام + /admin ككود منفصل)
              │  GET عام (مرة بالبناء، ثم تحديث بالخلفية)
              │  POST (quotes، orders، contact) وكل /admin/*
              ▼
         استضافة الباك: Laravel (API) ─ MySQL ─ worker (queue) ─ الملفات
```

- اللوحة React داخل الـSPA. الباك اند API فقط، بدون أي صفحات من الخادم.
- الزبون ضيف. المصادقة للإدارة فقط (Sanctum Bearer).
- المال أعداد صحيحة بالأغورة. اسم الحقل ينتهي بـ `_agorot` بالقاعدة وبالـAPI، فما في التباس.
- النصوص المحررة JSON بمفتاحين `{ar, en}`. الـAPI العام يرجّع اللغتين معاً: تبديل اللغة بدون طلب جديد، ونسخة كاش واحدة لكل رابط.
- **لا دومين الآن.** نستخدم النطاقات المجانية للاستضافة. كل العناوين **إعدادات بيئة** لا قيم بالكود: عنوان الـAPI، عنوان الملفات، عنوان الفرونت، وقائمة CORS. الانتقال لدومين لاحقاً = تعديل إعدادات فقط.
- الصور تُخزَّن بمسارات نسبية، وتتحول لروابط كاملة وقت الاستجابة من إعداد `MEDIA_BASE_URL`.
- الإصدارات: Laravel 13 (PHP 8.3 أو أحدث) حسب البحث بتاريخ 2026-12-20. توافق `spatie/laravel-medialibrary` و`spatie/laravel-translatable` معه **لم أتحقق منه** ويُفحص أول خطوة في #72.

---

## 1. قاعدة البيانات

`T` = عمود JSON ثنائي اللغة. كل جدول فيه `id` (bigint) و`created_at` و`updated_at`. `SD` = حذف ناعم (`deleted_at`).
`vis` = `is_visible bool default true`. `sort` = `sort_order smallint unsigned default 0`.

### 1.1 المستخدمون والنظام

| الجدول | الأعمدة | فهارس |
|---|---|---|
| `users` (الإدارة فقط) | name varchar(120)، email varchar(190)، password، role enum(admin, staff)، is_active bool، last_login_at، password_changed_at | unique(email) |
| `personal_access_tokens` | جدول Sanctum كما هو، مع `expires_at` | unique(token) |
| `settings` | key varchar(80)، value JSON، is_public bool | unique(key) |
| `media` | جدول medialibrary (model_type، model_id، collection_name، file_name، mime_type، size، custom_properties: width، height، alt `T`، order_column) | (model_type, model_id, collection_name) |
| `audit_logs` | user_id FK null، action varchar(40)، subject_type، subject_id، changes JSON (قبل/بعد)، ip varchar(45)، created_at | (subject_type, subject_id)، (user_id, created_at) |

مفاتيح `settings`: `platform_name` `T`، `phone`، `email`، `instagram`، `whatsapp`، `free_delivery_threshold_agorot` (50000)، `default_delivery_fee_agorot` (2500، تعبئة أولية للمناطق الجديدة)، `footer_lead` `T`، `order_notification_phone` (غير عام، رقم المالك للإشعار)، `content_version`. صور اللوغو والرمز مربوطة بصف `brand` من الجدول نفسه.

### 1.2 الكتالوج والباني

| الجدول | الأعمدة | فهارس وعلاقات |
|---|---|---|
| `occasions` SD | slug varchar(60)، name `T`، vis، show_on_home bool default true، sort | unique(slug)، (vis, sort) |
| `products` SD | slug، name `T`، description `T`، price_agorot int unsigned، badge `T` null، brand `T` null، contents JSON null (قائمة `{ar,en}` مرتبة)، is_available bool، featured_position tinyint null (1..3)، vis، sort | unique(slug)، unique(featured_position)، (vis, sort). صور متعددة: collection `gallery` بترتيب |
| `occasion_product` | occasion_id FK، product_id FK | PK(occasion_id, product_id)، (product_id) |
| `box_items` SD | slug، name `T`، kind `T` null، price_agorot، slots tinyint unsigned default 1، is_available، vis، sort | unique(slug)، (vis, sort). صورة `image` |
| `packagings` SD | slug، name `T`، description `T`، price_agorot، capacity tinyint unsigned، vis، sort | unique(slug). صورة `image` |
| `card_styles` SD | slug، name `T`، price_agorot، bg_color char(7)، ink_color char(7)، text_area JSON (top/right/bottom/left بالنسبة المئوية)، vis، sort | unique(slug). صورتان `paper` و`preview` |

**بيانات المناسبات الأولية** (قرار المالك): عيد ميلاد، مولود جديد، تخرج، رمضان والعيد، شكر، راحة واسترخاء، الشركات. الـseeder يربط كل منتج بما يطابق فئته الحالية (احتفال ← عيد ميلاد وتخرج، شكر وامتنان ← شكر، راحة ← راحة واسترخاء، الشركات ← الشركات) ويعدّله المالك من اللوحة.

**ظهور المناسبات** (قرار المالك 2026-12-26): قائمة الرئيسية تعرض المناسبات التي `show_on_home` فيها true (الأولية: الخمس الحالية، دون راحة واسترخاء والشركات). فلتر الكتالوج (5ج) يعرض المناسبات التي فيها صندوق ظاهر واحد على الأقل.

### 1.3 المحتوى

| الجدول | الأعمدة | فهارس وعلاقات |
|---|---|---|
| `hero_scenes` (3 صفوف ثابتة) | slug، label `T`، message `T`، alt `T`، occasion_id FK null، card_x، card_y، card_rotate decimal(4,1)، tint_color char(7)، sort | unique(slug). صورتان `art` و`icon` |
| `card_notes` | occasion_id FK، recipient `T`، body `T`، sender `T`، vis، sort | (occasion_id, sort) |
| `pages` SD | key enum(home, catalog, builder, about, contact, privacy, terms, returns)، title `T`، lead `T` null، blocks JSON null (فقرات وعناوين وقوائم، نص صرف)، seo_title `T` null، seo_description `T` null، vis | unique(key). صورة `og` |
| `sections` | page_id FK، key varchar(40) (يحدده الكود)، eyebrow `T` null، title `T` null، body `T` null، cta_label `T` null، vis، sort | unique(page_id, key)، (page_id, sort). صور |
| `section_items` | section_id FK، title `T` null، text `T` null، vis، sort | (section_id, sort). صورة |
| `menu_links` | location enum(header, footer)، route_key enum(home, gift-boxes, build-your-box, about, contact, privacy, terms, returns)، label `T`، vis، sort | unique(location, route_key)، (location, sort) |
| `contact_topics` | label `T`، vis، sort | |
| `contact_messages` | name varchar(120)، email varchar(190)، phone varchar(30) null، topic_id FK null، topic_label `T` null، message text، lang char(2)، status enum(new, read, archived) | (status, created_at) |

**سجل الأقسام في الكود** (`app/Content/SectionRegistry.php`): لكل `(الصفحة، القسم)` تعريف ثابت يحدد الحقول المسموحة (غيرها 422) وحدود العناصر والصور.

| القسم | العناصر | الصور |
|---|---|---|
| home: hero | نص القسم + تعليقان جانبيان (2 بالضبط، بدون ترتيب). المشاهد من `hero_scenes` (3) | صورة لكل تعليق (بلا قص) |
| home: marquee | 1..8 | |
| home: steps | 3 بالضبط (الرسم مبني عليها)، تُرتَّب | |
| home: featured | المنتجات من `featured_position` عبر `/products` | |
| home: notes | قسم مستقل، رسائله من `card_notes` | |
| home: atelier | | `image` |
| home: occasions، type_band، brand | | |
| about: story | الفقرات عناصر `section_items`، من 1 إلى 6 | `image` |
| about: values | 3 بالضبط، بدون ترتيب | صورة لكل قيمة |
| catalog: hero | | `image` و`image_mobile` |
| contact: intro | | `image` |

اللوحة لا تنشئ ولا تحذف أقساماً. تغيّر المحتوى والترتيب (ضمن الصفحة) والإظهار.

**قواعد المرحلة 7ب** (قرارات المالك 2026-12-27):

- **الأقسام ذات العدد الثابت:** الإضافة والحذف 409 (`fixed_items`)، وإخفاء أحد عناصرها أو تغيير ترتيبها 422 (الخطوات والقيم وتعليقا الهيرو).
- **الشريط المتحرك وفقرات "عن أورا":** إخفاء أو حذف آخر عنصر ظاهر 409 (`last_visible`)، وتجاوز الحد 409 (`item_limit`).
- **إخفاء الصفحات:** مسموح فقط لـ`about` و`contact` و`privacy` و`terms` و`returns` (غيرها 422). الصفحة المخفية: `/pages/{key}` يرجع 404، ورابطها يخرج من الهيدر والفوتر، و`page_titles` يرجّع الظاهرة فقط. الأزرار المؤدية لها تُخفى بالواجهة (7د). صفحات السياسات تبدأ مخفية بدون محتوى.
- **المتغيرات بالنصوص:** ‏`{free_delivery}` هو الوحيد المسموح، ويُحفظ نصاً عادياً وتملؤه الواجهة (7د). أي قوس معقوف آخر 422.
- **عنوان الفوتر:** ‏`/site.hero_title` من قسم الهيرو؛ يرجع `null` إذا أُخفي القسم أو فُرّغ العنوان، فتستعمل الواجهة نصها المدمج.
- **الصور:** ‏`art` و`icon` والتعليقات `null` حتى تُرفع. ‏`mobile_image` يرجع صورة الموبايل، وإن لم تُرفع فالرئيسية.
- **`title` و`seo_title`:** ‏`title` عنوان الصفحة الكبير، و`seo_title` (أو `title`) عنوان التبويب.
- **المناسبة التي لها رسائل بطاقات** لا تُحذف (409).

البيانات الأولية: `backend/database/data/pages.json`، يولّدها `generate.mjs` حرفياً من قواميس الواجهة، ويقارنها `frontend/src/content/seed.test.ts`.

### 1.4 الطلبات

| الجدول | الأعمدة | فهارس وعلاقات |
|---|---|---|
| `delivery_areas` SD | name `T`، fee_agorot، is_active، sort | (is_active, sort). آخر منطقة فعّالة لا تُطفأ ولا تُحذف (409 `last_visible`) |
| `orders` | number varchar(20)، idempotency_key char(36)، request_hash char(64)، status varchar، customer_name، phone varchar(16)، recipient_name، recipient_phone varchar(16)، preferred_delivery_date date null (رغبة غير مضمونة)، area_id FK، area_name `T` (لقطة)، address varchar(500)، notes varchar(500) null، lang char(2)، subtotal_agorot، delivery_fee_agorot، total_agorot، payment_method enum(cod) | unique(number)، unique(idempotency_key)، (status, created_at)، (phone) |
| `order_lines` | order_id FK، type enum(product, custom_box)، product_id FK null، packaging_id FK null، card_style_id FK null، name `T`، unit_price_agorot، qty tinyint، line_total_agorot، thumbnail_path null، snapshot JSON (سعر التغليف، تصميم البطاقة بسعره وصورته، محتويات الصندوق الجاهز)، card_to، card_from، card_message | (order_id) |
| `order_line_items` | order_line_id FK، box_item_id FK null، name `T`، unit_price_agorot، slots، qty، thumbnail_path null | (order_line_id) |
| `order_status_history` | order_id FK، from_status null، to_status، user_id FK null، note null، created_at | (order_id, created_at) |
| `order_sequences` | year smallint (PK)، last_number int unsigned | PK(year) |
| `order_notifications` | order_id FK، channel string، status enum(pending, sent, failed)، attempts، parts_sent، error string null (رمز)، provider_message_id null، next_attempt_at null، sent_at null | (status)، (order_id, id) |

وجداول Laravel: `jobs`، `failed_jobs`، `cache`. **المجموع: 26 جدولاً للتطبيق.**

**رقم الطلب** `AURA-YYYY-NNNNNN`: يُولَّد داخل نفس transaction الطلب بجملة واحدة على `order_sequences` (`INSERT ... ON DUPLICATE KEY UPDATE last_number = LAST_INSERT_ID(last_number + 1)`)، تقفل صف السنة حتى الـcommit، فلا يتكرر مع الطلبات المتزامنة، والطلب الفاشل يُرجع رقمه. (بدل «إدراج ثم `SELECT ... FOR UPDATE`» الذي يتعرّض لـdeadlock مع أول طلبات السنة.) السنة بتوقيت `Asia/Hebron` (`config/orders.php`)؛ الأوقات مخزنة UTC.

**الاحتفاظ بالبيانات:** الطلبات تبقى (للمحاسبة). رسائل التواصل تُحذف تلقائياً بعد 12 شهراً من تاريخ وصولها (أمر مجدول يومي)، والأرشفة اليدوية لا توقف ذلك. لا بريد إلكتروني للزبون في الطلب.

بحث الإدارة في أعمدة JSON: مقارنة MySQL للقيم المستخرجة من JSON حساسة لحالة الأحرف، فالبحث يستخدم `LOWER()`. الجداول صغيرة ولا تحتاج أعمدة مولّدة الآن.

---

## 2. الفرق عن مسودة الجرد (24 جدولاً)

| التغيير | السبب |
|---|---|
| حذف `categories`، والفلترة بالمناسبات عبر `occasion_product` | قرار 1: المناسبات كيان واحد مربوط بالمنتجات (سؤال 1 عن البيانات الأولية) |
| حذف `media_variants`، و`media` صار جدول medialibrary | الحزمة تدير النسخ بنفسها |
| حذف `item_categories`، وصار `box_items.kind` اختيارياً | غير معروض ولا يُفلتر به |
| `_ar/_en` صارت JSON واحد | قاعدة `backend/CLAUDE.md` |
| الأسعار `DECIMAL` صارت أغورة صحيحة | قاعدة المال |
| `products`: أضيف `contents`، `is_available`، `featured_position`؛ حُذف `stock` | قرار 5 |
| `is_featured` + `featured_sort` صارا `featured_position` فريداً | يفرض 3 أماكن بدون تكرار |
| `box_items.stock` حُذف | لا كميات مخزون |
| `packagings` و`card_styles`: حذف ناعم | طلبات قديمة تشير إليها |
| `pages`: أضيف `lead`، `blocks`، `key` لصفحات السياسات | قرار 10 بدون HTML |
| `orders`: أضيف `idempotency_key`، `area_name`، `payment_method` | منع الطلب المكرر، ولقطة |
| أضيف `order_status_history`، `order_notifications`، `audit_logs` | تسجيل الحالات، الإشعار، التدقيق |
| أضيف `personal_access_tokens` | Sanctum |
| `note_samples` صار `card_notes` بـ `recipient/body/sender` | `to` و`from` كلمات محجوزة بـSQL |
| أضيف `orders.recipient_name`، `recipient_phone` (إجباريان)، `preferred_delivery_date` | قرار المالك: المستلم غير الطالب دائماً مطلوب، وموعد مفضّل غير مضمون |
| أضيف `order_sequences` | رقم طلب آمن للتزامن وتبدّل السنة |
| أضيف `users.password_changed_at`، و`settings.order_notification_phone` | تغيير كلمة المرور بنفسه، ورقم إشعار المالك |
| فقرات "عن أورا" صارت `section_items` | عدد حر 1..6 |

---

## 3. الـAPI العام

| الطريقة والمسار | الوظيفة | الكاش |
|---|---|---|
| GET `/api/v1/site` | الإعدادات العامة، الهوية، القوائم، عناوين الصفحات، وصف الفوتر (Issue #17 يصير `/api/v1/settings` ضمنها وكمسار مستقل) | عام |
| GET `/api/v1/settings` | التواصل وحد التوصيل | عام |
| GET `/api/v1/home` | أقسام الرئيسية بترتيبها، المشاهد، رسائل البطاقات (المختارات من `/products` والمناسبات من `/occasions`) | عام |
| GET `/api/v1/products?occasion=` | المنتجات الظاهرة | عام |
| GET `/api/v1/occasions` | المناسبات مع عدد المنتجات | عام |
| GET `/api/v1/builder` | التغليف، القطع، تصاميم البطاقة | عام |
| GET `/api/v1/pages/{key}` | محتوى صفحة | عام |
| GET `/api/v1/delivery-areas` | المناطق الفعالة وأسعارها | عام |
| GET `/api/v1/contact-topics` | مواضيع النموذج | عام |
| POST `/api/v1/quotes` | تسعير السلة على الخادم | لا |
| POST `/api/v1/orders` | طلب ضيف، دفع عند الاستلام | لا |
| POST `/api/v1/contact-messages` | رسالة تواصل | لا |

**حقول الطلب (كلها إجبارية إلا ما ذُكر):** اسم الطالب وهاتفه، اسم المستلم وهاتفه، المنطقة، العنوان، اللغة. اختياري: ملاحظات، `preferred_delivery_date`. الخادم يطلب بيانات المستلم دائماً؛ خيار "المستلم هو أنا" في الواجهة ينسخ البيانات للراحة فقط. لا بريد.

**شكل الخطأ** (كل الـAPI): `{ "message": "...", "code": "capacity_mismatch", "errors": { "lines.0.items": ["..."] } }` بلغة `Accept-Language`.

**تحديد المعدل** (قيم أولية لكل IP): quotes ‏30 بالدقيقة، orders كل 10 دقائق: ‏60 طلب HTTP لكل IP مهما كان، و20 محاولة اجتازت التحقق لكل IP، و10 طلبات ناجحة لكل IP، و3 لكل هاتف طالب بعد توحيد صيغته (429 مع Retry-After)، contact ‏3 كل 10 دقائق، login ‏5 بالدقيقة لكل (بريد + IP). مع حقل مصيدة (honeypot) بالنموذجين.

---

## 4. الكاش وأداء الرئيسية (LCP الموبايل)

الوضع اليوم: نص الهيرو وصورته داخل الحزمة، وLCP الموبايل المقاس حوالي 8.1s. أي طلب يسبق رسم الهيرو سيزيده.

**القاعدة: أول رسم للرئيسية لا ينتظر الـAPI أبداً.**

1. **لقطة وقت البناء:** خطوة البناء تجلب `/site` و`/home` وتحقنهما في `index.html` داخل `<script type="application/json">` (بيانات لا تُنفَّذ، فلا تتعارض مع CSP). React Query يبدأ منها.
2. **preload من اللقطة:** رابط preload لصورة المشهد الأول (720 للموبايل) يُكتب بالبناء، مثل الخط اليوم.
3. **تحديث بالخلفية:** بعد الرسم يعاد التحقق بـ ETag. إذا تغيّر المحتوى، **لا يُبدَّل الهيرو المعروض**؛ يُطبَّق عند التنقل التالي (يمنع القفزة وإعادة حساب LCP).
4. **النشر:** أي تعديل محتوى يزيد `content_version`، ويطلب إعادة بناء الواجهة (deploy hook، رابطه سرّ بالبيئة) مع تجميع التعديلات لدقيقتين. اللقطة تتأخر دقائق، والتحديث بالخلفية يغطي الفرق.
5. **إذا الـAPI واقع وقت البناء** (قرار المالك 2026-12-27): تُعاد لقطة `index.html` المنشور إن طابقت `schema_version`، وإلا يُبنى بالمحتوى المدمج. البناء لا يفشل، والسجل يذكر السبب و`generated_at`، وقد يكون المحتوى أقدم من اللوحة. (الـdeploy hook لا يحمل متغيرات بيئة، ولا يميّز Vercel بناء المحتوى عن بناء الكود.)
6. **رؤوس HTTP:** ‏`ETag` مبني على `content_version`، و`Cache-Control: public, max-age=60, stale-while-revalidate=600`.
7. **لا rewrite عبر منصة الفرونت الآن** (قرار المالك): كل طلبات الـAPI والصور تذهب لنطاق الـAPI مباشرة. لتعويض ذلك: `<link rel="preconnect">` لعنوان الـAPI يُكتب بالبناء من البيئة، واللقطة تحمل أول رسم. صورة الهيرو الأولى (720) قد تُنسَخ وقت البناء لتُخدَم من استضافة الفرونت إن أظهر القياس أن مصدرها البعيد يبطئ LCP (قرار يُحسم بالقياس بالمرحلة 7).
8. **عناوين بالإعدادات:** ‏`VITE_API_URL` للفرونت (وقت البناء)، و`APP_URL`، `MEDIA_BASE_URL`، `FRONTEND_URL` للباك. رأس CSP وقائمة `preconnect` تُولَّدان من نفس المتغيرات.
9. **CORS:** ‏`CORS_ALLOWED_ORIGINS` قائمة مفصولة بفواصل، و`CORS_ALLOWED_ORIGIN_PATTERNS` قائمة تعابير منتظمة لروابط المعاينة المتغيرة (مثل `^https://aura-[a-z0-9-]+\.example-host\.app$` حسب نمط المنصة المختارة). لا قيمة افتراضية تسمح بكل شيء: القائمة الفارغة تمنع كل الأصول، وتُسجَّل في السجل عند الإقلاع.
8. **الصور:** أسماء فيها بصمة و`Cache-Control: immutable`.

**ميزانيات مقترحة تُفحص بالـCI:** لقطة `/home` + `/site` ≤ 12kB ‏gzip، وميزانية JS/CSS الحالية كما هي (150 و40kB).

**شرط:** قياس LCP الحقيقي على النشر (موبايل، عربي) شرط للإطلاق. النشر مؤجل لنهاية المشروع (2026-12-23)، وحتى ذلك الحين المرجع هو القياس المحلي في `docs/performance.md`.

**نسخ الصور** (WebP، مع `width`/`height` و`srcset`، ولا يُقدَّم الأصل أبداً):

| الخانة | النسخ |
|---|---|
| منتج | 720×720، 600×600، 480×360، 116×80 |
| قطعة | 480×384 |
| تغليف | 768×512، 360×240 |
| بطاقة | 640×640، 600×600، ورق 320×320 |
| هيرو (شفافة) | 1672، 1200، 720 |
| قسم المشغل | 1440، 720 |
| قيم | 720×240، 480×160 |
| ظرف التواصل | 1120، 560 |
| لوغو | 480 |
| رمز (فاتح وغامق) | 256 |

صور الهوية: WebP أو PNG فقط (تحتاج شفافية)، والحد الأدنى للوغو 480×96 وللرمز 256×256، والأقصى 4096 للضلع و12 ميغابكسل. قبل رفع أي صورة يستعمل الموقع ملفاته الحالية، و`/site` يرجّع `null`.

التخزين: يُحفظ مسار نسبي فقط (`media/12/hero-720.webp`)، والـAPI يبني الرابط الكامل من `MEDIA_BASE_URL`. تغيير الدومين لا يمس قاعدة البيانات.

الرفع: WebP/PNG/JPEG فقط، حتى 8MB، مع حد أدنى للأبعاد لكل خانة، وإعادة ترميز وإزالة EXIF. **SVG مرفوض** بالإطلاق (أبسط من تنظيفه، وقرار 8 يسمح بذلك). الرمز يُرفع نسختين (فاتحة وغامقة).

---

## 5. المنتج الجاهز، الباني، السعة، التسعير

**المنتج الجاهز:** بدون صفحة تفاصيل. `is_visible` يخفيه، و`is_available=false` يعرضه "غير متوفر" ويمنع طلبه. المحتويات اختيارية. عدة صور بالترتيب، والأولى هي صورة البطاقة. الباك يدعم الصور المتعددة، وطريقة عرضها بالواجهة قرار بصري لاحق (Issue #63 أُغلق).

**الباني:** التغليف له `capacity` بالخانات. كل قطعة لها `slots` (حالياً 1).

> شرط الصحة: ‏`Σ (slots × qty) = capacity` بالضبط.

الواجهة تطبقه للمستخدم، والخادم يفرضه. **العدّاد والرسالة ("باقي N") بالخانات.** و"إزالة آخر القطع" عند تصغير الصندوق تزيل قطعاً كاملة من الأحدث للأقدم حتى يتسع الباقي، ثم تُطلب إكمال الخانات المتبقية. مثال: السعة صارت 4 والمختار 5 خانات آخرها قطعة بخانتين: تُزال القطعة كلها فتبقى 3 ويظهر "باقي 1".

**التسعير (الخادم فقط):**

1. يقبل من العميل أسماء (`slug`) وكميات ونصوص البطاقة فقط، ولا يقرأ أي سعر. المنطقة بـ`id`.
2. كل اسم يجب أن يكون ظاهراً ومتوفراً، وإلا 422 مع `problems: [{line, field, reason}]` لكل المشاكل معاً.
3. صندوق مخصص: `التغليف + Σ(سعر القطعة × الكمية) + سعر البطاقة`، بعد فحص السعة. كل قطعة تُرسل مرة واحدة.
4. الحدود: ‏qty ‏1..99، حتى 30 سطراً، الأسماء ≤ 40، الرسالة ≤ 240، وحجم الطلب ≤ 32KB (413).
5. `subtotal = Σ(unit × qty)`.
6. التوصيل: 0 إذا `subtotal ≥ free_delivery_threshold`، وإلا سعر المنطقة. بدون منطقة بعد: يرجع `delivery_fee_agorot: null` والمجموع بدون توصيل.
7. `total = subtotal + delivery`.

**الـ`slug` ثابت** (قرار المالك 2026-12-30): يُحدَّد عند الإنشاء للصناديق والتغليف والقطع وتصاميم البطاقة، وتغييره 422. المحذوف (حذف ناعم) يبقى له اسمه ولا يُعاد استعماله. لذلك لا حاجة لـ`aura.cart.v2`.

**رسوم التوصيل على الموقع:** ‏`/settings` و`/site` يرجّعان `delivery_fee_from_agorot` (أقل منطقة فعّالة). الفوتر والسلة يعرضانه («التوصيل من X»)، و`default_delivery_fee_agorot` خرج من الرد العام (8ج) وبقي تعبئة أولية للمنطقة الجديدة باللوحة.

**صور الطلب (8أ-2):** نسخة باسم تجزئة محتواها داخل `media/orders/` (تدخل بالنسخ الاحتياطي، ولا تتكرر)، وبلا رفع: `null`.

**شرط المرحلة 8:** عند إنشاء الطلب تُنسخ الصورة المصغّرة لكل تغليف وقطعة وتصميم بطاقة إلى ملفات الطلب. رفع صورة جديدة يحذف القديمة، فلا يُخزَّن مسار صورة حيّة.

**الباني لا يفرغ:** آخر تغليف وآخر تصميم بطاقة ظاهرين لا يُخفيان ولا يُحذفان (409 `last_visible`).

**التدفق** (قرار المالك 2026-12-30): `/quotes` من صفحة الدفع فقط، والسلة تتزامن من البيانات العامة (`/products` و`/builder`)، والصناديق الجاهزة منها أيضاً (Issue #165). عند الطلب ترسل الواجهة `expected_total_agorot` ورأس `Idempotency-Key`. إذا اختلف المجموع: ‏409 `price_changed` مع التسعير الجديد، والزبون يؤكد عبر النافذة المشتركة. نفس المفتاح مرتين يرجّع الطلب نفسه ولا ينشئ ثانياً.

**أثره على الفرونت:** لا ترحيل للسلة: الأسماء المحفوظة هي نفسها التي يطلبها العقد. التغيير بالعقد يُعلن قبل لمس الواجهة.

---

## 6. الطلب، الفاتورة، الحالات، الإشعار

**حقول الضيف:** اسم الطالب وهاتفه، اسم المستلم وهاتفه (**إجباريان دائماً**، ويتحقق منهما الخادم)، المنطقة، العنوان، ملاحظات اختيارية، وموعد توصيل مفضّل اختياري غير مضمون. خيار "المستلم هو أنا" بالواجهة للراحة فقط. لا بريد.

**الحالات:**

```
new → confirmed → preparing → out_for_delivery → delivered
  └──────┴────────────┴──────────────┘→ cancelled
```

للأمام خطوة خطوة، والإلغاء من أي حالة قبل التسليم. **الرجوع خطوة للخلف للـadmin فقط، مع ملاحظة إلزامية** تُسجَّل. كل انتقال يُسجَّل (من، إلى، مين، متى، ملاحظة). انتقال غير مسموح: ‏409، وبلا ملاحظة عند الرجوع: ‏422، وrole غير مسموح: ‏403.

**الفاتورة:** تُبنى في اللوحة من اللقطات المخزنة فقط: رقم الطلب والتاريخ، اسم المنصة، بيانات الطالب والمستلم والمنطقة والموعد المفضّل، كل سطر بمحتوياته وسعره، نص البطاقة، المجموع والتوصيل والإجمالي، "الدفع عند الاستلام"، وسجل الحالات. طباعة بـ CSS ‏print. رقم الطلب `AURA-2026-000123` (انظر 1.4 لطريقة التوليد).

**الإشعار** (المرحلة 9، اعتمده المالك 2027-01-02):

1. **الواجهة:** `OrderNotifier::send(OrderMessage)`، والسائق من `ORDER_NOTIFIER`: ‏`log` أو `telegram`. خارج الإنتاج الافتراضي `log`. بالإنتاج لا افتراضي: بدونه يصير الإشعار `failed` («غير مهيأ») فيظهر باللوحة بدل أن يبدو مرسلاً. سائق `log` لا يكتب نص الرسالة إلا بالبيئة المحلية، وغيرها يكتب رقم الطلب فقط.
2. **المحتوى:** `ORDER_NOTIFIER_DETAIL`، الافتراضي **`brief`** بلا بيانات شخصية: رقم الطلب، التاريخ (Asia/Hebron)، الإجمالي، عدد الأسطر، اسم المنطقة، رابط الطلب باللوحة. **`full`** (أسماء وهواتف وعناوين وبطاقات) خيار **لا يُفعَّل قبل مراجعة المالك**، لأنه ينقل بيانات الزبائن لخادم طرف ثالث. أي قيمة أخرى = `brief`. الملاحظات الداخلية لا تُرسل أبداً.
3. **الحفظ:** سطر `pending` بـ`order_notifications` يُكتب داخل transaction الطلب، والـjob يُرسل بعد الـcommit ويحمل رقم السطر فقط. أمر مجدول كل 5 دقائق يعيد إرسال المعلّق القديم. الاستجابة لا تنتظر الإرسال.
4. **المحاولات:** 5، بتباعد 30 ثانية ثم دقيقتين ثم 10 ثم 30 دقيقة، و`retry_after` من Telegram يُحترم. الرفض الدائم (توكن أو محادثة خاطئة) والإعداد الناقص `failed` فوراً.
5. **لا يُخزَّن ولا يُسجَّل نص خطأ خام أبداً** (رابط Telegram يحوي التوكن): يُخزَّن رمز قصير فقط، واللوحة تعرض ترجمته.
6. **إعادة الإرسال:** سطر جديد (السجل يبقى)، للمدير والموظف، 409 `notification_pending` إن كان هناك معلّق، وحد 5 مرات لكل طلب في 10 دقائق، وتُسجَّل بالتدقيق. `notification_status` حالة آخر سطر (`null` للطلبات الأقدم)، وقائمة الطلبات تفلتر `notification=failed`.
7. **النص صرف:** بلا `parse_mode` ومعاينة الروابط مطفأة. الرسالة الطويلة (`full`) تُقسَّم على الأسطر (3500 محرف للجزء) ويُحفظ عدد المرسل منها، فلا تتكرر الأجزاء بإعادة المحاولة. تحييد محارف تنسيق واتساب يخص سائق واتساب حين يُبنى.
8. **أوامر:** `notify:test` رسالة تجربة، و`notify:telegram-chats` يطبع أرقام المحادثات بالتوكن الموجود بالإعداد (فلا يُكتب التوكن بمتصفح ولا بسطر أوامر).
9. **واتساب لاحقاً (#90):** سائق جديد ومتغيرات بيئة، بلا migration (القناة نص) وبلا تغيير بالـjob أو اللوحة. `OrderMessage` يحمل رقم الطلب والإجمالي والرابط منفصلة لقالب معتمد (لم أتحقق من شروط واتساب).

**عرض الإشعار باللوحة (9ب):**
- القائمة: عمود «الإشعار» (أُرسل، قيد الإرسال، فشل، «-» للطلبات الأقدم) وفلتر بحالة آخر إشعار، منها «فشل».
- التفاصيل: بطاقة «إشعار المالك» بكل المحاولات (الأحدث أولاً)، و«إعادة الإرسال» بتأكيد في الديالوغ الموحد، للمدير والموظف، ومعطّلة ما دام الأخير قيد الإرسال.
- قناة `log` تظهر «سجل السيرفر (لم يصل لأحد)» حتى لا يُظن أنه وصل.
- قيد الإرسال أكثر من 10 دقائق: تنبيه في التفاصيل بالتحقق من `queue` و`scheduler`. وما دام حديثاً تُعاد قراءة الطلب كل 3 ثوانٍ لدقيقتين.

---

## 7. لوحة التحكم

### 7.1 الـendpoints

كلها تحت `/api/v1/admin`، وتتطلب `auth:sanctum` + ability + Policy. العقد الكامل في `openapi.yaml`.

**النمط القياسي** لكل كيان قابل للإنشاء:

| العملية | المسار |
|---|---|
| قائمة (page, per_page, search, فلاتر) | GET `/{entity}` |
| عرض | GET `/{entity}/{id}` |
| إنشاء | POST `/{entity}` |
| تعديل | PUT `/{entity}/{id}` (مع `updated_at`، وإذا تغيّر من غيرك: 409) |
| حذف | DELETE `/{entity}/{id}` |
| إظهار/إخفاء | PATCH `/{entity}/{id}/visibility` |
| ترتيب | PUT `/{entity}/reorder` بقائمة كل المعرّفات |
| رفع/حذف صورة | POST `/{entity}/{id}/media/{collection}` و DELETE `/media/{id}` |

| الكيان | العمليات | الدور |
|---|---|---|
| products | كلها + ترتيب صور المعرض + `PUT /products/featured` (3 بالضبط) | admin؛ staff: قراءة وتبديل التوفر |
| occasions، box-items، packagings، card-styles | كلها | admin |
| card-notes، menu-links، contact-topics، delivery-areas | كلها | admin |
| hero-scenes | قائمة، عرض، تعديل، ترتيب، صور. **لا إنشاء ولا حذف** | admin |
| pages | قائمة، عرض، تعديل، صورة | admin |
| sections | قائمة، عرض، تعديل، إظهار، ترتيب (ضمن الصفحة)، صور | admin |
| sections/{id}/items | كلها ضمن حدود العدد | admin |
| settings | GET وPUT + صور الهوية | admin |
| orders | قائمة، عرض، تغيير حالة (الرجوع للخلف admin فقط)، إعادة إرسال الإشعار. **لا إنشاء ولا حذف** | admin وstaff |
| contact-messages | قائمة، عرض، تغيير حالة، حذف | admin وstaff (الحذف admin) |
| users | قائمة، إنشاء، تعديل، تعطيل | admin |
| audit-logs | قائمة فقط | admin |
| auth | login، logout، me، تغيير كلمة المرور | الكل |

### 7.2 بدون أي أثر على الموقع العام

- كل الكود في `frontend/src/admin/`، ويدخل من سطر واحد: مسار `/admin/*` بتحميل كسول، خارج `/:lang` (بدون ستارة ولا هيدر الموقع).
- **قاعدة ESLint:** ممنوع استيراد `src/admin` من خارجه، عدا ذلك السطر.
- **فحص بالـCI** (توسيع `size-budget.mjs`): ‏`index.html` لا يشير لأي chunk إداري، ولا يظهر أي ملف من `src/admin` في chunks العامة (من manifest البناء).
- **CSS:** ‏Tailwind v4 يولّد من كل الملفات التي يمسحها، فلو تُرك كما هو ستدخل أصناف اللوحة في CSS العام. الحل: ‏`@source not "./admin"` في `index.css`، وملف `admin/admin.css` مستقل يُستورد داخل chunk الإدارة.
- **الترجمة:** اللوحة **عربية فقط** (قرار المالك). نصوصها معزولة في `admin/i18n`، لا تُضاف لقواميس الموقع.
- المكتبات الخاصة بالإدارة (السحب مثلاً) تُستورد من `src/admin` فقط. ميزانية مقترحة للإدارة: ‏300kB ‏JS ‏gzip.
- المشترك مع الموقع: عميل HTTP الأساسي، `Dialog`، ‏`format`، توكنات الثيم.

### 7.3 المكوّنات المعاد استخدامها (هيكل فقط)

```
admin/
  AdminApp        المسارات، الحماية، التخطيط (قائمة جانبية + شريط)
  auth/           صفحة الدخول، الجلسة، useCan(role)
  api/            عميل Bearer، معالجة 401/403/409/422، أنواع مولّدة من OpenAPI
  components/
    DataTable          أعمدة + بحث + فلاتر + ترقيم (كلها بالرابط) + حالات تحميل/فراغ/خطأ
    ResourceForm       react-hook-form + zod، أخطاء 422 على الحقول، تحذير قبل المغادرة
    BilingualField     ar (RTL) وen (LTR) جنباً لجنب، وعلامة على الناقص
    MoneyField         يدخل بالشيكل ويرسل أغورة
    ImageUpload        سحب وإفلات، معاينة، الأبعاد المطلوبة، تقدم الرفع
    SortableList       سحب لإعادة الترتيب، مع أزرار أعلى/أسفل للوحة المفاتيح
    VisibilityToggle   تحديث فوري مع تراجع عند الفشل
    StatusBadge، Toast، ConfirmDialog (فوق Dialog المشترك)
  resources/<entity>/  وصف: الأعمدة + الحقول + مخطط التحقق + الصلاحية
```

كل كيان جديد = ملف وصف صغير، لا شاشات من الصفر. الاستثناءات بشاشات خاصة: الطلب والفاتورة، ترتيب أقسام الرئيسية، ومحرر موضع رسالة الهيرو (معاينة حية).

### 7.4 الأمان

- **التوكن:** في `sessionStorage` (ينتهي بإغلاق التبويب، ولا يُشارك بين التبويبات). عمره 8 ساعات، ويُلغى بعد ساعة خمول (يُفحص `last_used_at`). لا يظهر في رابط ولا سجل. `logout` يلغيه بالخادم، وتغيير كلمة المرور أو التعطيل يلغي كل توكنات المستخدم. 401 يعيد للدخول.
  - البديل: الذاكرة فقط (أأمن، لكن كل تحديث صفحة يطلب الدخول). `localStorage` مرفوض.
  - أي XSS يقرأ التوكن، لذلك CSP الصارم هو خط الدفاع الأساسي.
- **ما يُخزَّن أيضاً:** لغة اللوحة وتفضيلات الجدول فقط. لا بيانات زبائن ولا طلبات في المتصفح.
- **CSP** (رؤوس من Vercel): `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; font-src 'self'; connect-src 'self' <API>; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`. يُجرَّب أولاً بوضع report-only. `<API>` هو نطاق الباك اند (الإدارة والإرسال يذهبان إليه مباشرة). لا `dangerouslySetInnerHTML`.
- **noindex:** رأس `X-Robots-Tag: noindex, nofollow` على `/admin/*`، مع meta من التطبيق. لا يُذكر المسار في robots.txt. و`Cache-Control: no-store` لكل استجابات `/api/v1/admin/*`.
- **الأدوار:** ‏ability في التوكن (`admin` أو `staff`) **و** Policy على كل مورد. إخفاء الأزرار بالواجهة للراحة فقط.
- **الدخول:** تحديد معدل، رسالة موحدة لا تكشف وجود البريد، كلمة مرور 12 خانة على الأقل. أول admin يُنشأ بأمر artisan، لا بصفحة تسجيل.
- **كلمة المرور:** المستخدم يغيّرها بنفسه (`PUT /admin/auth/password` بكلمته الحالية)، فتُلغى توكناته الأخرى وتبقى جلسته. **لا يوجد "نسيت كلمة المرور".** إعادة التعيين بيد admin آخر (`PUT /admin/users/{id}`) أو بأمر artisan، وكلاهما يلغي كل توكنات المستخدم.
- **نص الزبون:** يُعرض نصاً صرفاً بالوحة والإشعار، بلا `dangerouslySetInnerHTML` ولا Markdown ولا HTML.
- **TOTP:** يُضاف قبل الإطلاق (المرحلة 10، Issue #91)، ليس بالبداية.
- **سجل التدقيق:** الطلبات (الحالة)، الإعدادات، المستخدمون، والأسعار. للقراءة فقط من اللوحة.

---

## 8. ترتيب البناء

كل مرحلة = باك اند + شاشات إدارتها + ربط الموقع العام. أي تغيير مرئي بالموقع ينتظر معاينة المالك.

| # | المرحلة | الباك | الإدارة | الموقع العام |
|---|---|---|---|---|
| 1 | الهيكل (#72) | Laravel، Docker، MySQL، CI | - | - |
| 2 | الدخول وأساس اللوحة | auth، roles، audit | الدخول، التخطيط، فحوص الفصل | CSP |
| 3 | نشر تجريبي | استضافة الباك والفرونت حسب تقرير الخيارات (Issue #89) | - | قياس خط الأساس |
| 4 | الإعدادات والقوائم والصور (#17) | settings، media | الإعدادات، القوائم + ImageUpload، ResourceForm | الهيدر والفوتر |
| 5 | الكتالوج | occasions، products | + DataTable، SortableList | الكتالوج و`?occasion=` |
| 6 | الباني | items، packagings، cards | شاشاتها | الباني |
| 7 | الصفحات والرئيسية | pages، sections، hero، notes | شاشاتها | لقطة البناء، قياس LCP |
| 8 | الطلبات | areas، quotes، orders | المناطق، الطلبات، الفاتورة | السلة v2 وصفحة الإتمام |
| 9 | الإشعار | OrderNotifier، queue | الفاشلة وإعادة الإرسال | - |
| 10 | التواصل والإنهاء | messages (+ الحذف بعد 12 شهراً)، users، TOTP (#91) | الصندوق الوارد، المستخدمون، السجل | النموذج، SEO |

**شروط المراحل:**
- قبل 3: تقرير HTTPS للباك بدون دومين (نطاق فرعي مجاني مثل DuckDNS على Oracle، أو استضافة باك بعنوان HTTPS مجاني)، وخيارات استضافة الفرونت مع **شروط الاستخدام التجاري لكل خطة مجانية** (Vercel وCloudflare Pages وNetlify) محققة من صفحات المزودين. ‏Issue #89.
- داخل 1 (#72): فحص OpenAPI (Redocly أو Spectral) بـDocker ضمن CI الباك.
- بداية 8: حُسم (2026-12-30): العقد يستقبل الـ`slug`، وهو ثابت.
- قبل 9: تقرير مزوّدي واتساب (Issue #90).
- اعتماد 7: قياس LCP الحقيقي بعد النشر.

الـseeders تعيد إنتاج المحتوى الحالي مع كل مرحلة، فيبقى الموقع مطابقاً بعد التحويل. النسخ الاحتياطي اليومي وتجربة الاسترجاع قبل استقبال أول طلب حقيقي.

---

## 9. قرارات المالك (2026-12-21)

1. المناسبات: الخمس + راحة واسترخاء + الشركات.
2. صور المنتج المتعددة يدعمها الباك، وعرضها قرار بصري لاحق. Issue #63 أُغلق (غير مخطط).
3. عدّاد الباني بالخانات، وإزالة آخر القطع تزيل قطعاً كاملة.
4. المستلم (اسم وهاتف) إجباري دائماً مع الطالب، موعد مفضّل اختياري، بدون بريد.
5. مناطق التوصيل: بذور تجريبية، والحقيقية من اللوحة.
6. واتساب للمالك فقط، وتقرير المزوّدين قبل مرحلة الإشعار.
7. صلاحيات staff كما في 7.1.
8. الجلسة 8 ساعات + ساعة خمول. TOTP قبل الإطلاق.
9. لا دومين: نطاقات الاستضافة المجانية، بدون rewrite، والعناوين كلها بيئة.
10. اللوحة عربية فقط.
11. فقرات "عن أورا": 1..6.
12. رجوع حالة الطلب: admin فقط مع ملاحظة إلزامية.
13. الاحتفاظ: الطلبات للمحاسبة، رسائل التواصل 12 شهراً. النصوص القانونية يراجعها المالك مع جهة مختصة.
14. قاعدة "لا commit ولا PR لتغيير مرئي قبل اعتمدت" أُضيفت لـ`CLAUDE.md`.
15. (2026-12-22، #89) المشروع معرض أعمال شخصي غير تجاري: الفرونت على Vercel Hobby، والباك على Oracle Always Free مع DuckDNS وLet's Encrypt DNS-01. لو صار متجراً حقيقياً يُعاد هذا القرار.
16. (2026-12-22) بالنسخة التجريبية: OrderNotifier بتنفيذ مجاني (سجل أو Telegram) ومزوّد واتساب مؤجل (#90)، وTOTP مؤجل (#91)، والنصوص القانونية تجريبية.

## 10. ما لم أتحقق منه

- توافق حزم spatie مع Laravel 13: تحققت منه بتثبيت فعلي بـ#72 (PHP 8.4، والحزم بالقفل `composer.lock`).
- شروط الاستخدام التجاري وحدود الخطط المجانية للاستضافة، وخيارات HTTPS للباك بدون دومين (تقرير #89).
- مزوّدو واتساب (تقرير #90).
- أن `style-src 'self'` يكفي الموقع الحالي (يُجرَّب بـ report-only).
- `openapi.yaml` مسودة: أنه YAML سليم وكل `$ref` موجود فقط. مدقق OpenAPI يدخل CI في #72.
- هل مصدر صورة الهيرو البعيد (نطاق الباك) يضر LCP: يُقاس في المرحلة 7.
