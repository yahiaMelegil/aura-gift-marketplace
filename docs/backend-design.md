# تصميم الباك اند ولوحة التحكم (المرحلة 0)

**الحالة: مسودة للمراجعة.** ما فيها كود. ما بيبدأ إعداد Laravel (Issue #72) قبل ما يكتب المالك "اعتمدت التصميم".

المرجع: `CLAUDE.md`، `backend/CLAUDE.md`، القرارات الاثنا عشر، وجرد المحتوى المحلي.
العقد: [`backend/docs/openapi.yaml`](../backend/docs/openapi.yaml). عند أي اختلاف بين الملفين، العقد هو الأدق بأسماء الحقول.

## 0. الصورة العامة

```
المتصفح ── Vercel (SPA: الموقع العام + /admin ككود منفصل)
              │  /api/v1/*  و /media/*
              ▼
         Oracle: Laravel (API) ─ MySQL ─ worker (queue) ─ الملفات
```

- اللوحة React داخل الـSPA. الباك اند API فقط، بدون أي صفحات من الخادم.
- الزبون ضيف. المصادقة للإدارة فقط (Sanctum Bearer).
- المال أعداد صحيحة بالأغورة. اسم الحقل ينتهي بـ `_agorot` بالقاعدة وبالـAPI، فما في التباس.
- النصوص المحررة JSON بمفتاحين `{ar, en}`. الـAPI العام يرجّع اللغتين معاً: تبديل اللغة بدون طلب جديد، ونسخة كاش واحدة لكل رابط.
- الإصدارات: Laravel 13 (PHP 8.3 أو أحدث) حسب البحث بتاريخ 2026-12-20. توافق `spatie/laravel-medialibrary` و`spatie/laravel-translatable` معه **لم أتحقق منه** ويُفحص أول خطوة في #72.

---

## 1. قاعدة البيانات

`T` = عمود JSON ثنائي اللغة. كل جدول فيه `id` (bigint) و`created_at` و`updated_at`. `SD` = حذف ناعم (`deleted_at`).
`vis` = `is_visible bool default true`. `sort` = `sort_order smallint unsigned default 0`.

### 1.1 المستخدمون والنظام

| الجدول | الأعمدة | فهارس |
|---|---|---|
| `users` (الإدارة فقط) | name varchar(120)، email varchar(190)، password، role enum(admin, staff)، is_active bool، last_login_at | unique(email) |
| `personal_access_tokens` | جدول Sanctum كما هو، مع `expires_at` | unique(token) |
| `settings` | key varchar(80)، value JSON، is_public bool | unique(key) |
| `media` | جدول medialibrary (model_type، model_id، collection_name، file_name، mime_type، size، custom_properties: width، height، alt `T`، order_column) | (model_type, model_id, collection_name) |
| `audit_logs` | user_id FK null، action varchar(40)، subject_type، subject_id، changes JSON (قبل/بعد)، ip varchar(45)، created_at | (subject_type, subject_id)، (user_id, created_at) |

مفاتيح `settings`: `platform_name` `T`، `phone`، `email`، `instagram`، `whatsapp`، `free_delivery_threshold_agorot` (50000)، `default_delivery_fee_agorot` (2500، تعبئة أولية للمناطق الجديدة)، `footer_lead` `T`، `content_version`. صور اللوغو والرمز مربوطة بصف `brand` من الجدول نفسه.

### 1.2 الكتالوج والباني

| الجدول | الأعمدة | فهارس وعلاقات |
|---|---|---|
| `occasions` SD | slug varchar(60)، name `T`، vis، sort | unique(slug)، (vis, sort) |
| `products` SD | slug، name `T`، description `T`، price_agorot int unsigned، badge `T` null، brand `T` null، contents JSON null (قائمة `{ar,en}` مرتبة)، is_available bool، featured_position tinyint null (1..3)، vis، sort | unique(slug)، unique(featured_position)، (vis, sort). صور متعددة: collection `gallery` بترتيب |
| `occasion_product` | occasion_id FK، product_id FK | PK(occasion_id, product_id)، (product_id) |
| `box_items` SD | slug، name `T`، kind `T` null، price_agorot، slots tinyint unsigned default 1، is_available، vis، sort | unique(slug)، (vis, sort). صورة `image` |
| `packagings` SD | slug، name `T`، description `T`، price_agorot، capacity tinyint unsigned، vis، sort | unique(slug). صورة `image` |
| `card_styles` SD | slug، name `T`، price_agorot، bg_color char(7)، ink_color char(7)، text_area JSON (top/right/bottom/left بالنسبة المئوية)، vis، sort | unique(slug). صورتان `paper` و`preview` |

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

**سجل الأقسام في الكود:** لكل `sections.key` تعريف ثابت بالباك اند يحدد الحقول المسموحة والحد الأدنى والأقصى للعناصر:

| القسم | العناصر |
|---|---|
| home: hero | نص القسم + تعليقان جانبيان (2 بالضبط). المشاهد من `hero_scenes` (3) |
| home: marquee | 1..8 |
| home: steps | 3 بالضبط (الرسم مبني عليها) |
| home: featured | المنتجات من `featured_position` (3 بالضبط) |
| home: notes، atelier، occasions، type_band، brand | بدون عناصر |
| about: story | فقرات في `body` (سؤال 11) |
| about: values | 3 بالضبط |

اللوحة لا تنشئ ولا تحذف أقساماً. تغيّر المحتوى والترتيب (الرئيسية) والإظهار.

### 1.4 الطلبات

| الجدول | الأعمدة | فهارس وعلاقات |
|---|---|---|
| `delivery_areas` SD | name `T`، fee_agorot، is_active، sort | (is_active, sort) |
| `orders` | number varchar(20)، idempotency_key char(36)، status enum، customer_name، phone varchar(30)، area_id FK، area_name `T` (لقطة)، address varchar(500)، notes varchar(500) null، lang char(2)، subtotal_agorot، delivery_fee_agorot، total_agorot، payment_method enum(cod) | unique(number)، unique(idempotency_key)، (status, created_at)، (phone) |
| `order_lines` | order_id FK، type enum(product, custom_box)، product_id FK null، packaging_id FK null، card_style_id FK null، name `T`، unit_price_agorot، qty tinyint، line_total_agorot، snapshot JSON (التغليف والبطاقة بأسعارهما وصورة مصغّرة)، card_to، card_from، card_message | (order_id) |
| `order_line_items` | order_line_id FK، box_item_id FK null، name `T`، unit_price_agorot، slots، qty | (order_line_id) |
| `order_status_history` | order_id FK، from_status null، to_status، user_id FK null، note null، created_at | (order_id, created_at) |
| `order_notifications` | order_id FK، channel enum(whatsapp)، status enum(pending, sent, failed)، attempts، error text null، provider_message_id null، sent_at null | (status)، (order_id) |

وجداول Laravel: `jobs`، `failed_jobs`، `cache`. **المجموع: 25 جدولاً للتطبيق.**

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

---

## 3. الـAPI العام

| الطريقة والمسار | الوظيفة | الكاش |
|---|---|---|
| GET `/api/v1/site` | الإعدادات العامة، الهوية، القوائم، عناوين الصفحات، وصف الفوتر (Issue #17 يصير `/api/v1/settings` ضمنها وكمسار مستقل) | عام |
| GET `/api/v1/settings` | التواصل وحد التوصيل | عام |
| GET `/api/v1/home` | أقسام الرئيسية بترتيبها، المشاهد، المختارات، المناسبات، رسائل البطاقات | عام |
| GET `/api/v1/products?occasion=` | المنتجات الظاهرة | عام |
| GET `/api/v1/occasions` | المناسبات مع عدد المنتجات | عام |
| GET `/api/v1/builder` | التغليف، القطع، تصاميم البطاقة | عام |
| GET `/api/v1/pages/{key}` | محتوى صفحة | عام |
| GET `/api/v1/delivery-areas` | المناطق الفعالة وأسعارها | عام |
| GET `/api/v1/contact-topics` | مواضيع النموذج | عام |
| POST `/api/v1/quotes` | تسعير السلة على الخادم | لا |
| POST `/api/v1/orders` | طلب ضيف، دفع عند الاستلام | لا |
| POST `/api/v1/contact-messages` | رسالة تواصل | لا |

**شكل الخطأ** (كل الـAPI): `{ "message": "...", "code": "capacity_mismatch", "errors": { "lines.0.items": ["..."] } }` بلغة `Accept-Language`.

**تحديد المعدل** (قيم أولية لكل IP): quotes ‏30 بالدقيقة، orders ‏5 كل 10 دقائق، contact ‏3 كل 10 دقائق، login ‏5 بالدقيقة لكل (بريد + IP). مع حقل مصيدة (honeypot) بالنموذجين.

---

## 4. الكاش وأداء الرئيسية (LCP الموبايل)

الوضع اليوم: نص الهيرو وصورته داخل الحزمة، وLCP الموبايل المقاس حوالي 8.1s. أي طلب يسبق رسم الهيرو سيزيده.

**القاعدة: أول رسم للرئيسية لا ينتظر الـAPI أبداً.**

1. **لقطة وقت البناء:** خطوة البناء تجلب `/site` و`/home` وتحقنهما في `index.html` داخل `<script type="application/json">` (بيانات لا تُنفَّذ، فلا تتعارض مع CSP). React Query يبدأ منها.
2. **preload من اللقطة:** رابط preload لصورة المشهد الأول (720 للموبايل) يُكتب بالبناء، مثل الخط اليوم.
3. **تحديث بالخلفية:** بعد الرسم يعاد التحقق بـ ETag. إذا تغيّر المحتوى، **لا يُبدَّل الهيرو المعروض**؛ يُطبَّق عند التنقل التالي (يمنع القفزة وإعادة حساب LCP).
4. **النشر:** أي تعديل محتوى يزيد `content_version`، ويطلب إعادة بناء الواجهة (deploy hook) مع تجميع التعديلات لدقيقتين. اللقطة تتأخر دقائق، والتحديث بالخلفية يغطي الفرق.
5. **إذا الـAPI واقع وقت البناء:** تُستخدم آخر لقطة محفوظة (البداية: محتوى الـseeders)، ويظهر تحذير بالبناء.
6. **رؤوس HTTP:** ‏`ETag` مبني على `content_version`، و`Cache-Control: public, max-age=60, stale-while-revalidate=600`.
7. **نفس الأصل للقراءة:** طلبات GET العامة و`/media/*` تمرّ عبر Vercel rewrite إلى Oracle (بدون اتصال بنطاق ثانٍ). أما الإرسال (quotes، orders، contact) وكل `/api/v1/admin/*` فيذهب مباشرة لنطاق الـAPI مع CORS، حتى يرى تحديد المعدل IP الزبون الحقيقي. سؤال 9.
8. **الصور:** أسماء فيها بصمة و`Cache-Control: immutable`.

**ميزانيات مقترحة تُفحص بالـCI:** لقطة `/home` + `/site` ≤ 12kB ‏gzip، وميزانية JS/CSS الحالية كما هي (150 و40kB).

**لم أتحقق:** سلوك كاش Vercel مع الـrewrites وحدود خطته. يُقاس LCP قبل وبعد على نشر حقيقي قبل اعتماد المرحلة.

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

الرفع: WebP/PNG/JPEG فقط، حتى 8MB، مع حد أدنى للأبعاد لكل خانة، وإعادة ترميز وإزالة EXIF. **SVG مرفوض** بالإطلاق (أبسط من تنظيفه، وقرار 8 يسمح بذلك). الرمز يُرفع نسختين (فاتحة وغامقة).

---

## 5. المنتج الجاهز، الباني، السعة، التسعير

**المنتج الجاهز:** بدون صفحة تفاصيل. `is_visible` يخفيه، و`is_available=false` يعرضه "غير متوفر" ويمنع طلبه. المحتويات اختيارية. عدة صور بالترتيب، والأولى هي صورة البطاقة (سؤال 2).

**الباني:** التغليف له `capacity` بالخانات. كل قطعة لها `slots` (حالياً 1).

> شرط الصحة: ‏`Σ (slots × qty) = capacity` بالضبط.

الواجهة تطبقه للمستخدم، والخادم يفرضه. مع `slots > 1` لاحقاً: رسالة "باقي N" تصير بالخانات، و"إزالة آخر القطع" تزيل قطعاً كاملة حتى تتسع ثم تطلب إكمال الباقي (سؤال 3).

**التسعير (الخادم فقط):**

1. يقبل من العميل معرّفات وكميات ونصوص البطاقة فقط، ولا يقبل أي سعر.
2. كل معرّف يجب أن يكون ظاهراً ومتوفراً، وإلا 422 مع تحديد السطر.
3. صندوق مخصص: `التغليف + Σ(سعر القطعة × الكمية) + سعر البطاقة`، بعد فحص السعة.
4. الحدود: ‏qty ‏1..99، حتى 30 سطراً، الأسماء ≤ 40، الرسالة ≤ 240.
5. `subtotal = Σ(unit × qty)`.
6. التوصيل: 0 إذا `subtotal ≥ free_delivery_threshold`، وإلا سعر المنطقة. بدون منطقة بعد: يرجع `delivery_fee_agorot: null`.
7. `total = subtotal + delivery`.

**التدفق:** السلة تطلب `/quotes` وتعرض أرقام الخادم. عند الطلب ترسل الواجهة `expected_total_agorot` ورأس `Idempotency-Key`. إذا اختلف المجموع: ‏409 `price_changed` مع التسعير الجديد، والزبون يؤكد عبر النافذة المشتركة. نفس المفتاح مرتين يرجّع الطلب نفسه ولا ينشئ ثانياً.

**أثره على الفرونت:** السلة والمسودة تخزّنان المعرّفات فقط (`aura.cart.v2`)، مع ترحيل من v1 أو تنبيه واضح. التغيير بالعقد يُعلن قبل لمس الواجهة.

---

## 6. الطلب، الفاتورة، الحالات، الإشعار

**حقول الضيف (اقتراح):** الاسم، الهاتف، المنطقة، العنوان، ملاحظات اختيارية. (سؤال 4: مستلم غير الطالب؟)

**الحالات:**

```
new → confirmed → preparing → out_for_delivery → delivered
  └──────┴────────────┴──────────────┘→ cancelled
```

للأمام فقط، والإلغاء من أي حالة قبل التسليم. كل انتقال يُسجَّل (من، إلى، مين، متى، ملاحظة). انتقال غير مسموح: ‏409.

**الفاتورة:** تُبنى في اللوحة من اللقطات المخزنة فقط: رقم الطلب والتاريخ، اسم المنصة، بيانات الزبون والمنطقة، كل سطر بمحتوياته وسعره، نص البطاقة، المجموع والتوصيل والإجمالي، "الدفع عند الاستلام"، وسجل الحالات. طباعة بـ CSS ‏print. رقم الطلب `AURA-2026-000123`.

**الإشعار:**

1. الطلب يُحفظ داخل transaction، وبعد الـcommit يُنشأ `order_notifications` بحالة pending ويُرسل job.
2. الاستجابة لا تنتظر الإرسال أبداً.
3. الـjob يستدعي واجهة `OrderNotifier`، حتى 5 محاولات بتباعد متزايد، ثم `failed` مع الخطأ.
4. اللوحة تعرض الفاشلة مع "إعادة إرسال".
5. بالتطوير: تنفيذ وهمي يكتب في السجل.
6. **المزوّد غير محدد.** الخياران للمقارنة: WhatsApp Business Cloud API الرسمي، أو وسيط خارجي. الشروط والسعر والتوفر في منطقتنا **لم أتحقق منها**، وأرفع تقريراً بها قبل مرحلة الإشعار.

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
| sections | قائمة، عرض، تعديل، إظهار، ترتيب (الرئيسية) | admin |
| sections/{id}/items | كلها ضمن حدود العدد | admin |
| settings | GET وPUT + صور الهوية | admin |
| orders | قائمة، عرض، تغيير حالة، إعادة إرسال الإشعار. **لا إنشاء ولا حذف** | admin وstaff |
| contact-messages | قائمة، عرض، تغيير حالة، حذف | admin وstaff (الحذف admin) |
| users | قائمة، إنشاء، تعديل، تعطيل | admin |
| audit-logs | قائمة فقط | admin |
| auth | login، logout، me | الكل |

### 7.2 بدون أي أثر على الموقع العام

- كل الكود في `frontend/src/admin/`، ويدخل من سطر واحد: مسار `/admin/*` بتحميل كسول، خارج `/:lang` (بدون ستارة ولا هيدر الموقع).
- **قاعدة ESLint:** ممنوع استيراد `src/admin` من خارجه، عدا ذلك السطر.
- **فحص بالـCI** (توسيع `size-budget.mjs`): ‏`index.html` لا يشير لأي chunk إداري، ولا يظهر أي ملف من `src/admin` في chunks العامة (من manifest البناء).
- **CSS:** ‏Tailwind v4 يولّد من كل الملفات التي يمسحها، فلو تُرك كما هو ستدخل أصناف اللوحة في CSS العام. الحل: ‏`@source not "./admin"` في `index.css`، وملف `admin/admin.css` مستقل يُستورد داخل chunk الإدارة.
- **الترجمة:** نصوص اللوحة في `admin/i18n`، لا تُضاف لقواميس الموقع.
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
- **سجل التدقيق:** الطلبات (الحالة)، الإعدادات، المستخدمون، والأسعار. للقراءة فقط من اللوحة.

---

## 8. ترتيب البناء

كل مرحلة = باك اند + شاشات إدارتها + ربط الموقع العام. أي تغيير مرئي بالموقع ينتظر معاينة المالك.

| # | المرحلة | الباك | الإدارة | الموقع العام |
|---|---|---|---|---|
| 1 | الهيكل (#72) | Laravel، Docker، MySQL، CI | - | - |
| 2 | الدخول وأساس اللوحة | auth، roles، audit | الدخول، التخطيط، فحوص الفصل | CSP |
| 3 | نشر تجريبي | Oracle + Vercel | - | قياس خط الأساس |
| 4 | الإعدادات والقوائم والصور (#17) | settings، media | الإعدادات، القوائم + ImageUpload، ResourceForm | الهيدر والفوتر |
| 5 | الكتالوج | occasions، products | + DataTable، SortableList | الكتالوج و`?occasion=` |
| 6 | الباني | items، packagings، cards | شاشاتها | الباني |
| 7 | الصفحات والرئيسية | pages، sections، hero، notes | شاشاتها | لقطة البناء، قياس LCP |
| 8 | الطلبات | areas، quotes، orders | المناطق، الطلبات، الفاتورة | السلة v2 وصفحة الإتمام |
| 9 | الإشعار | OrderNotifier، queue | الفاشلة وإعادة الإرسال | - |
| 10 | التواصل والإنهاء | messages، users | الصندوق الوارد، المستخدمون، السجل | النموذج، SEO |

الـseeders تعيد إنتاج المحتوى الحالي مع كل مرحلة، فيبقى الموقع مطابقاً بعد التحويل. النسخ الاحتياطي اليومي وتجربة الاسترجاع قبل استقبال أول طلب حقيقي.

---

## 9. أسئلة للمالك

1. **المناسبات الأولية:** اليوم فئات الكتالوج (احتفال، شكر، راحة، الشركات) غير مناسبات الرئيسية (عيد ميلاد، مولود، تخرج، رمضان والعيد، شكر). بعد التوحيد شو القائمة، وأي منتج لأي مناسبة؟ اقتراحي: المناسبات الخمس + "راحة" و"الشركات".
2. **صور المنتج المتعددة** بدون صفحة تفاصيل: وين تظهر؟ (تبديل على البطاقة، أو عارض صور). ومعها: Issue #63 (صفحة تفاصيل) يتعارض مع قرار 5، أسكّره؟
3. **`slots` أكبر من 1** لاحقاً: العداد بالخانات ولا بالقطع؟
4. **الطلب:** هل المستلم ممكن يكون غير الطالب (اسم وهاتف ثانيين)؟ بريد اختياري؟ تاريخ أو وقت توصيل مطلوب؟
5. **مناطق التوصيل:** شو المناطق وأسعارها؟
6. **واتساب:** لمين الإشعار (إنت فقط، ولا الزبون كمان)؟ وفي ميزانية شهرية؟
7. **دور staff:** صلاحياته المقترحة (طلبات، رسائل، توفر المنتجات) مناسبة؟
8. **أمان الدخول:** عمر الجلسة 8 ساعات مناسب؟ بدك تحقق بخطوتين (TOTP) من البداية؟
9. **تمرير `/api` و`/media` عبر Vercel** وإعادة البناء التلقائي عند تعديل المحتوى: موافق؟ وشو الدومينات؟
10. **لغة اللوحة:** عربي فقط ولا اللغتين؟
11. **فقرات "عن أورا":** ثابتة 3 ولا عدد حر (1..6)؟
12. **رجوع حالة الطلب** خطوة للخلف (تصحيح خطأ): مسموح للـadmin؟
13. **الاحتفاظ ببيانات الزبائن:** لأي مدة؟ ومين بيكتب نص الخصوصية والشروط والإرجاع؟
14. **قاعدة المعاينة:** `backend/CLAUDE.md` بيشير لـ"visual-approval rule" بالملف الرئيسي وهي مش مكتوبة فيه. أضيفها ("لا commit ولا PR لتغيير مرئي قبل "اعتمدت"")؟

## 10. ما لم أتحقق منه

- توافق حزم spatie مع Laravel 13، وإصدارات الحزم الدقيقة.
- كاش Vercel مع الـrewrites، وموارد Oracle المتاحة.
- مزوّدو واتساب: الشروط والسعر والتوفر.
- أن `style-src 'self'` يكفي الموقع الحالي (يُجرَّب بـ report-only).
- `openapi.yaml` مسودة: فحصت أنه YAML سليم وأن كل `$ref` موجود، ولم أشغّل عليه مدقق OpenAPI.
