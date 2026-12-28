# زلمة درفت ١٢

أضفنا مرسيدس 190E وE50 وC63 وS600 وتويوتا شاص J79. لكل سيارة وزنية مختلفة وكاميرا داخلية. صوت الـS600 محاكاة مؤقتة لمحرك M120 V12، وباقي الإضافات تستخدم عيّنات معدّلة من مكتبة اللعبة. رسمة الشاص مستوحاة من الصورة المرجعية.

الهاند بريك فوق البنزين مباشرة. بتقدر تجمع البنزين واللف والهاند بريك والنيترو مع بعض إذا جهازك بدعم أربع لمسات. فرامل الرجوع بتفصل النيترو. رفع إصبع واحد ما بيلغي ضغط باقي الأصابع.

افتح «زلمة درفت 12.html» في متصفّح يدعم JavaScript. اللعبة بالعرض. على الهاتف العمودي لف الجهاز أو استخدم زر «اقلب الشاشة» من قائمة التوقف. جرّب النسخة التي تعمل على خادم ويب إذا كان عارض الملفات في الهاتف لا يشغّل HTML.

من زر الكراج اختَر سيارة واسحب لتدويرها. تبدأ اللعبة كل مرّة بجودة منخفضة، ويمكن تغييرها أثناء اللعب دون ضياع النقاط. تبديل السيارة يعيد الجولة. على الأجهزة التي لا توفّر WebGL 2 تستخدم اللعبة وضع توافق ثنائي الأبعاد بصور ملتقطة من نفس المجسّمات، بمؤثّرات أقل. تختلف دقة الرسم وفق جودة العرض وأداء الجهاز.

زر التوقيف يفتح المراحل وست خرائط متاحة فورًا للجولة الحرّة. الحلبات مستوحاة من مناطق الأردن وليست مسارات جغرافية دقيقة. على الكمبيوتر استخدم الأسهم أو WASD، والمسافة للهاند بريك، وC للكاميرا وR للعودة إلى الطريق وM للصوت وEsc للتوقّف. على الموبايل استخدم البنزين الأصفر واضغط الزر الدائري للهاند بريك مع اللف. النقاط تتطلب الانزلاق باتجاه المسار. انحراف السيارة عن المسار والارتطام بالحاجز يقطع السلسلة.

| الحلبة | المطلوب | الوقت بالثواني |
| --- | --- | --- |
| تلال عمّان | 850 نقطة | 34 |
| كورنيش العقبة | 9 بوابات | 38 |
| أعمدة جرش | سلسلة درفت من 5 ثوانٍ | 33 |
| طريق البحر الميت | 950 مترًا | 43 |
| وادي رم | 1800 نقطة و8 بوابات | 52 |
| قلعة الكرك | 2200 نقطة و10 بوابات | 58 |

لوحة المتصدرين تظهر عند تشغيل الحزمة في بيئة سناب الداعمة لها. تُجمع أفضل نتائج المراحل المكتملة، ولا تدخل الجولة الحرة في النتيجة. يحتفظ الإصدار بمفاتيح حفظ البطولة السابقة. لم تُنشر هذه النسخة من المشروع على سناب.

## النيترو والقفز

اضغط مطولًا على زر النيترو الأزرق فوق الدواسات، أو اضغط N أو Shift على الكمبيوتر. النيترو يعطي دفعة للأمام حتى من السكون. مخزونه الكامل يكفي لثلاث ثوانٍ من الدفع، ثم يحتاج لفترة تهدئة قصيرة. ارفع إصبعك ليُشحن تلقائيًا، أو نفّذ درفت لشحنه بشكل أسرع. عند السرعة العالية يتموّه طرفا الصورة ويزداد التأثير أثناء استخدام النيترو. إعداد تقليل الحركة في الجهاز يعطّل التمويه.

جرّب وادي رم في جولة حرّة. ادعس النيترو قبل القمّة، ووجّه السيارة قبل الإقلاع. تتغيّر القفزة حسب سرعة اقتراب السيارة وميل الأرض. في الهواء تستمر السيارة في اتجاهها دون دفع من العجلات أو نقاط درفت، ويعود التحكم عند ملامسة الرمل. ينتج الهبوط دفعة غبار وانضغاطًا في نظام التعليق حسب شدّة الاصطدام.

في وادي رم تتحدد لحظة الإقلاع من زوال قوى التلامس مع الرمل. يحسب النظام حركة الهيكل الرأسية ودورانه للأمام وللجانبين، وحركة كل عجلة مع نابض ومخمّد وحدود للمشوار. يراعي تماس أسفل الصدام مع الرمل عند الهبوط الحاد. إذا انقلبت السيارة عند ملامسة الأرض تعود تلقائيًا للحلبة. يختلف تماسك الرمل عن الأسفلت، لذلك يقتصر دفع النيترو على ما تسمح به العجلات الملامسة للرمل.

تعمل فيزياء وادي رم بخطوة زمنية ثابتة مقدارها ١/١٢٠ ثانية، ويحسب التعليق ثلاث خطوات فرعية في كل خطوة. التسارع الرأسي لمركز كتلة المركبة بالكامل في الهواء يساوي ٩٫٨١ م/ث² للأسفل. يحتفظ الهيكل بحركته الزاوية، وتتبادل العجلات والهيكل قوى داخلية. النموذج مبسّط. قيم الكتل والتخميد والتماسك تقديرية للّعب، وحركة الدرفت الأفقية مبسطة. لا يحاكي النموذج تشوّه الهيكل أو حبيبات الرمل منفردة.

## الرمل والحواجز

وادي رم حلبة رملية فيها طلعات ونزلات، وفي العقبة والبحر الميت يظل الطريق معبّدًا وتوجد رمال على جانبيه. على الرمل تقلّ سرعة الاستجابة ويزداد الانزلاق، والهايلكس تتأثر بالرمل بدرجة أقل. اختر حلبة من قائمة الجولة الحرّة لتجربتها مباشرة.

في الجولة الحرّة تقدر تطلع وتدخل من فتحات السياج أو تكسره من الجهتين، وتتجوّل في وسط الحلبة دون عدّ تنازلي. اختيار «ساحة عمّان» يبدأ في وسط دائرتين متصلتين للدرفت. تظل المباني خلف سور ثابت، وتبقى حلبة البطولة على المسار الخارجي. تحاكي الواجهات انعكاس الأفق وإضاءة الغرف من الخارج. في عمّان انتبه للعلامات البرتقالية حول المنحدرات. للرجوع بسرعة استخدم زر «رجّع السيارة» في قائمة التوقف.

في مراحل البطولة، إذا تجاوزت سرعة الاصطدام العمودية على السياج 7.6 متر في الثانية تنكسر أجزاء منه. الضربة المائلة الخفيفة تردّ السيارة. بعد الكسر عندك ست ثوانٍ للعودة من الفتحة أو كسر جزء آخر من الخارج بسرعة منخفضة أو إرجاع السيارة من قائمة التوقف. السقوط في المياه من جهة الشاطئ أو من الحافة في عمّان ينهي الجولة حتى في اللعب الحرّ. تعود الحواجز عند إعادة الجولة، ولا تُضاف نقاط الخسارة إلى البطولة.

خرائط ارتفاع الرمل واتجاهات السطح والخشونة مولّدة محليًا. تظهر آثار العجلات في خريطة انضغاط ديناميكية ويُحاكى تشتت الضوء داخل الرمل بتقريب لوني مع ظلال تماس ناعمة. يتحرّك الماء بموجات إجرائية وانعكاسات ورغوة ساحلية. تُستخدم إضاءة بيئية مولّدة عالية النطاق الديناميكي في الجودة العالية، وتخفّ تفاصيل التضاريس والجزيئات وضباب المسافة بتقليل الجودة. تختلف مؤثرات وضع التوافق ثنائي الأبعاد عن العرض ثلاثي الأبعاد.

الريوس يتسارع بالضغط المستمر على الفرامل حتى 57.6 كم/س. مرحلة الكرك السادسة تُفتح بعد وادي رم، وتقدر تجرّب الخريطة فورًا من الجولة الحرة. استوحينا مجسّم القلعة من [وصف هيئة تنشيط السياحة الأردنية](https://international.visitjordan.com/wheretogo/karak/).

## السيارات

السيفيا موديل 1997 من ملفات صاحب المشروع مع تحسين أقواس العجلات وإطار الزجاج وشعار كيا. العبارة على الزجاج الخلفي «عينك يا لوح شاريها بطلوع الروح». تمت إعادة محاذاة عجلات البي إم الأمامية قبل تطبيق التوجيه والدوران، وفُصلت ملاقط المكابح عن دوران الجنوط. تستخدم E30 والهايلكس لوحة قيادة مبسطة. في العرض ثلاثي الأبعاد تستخدم السيارات الأربع الجديدة والسيفيا مقصورات النماذج الفعلية. في وضع التوافق ثنائي الأبعاد تُعرض لوحة مبسطة. زر «اسمع المحرّك» في الكراج يشغّل عينة من المحرك المحدد. [مصادر التسجيلات والنماذج وشروط استخدامها غير التجاري](Credits.md).

* [Free BMW M3 E30](https://sketchfab.com/3d-models/free-bmw-m3-e30-ac3c7013434e403e8faff87948caf422) by Martin Trafas (TinoD2), downloaded from the author's linked Blender distribution.
* [Toyota Hilux 2007](https://sketchfab.com/3d-models/toyota-hilux-2007-0234ebed01ee4b87affed0e58673247e) by David_Holiday, retrieved via the Objaverse mirror of the Sketchfab model.
* Both additional models are credited under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adaptations include scaling, rotation, mesh reduction, custom paint, lighting, license plates, wheel animation and rendered sprites. The authors do not endorse this game.

## Development

After building, run `node multitouch.cjs` and `node multitouch.cjs --lite` to test simultaneous inputs in Chrome mobile emulation, including partial release, cancellation and the rotated layout.

Version 12 includes all packed assets. Choose ساحة عمّان from the free drive map list for the figure eight. The circuit uses instanced perimeter blocks, concrete and glass with simulated skyline reflections, and two additional skid pads. Run node inspect.cjs to render both cars and test all solid track dividers in Amman. The Raptor mesh conversion now corrects winding on mirrored nodes. Its paint is black and the Sephia paint is navy. Run node roamtest.cjs to check free driving, losses and twelve desert launches. Run node audioqa.cjs on Windows with the bundled ffmpeg installer package to render a 60-second comparison from the Web Audio mixer. The HTML uses auto0–11.bin with more geometry and higher resolution textures. The Web Lens ZIP substitutes mini0–11.bin and 960×600 atlases. Use node compact.cjs to regenerate mini0–2 from auto0–2. For cars 7–11, place the five GLBs named car7.glb through car11.glb in the order listed under version 12 in Credits.md. Run node pack.mjs 7 8 9 10 11 and repeat with --compact. Run node verify.cjs --fleet to test all garage entries in both renderers and node profile.cjs to check work counters and compare 15,000 nearest-road results against exhaustive search. Cars 3–6 build from the same four downloaded GLBs with node newcars.mjs and node newcars.mjs --compact. Name the original GLBs car3.glb through car6.glb in the order listed in Credits.md. Use the converted Hellcat GLB and the other three original GLBs. Source GLBs and uncut sounds are excluded. To reconstruct the prebuilt audio bank using the same Freesound HQ MP3 previews, save each as its numeric ID plus .mp3, run node listen.cjs with all twelve numeric IDs as arguments, then node bank.cjs.

Run npm ci then node bundle.cjs from this folder on Windows with Node.js. The outputs folder contains the offline HTML and the Web Lens ZIP. The dist folder contains the extracted Web Lens files. The production assets auto0.bin, auto1.bin and auto2.bin contain packed mesh groups consumed by vehicle.js. Each group starts with three little-endian uint32 values (material plus 100 times motion group, vertex count and index count), followed by positions as signed 16-bit triples at 10000 units per metre, normals as signed 8-bit triples and unsigned indices (16-bit or 32-bit for over 65535 vertices). Each file is zlib compressed. The matching sprite atlases are generated by sprites.cjs with Chrome.

The optional conversion pipeline uses read.mjs, bake.mjs and arches.js. It requires the uncompressed Sephia_Game.glb, E30.glb exported with export.py from the author's E30_Final01.blend, and the Hilux 035.glb. The two third-party original files are not required to build or run the game and are not included. Keep the mesh material order when rebuilding. See the links above for the model authors. Run node physics.cjs for the 12 Wadi Rum cases and trace.csv. It checks the combined vertical center of mass against the ballistic solution over each uninterrupted flight and rules out propulsion in air. Modes 0 to 3 cover a slow approach, throttle, nitro and a rolling start. Run node speedtest.cjs to compare nitro and normal dune launches, node checkWheels.cjs for wheel rotation checks, node test5.cjs for barrier, return and water checks, node qa.cjs --sim for a development driving simulation and node verify.cjs for the packaged touch test. The latter runs a temporary local server on 127.0.0.1. These tests use Chrome and do not submit any scores to Snapchat.
