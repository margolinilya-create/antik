-- Сгенерировано scripts/build-reference-content.mjs — не править руками.
begin;

set local lock_timeout = '5s';

-- Датирующие надписи

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'European Hard-Paste Porcelain (Diagnostic Artifacts in Maryland)', 'Patricia Samford', null, 'Maryland Archaeological Conservation Laboratory', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Japanese Hard-Paste Porcelain (Diagnostic Artifacts in Maryland)', 'Patricia Samford', null, 'Maryland Archaeological Conservation Laboratory', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/JapaneseHardPastePorcelain.aspx', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/JapaneseHardPastePorcelain.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bone China (Diagnostic Artifacts in Maryland)', 'Patricia Samford', null, 'Maryland Archaeological Conservation Laboratory', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Vocabulary of Marks', null, null, 'Kovels', 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Pottery marks: general dating features (ENGLAND, Ltd, Trade Marks, Made in England)', 'Steve Birks', null, 'thepotteries.org', 'https://www.thepotteries.org/mark/general.htm', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'British Pottery Registration Diamonds & Numbers', 'Steve Birks', null, 'thepotteries.org', 'https://thepotteries.org/mark/reg.htm', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://thepotteries.org/mark/reg.htm');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'An Archaeological Guide to English Registry Marks and Numbers', 'Lenville J. Stelle', null, 'Center for Social Research, Parkland College', 'https://virtual.parkland.edu/lstelle1/len/center_for_social_research/english_registry_marks/ARCH%20GUIDE_ENGLISH%20REGISTRY%20MARKS.html', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://virtual.parkland.edu/lstelle1/len/center_for_social_research/english_registry_marks/ARCH%20GUIDE_ENGLISH%20REGISTRY%20MARKS.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A guide to the identification of British Ceramics', null, null, 'Hungerford Arcade Antiques and Collectables', 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '“Made in Germany” was Made in Britain (1887)', 'Howard Payn', 1888, 'German History Intersections, German Historical Institute Washington', 'https://germanhistory-intersections.org/en/germanness/ghis:document-230', 'archive'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://germanhistory-intersections.org/en/germanness/ghis:document-230');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'History notes: Made in Germany, McKinley Tariff Act, Czechoslovakia, West Germany / GDR', null, null, 'Porcelain Marks & More', 'https://www.porcelainmarksandmore.com/resources/history-notes.php', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Schwarzenhammer (Bavaria): marks', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://www.porcelainmarksandmore.com/germany/bavaria/schwarzenhammer-01/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.porcelainmarksandmore.com/germany/bavaria/schwarzenhammer-01/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Royal Dux (Bohemia): marks', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://porcelainmarksandmore.com/related/bohemia/dux-01', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://porcelainmarksandmore.com/related/bohemia/dux-01');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate from a Zeh, Scherzer & Co. dinner service, U.S. Zone, Germany (irn756750)', null, null, 'United States Holocaust Memorial Museum', 'https://collections.ushmm.org/search/catalog/irn756750', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.ushmm.org/search/catalog/irn756750');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Rosenthal China U S Zone Date Marks', null, null, 'Collect Rosenthal', 'https://www.collectrosenthal.com/markingsuszone.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.collectrosenthal.com/markingsuszone.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '''Occupied Japan'' a confusing mark', 'Helaine Fendelman, Joe Rosson', 2006, 'Deseret News (Scripps Howard News Service)', 'https://www.deseret.com/2006/11/17/19986013/occupied-japan-a-confusing-mark', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.deseret.com/2006/11/17/19986013/occupied-japan-a-confusing-mark');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Occupation and Reconstruction of Japan, 1945–52', null, null, 'Office of the Historian, U.S. Department of State', 'https://history.state.gov/milestones/1945-1952/japan-reconstruction', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://history.state.gov/milestones/1945-1952/japan-reconstruction');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Chinese Revolution of 1949', null, null, 'Office of the Historian, U.S. Department of State', 'https://history.state.gov/milestones/1945-1952/chinese-rev', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://history.state.gov/milestones/1945-1952/chinese-rev');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bundesrepublik Deutschland (DEU) — Politiklexikon', null, null, 'Bundeszentrale für politische Bildung', 'https://www.bpb.de/kurz-knapp/lexika/politiklexikon/17244/bundesrepublik-deutschland-deu/', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.bpb.de/kurz-knapp/lexika/politiklexikon/17244/bundesrepublik-deutschland-deu/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Die Geschichte der DDR', 'Wilhelm Bleek', 2009, 'Bundeszentrale für politische Bildung', 'https://www.bpb.de/themen/deutsche-einheit/deutsche-teilung-deutsche-einheit/43650/die-geschichte-der-ddr/', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.bpb.de/themen/deutsche-einheit/deutsche-teilung-deutsche-einheit/43650/die-geschichte-der-ddr/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Formation of the USSR: Declaration of Union and Treaty of Union. December 30, 1922', null, null, 'Seventeen Moments in Soviet History, Michigan State University', 'https://soviethistory.msu.edu/1921/transcaucasia/transcaucasia-texts/formation-of-the-ussr/', 'archive'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://soviethistory.msu.edu/1921/transcaucasia/transcaucasia-texts/formation-of-the-ussr/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The End of the Soviet Union', 'Lewis Siegelbaum', null, 'Seventeen Moments in Soviet History, Michigan State University', 'https://soviethistory.msu.edu/1991/end-of-the-soviet-union/', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://soviethistory.msu.edu/1991/end-of-the-soviet-union/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A Brief History of the Microwave Oven', null, null, 'IEEE Spectrum', 'https://spectrum.ieee.org/a-brief-history-of-the-microwave-oven', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://spectrum.ieee.org/a-brief-history-of-the-microwave-oven');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'How we got here (GS1 history)', null, null, 'GS1', 'https://gs1.org/how-we-got-here', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://gs1.org/how-we-got-here');

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('bone-china', 'Bone China / Fine Bone China', 1900, null, 'Костяной фарфор (bone china) — английский тип фарфора с добавкой костяной золы. Сам материал появился около 1800 года, но слова «Bone China» в фабричной марке — признак XX века. Мэрилендская лаборатория археологической консервации относит любую марку с этими словами к XX веку, а справочник Ковелов называет самые ранние марки, которые они видели, — примерно 1915 года. Поэтому осторожная нижняя граница — 1900 год, а до 1915 года такие марки редки. Это нижняя граница, а не дата изготовления: формула «Bone China Made in England» держалась десятилетиями, например у Минтона ещё в 1950 году (thepotteries.org). Отсутствие слов ничего не доказывает: много костяного фарфора не маркировано вовсе. Вариант «Fine Bone China» источники отдельно не датируют, для него есть только общее правило о словах «bone china».', 'medium'::confidence_level, 10, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'bone-china'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx' order by created_at, id limit 1), 'раздел Chronology', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'bone-china'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Bone china', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'bone-china'), (select id from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm' order by created_at, id limit 1), 'раздел MADE IN ENGLAND, пример марки Minton', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('dishwasher-microwave-safe', 'Dishwasher safe / Microwave safe', 1955, null, 'Пометки о том, что посуду можно мыть в посудомоечной машине или ставить в микроволновую печь («Dishwasher proof», «Dishwasher safe», «Microwave safe», по-немецки «Mikrowellen»), — признак второй половины XX века. Справочник Ковелов, где собраны даты самых ранних замеченных марок, относит «Dishwasher proof» ко времени после 1955 года, а «Microwave safe» — после 1970 года. С историей техники это сходится: по IEEE Spectrum, настольные бытовые микроволновки Amana Radarange появились на кухнях в 1967 году. Значит, пометка о посудомойке — не раньше середины 1950-х, а о микроволновке — не раньше конца 1960-х — 1970-х. Других источников с датами по этим надписям на фарфоре мы не нашли, поэтому достоверность низкая.', 'low'::confidence_level, 20, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'dishwasher-microwave-safe'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статьи Dishwasher proof и Microwave safe', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'dishwasher-microwave-safe'), (select id from reference_sources where url = 'https://spectrum.ieee.org/a-brief-history-of-the-microwave-oven' order by created_at, id limit 1), 'абзац об Amana Radarange', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('east-germany-gdr', 'East Germany / GDR / DDR', 1949, 1990, 'Обозначения восточногерманского происхождения — «East Germany», «Eastern Germany», «German Democratic Republic», «GDR» (по-немецки государство называлось DDR) — ограничены годами существования ГДР: она образована 7 октября 1949 года и 3 октября 1990 года вошла в ФРГ (Bundeszentrale für politische Bildung). Ковелы и Porcelain Marks & More датируют такие слова в марках 1949–1990 годами. Подводные камни: многие восточногерманские фабрики до национализации 1972 года писали просто «Germany», а часть экспорта и позже метили «Made in Germany» по особому разрешению, так что отсутствие «GDR» ГДР не исключает. Формы менялись примерно так: Eastern Germany → East Germany → German Democratic Republic → GDR, но точнее датировать можно только по схеме конкретной фабрики.', 'high'::confidence_level, 30, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'east-germany-gdr'), (select id from reference_sources where url = 'https://www.bpb.de/themen/deutsche-einheit/deutsche-teilung-deutsche-einheit/43650/die-geschichte-der-ddr/' order by created_at, id limit 1), 'абзац об образовании ГДР и объединении', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'east-germany-gdr'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья East Germany', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'east-germany-gdr'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'раздел "MADE IN WEST GERMANY" or "MADE IN GDR"', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('england', 'England', 1891, null, 'Слово «England» в марке британской фабрики обычно означает, что вещь сделана после 1891 года. Его стали добавлять из-за американского тарифа Мак-Кинли 1890 года: с 1891 года ввозимые в США товары должны были указывать страну происхождения на английском. Так датируют Мэрилендская лаборатория археологической консервации, сайт thepotteries.org и гид Hungerford Arcade. Исключения есть в обе стороны: отдельные фирмы, работавшие на Северную Америку, ставили «England» и раньше (Ковелы видели такие марки с 1880 года, thepotteries.org приводит Thomas Elsmore & Son, 1872–1887), а фабрики, не работавшие на экспорт, добавляли слово позже или не добавляли вовсе. Поэтому «England» — нижняя граница, которую стоит сверить с другими признаками марки.', 'high'::confidence_level, 40, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'england'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'england'), (select id from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm' order by created_at, id limit 1), 'раздел ENGLAND', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'england'), (select id from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/' order by created_at, id limit 1), 'раздел о марках', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'england'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('france', 'France / Made in France', 1891, null, 'Название страны «France» в марке (например, у лиможских фабрик) по общему правилу указывает на время после 1891 года, когда американский тариф Мак-Кинли потребовал обозначать страну происхождения ввозимых товаров. Мэрилендская лаборатория археологической консервации включает Францию в это правило наравне с Англией и Германией, а форму «Made in France» относит уже к XX веку. Справочник Ковелов предупреждает, что названия стран иногда входили в марку и раньше: самый ранний замеченный ими пример с «France» — 1867 год. Поэтому достоверность средняя: «France» — скорее всего после 1891 года, «Made in France» — скорее XX век, но ранние марки нужно сверять с хронологией конкретной фабрики.', 'medium'::confidence_level, 50, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'france'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'france'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('germany', 'Germany', 1891, null, 'Одно слово «Germany» без «Made in» обычно связывают с американским тарифом Мак-Кинли: закон принят 1 октября 1890 года, и с 1891 года ввозимые в США вещи должны были указывать страну происхождения. Мэрилендская лаборатория археологической консервации относит название страны в марке ко времени после 1891 года, Ковелы называют самый ранний замеченный ими пример с «Germany» — 1885 год. По Porcelain Marks & More, американский закон приставки «Made in» не требовал, поэтому короткое «Germany» на экспортном фарфоре встречается и в XX веке. Подводные камни: часть фабрик ФРГ и ГДР все 1949–1990 годы писала просто «Germany», а восточногерманские — массово до 1972 года, так что слово даёт только нижнюю границу.', 'medium'::confidence_level, 60, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'germany'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'germany'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'разделы The Godfather и McKinley Tariff Act (1)', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'germany'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('japan', 'Japan / Made in Japan', 1921, null, '«Japan» и «Made in Japan» на японском фарфоре — признак времени после 1921 года. До этого японские экспортёры обозначали страну словом «Nippon», а в 1921 году американские власти потребовали писать английское «Japan». Так датируют Мэрилендская лаборатория археологической консервации (со ссылкой на Litts, 1988), Porcelain Marks & More и справочник Ковелов. Сама лаборатория называет это общим правилом, а не законом без исключений. Верхней границы нет: «Japan» и «Made in Japan» пишут до сих пор, а в 1945–1952 годах наряду с ними ставили и «Occupied Japan». Значит, надпись говорит только «не раньше 1921 года»; дальше датируют по фабрике и стилю марки.', 'high'::confidence_level, 70, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'japan'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/JapaneseHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Geisha Girl Porcelain', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'japan'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'раздел McKinley Tariff Act (2)', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'japan'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('limited-ltd', 'Limited / Ltd', 1861, null, '«Limited», «Ltd.» или «Ld.» после названия британской фирмы означает, что она уже была компанией с ограниченной ответственностью, а значит, марка не старше 1861 года. Эту границу дают Мэрилендская лаборатория археологической консервации, сайт thepotteries.org, справочник Ковелов и гид Hungerford Arcade. Thepotteries.org уточняет: в 1860-х среди гончарных фирм Стаффордшира такая компания была одна (первая — в марте 1861 года), массовый переход начался в 1890-х, а к 1900 году форма стала обычной. Поэтому «Ltd» на английском фарфоре и фаянсе чаще указывает на конец XIX — XX век. Но фирмы переходили в разное время — Bridgwood & Son, например, стала Ltd только в 1932 году, — точнее датирует история конкретной фабрики.', 'high'::confidence_level, 80, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'limited-ltd'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'limited-ltd'), (select id from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm' order by created_at, id limit 1), 'раздел Limited Liability Company', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'limited-ltd'), (select id from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/' order by created_at, id limit 1), 'раздел о марках', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'limited-ltd'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Limited (Ltd.)', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('made-in-czechoslovakia', 'Made in Czechoslovakia', 1918, 1995, 'Чехословакия возникла в 1918 году после распада Австро-Венгрии, поэтому «Czechoslovakia» в марке богемских фабрик (Карлсбад, Дукс и другие) — не раньше 1918 года; ту же дату дают Ковелы. По Porcelain Marks & More, в первые годы написание было неустойчивым (с «Č», через дефис, с «v» или «w»), пока американские власти не закрепили форму «Czechoslovakia», — но и такие варианты нельзя механически датировать 1918–1921 годами. С октября 1938 по 1945 год в Судетах часть почти готовых изделий перемаркировали на «Germany». Страна разделилась 1 января 1993 года, но, по тому же источнику, старое название в марках встречалось до конца 1995 года. У Royal Dux до 1918 года стояло «Austria». Источники только вторичные, отсюда низкая достоверность.', 'low'::confidence_level, 90, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-czechoslovakia'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-czechoslovakia'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'разделы McKinley Tariff Act (3), Bohemia, German or not? и No more Czechoslovakia', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-czechoslovakia'), (select id from reference_sources where url = 'https://porcelainmarksandmore.com/related/bohemia/dux-01' order by created_at, id limit 1), 'марки 0201-005-03-03 и 0201-005-04-01', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('made-in-england', 'Made in England', 1900, null, '«Made in England» — признак XX века, но точная нижняя граница в источниках расходится. Мэрилендская лаборатория археологической консервации пишет просто «XX век», гид Hungerford Arcade — «после 1900 года», thepotteries.org — «как правило, с 1914 года» (после ужесточения американских правил маркировки), Ковелы — что формула «Made in» в США обычно встречается после 1915 года. Ранние исключения есть: у Минтона она появляется в марках около 1902 года. Многие фирмы так и не перешли на «Made in» и писали просто «England». Поэтому «Made in England» надёжно отделяет вещь от XIX века, а дальше датировать надо по истории конкретной фабрики и её марок.', 'low'::confidence_level, 100, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-england'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-england'), (select id from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/' order by created_at, id limit 1), 'раздел о марках', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-england'), (select id from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm' order by created_at, id limit 1), 'раздел MADE IN ENGLAND', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-england'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Made in', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('made-in-germany', 'Made in Germany', 1887, null, 'Надпись «Made in Germany» восходит к британскому закону о товарных обозначениях (Merchandise Marks Act), принятому 23 августа 1887 года: изделия иностранной работы с английскими названиями должны были ясно указывать страну изготовления. Комментарий 1888 года к закону, опубликованный Германским историческим институтом в Вашингтоне, приводит формулу вроде «manufactured in Germany». Отсюда нижняя граница — 1887 год; её же дают Porcelain Marks & More и Ковелы для приставки «Made in». Американский тариф Мак-Кинли этой приставки не требовал, поэтому многие вещи для США помечены просто «Germany», а «Made in» в американском импорте, по Ковелам, обычно встречается после 1915 года. Верхней границы нет: надпись используют и сегодня.', 'high'::confidence_level, 110, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-germany'), (select id from reference_sources where url = 'https://germanhistory-intersections.org/en/germanness/ghis:document-230' order by created_at, id limit 1), 'документ: Howard Payn, The Merchandise Marks Act of 1887 (1888), pp. 16–19', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-germany'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'раздел The Godfather', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-germany'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Made in', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('occupied-japan', 'Made in Occupied Japan / Occupied Japan', 1945, 1952, '«Made in Occupied Japan» и «Occupied Japan» ставили на японский экспорт во время американской оккупации. По исторической службе Госдепартамента США, оккупация длилась с 1945 по 1952 год; Мэрилендская лаборатория археологической консервации и Ковелы датируют такие марки теми же годами. Колумнисты Фендельман и Россон добавляют детали: решение американской таможни о такой маркировке принято в конце 1940-х, первая послевоенная партия с этой надписью пришла в Нью-Йорк 10 августа 1948 года, оккупация закончилась в апреле 1952 года. Значит, нижняя граница по источникам — 1945 год, но самые ранние документированные партии — 1948 года. Не все японские вещи тех лет так помечены: та же таможня разрешала писать «Japan» и «Made in Japan».', 'high'::confidence_level, 120, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'occupied-japan'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/JapaneseHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'occupied-japan'), (select id from reference_sources where url = 'https://history.state.gov/milestones/1945-1952/japan-reconstruction' order by created_at, id limit 1), 'вводный абзац', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'occupied-japan'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Made in Occupied Japan', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'occupied-japan'), (select id from reference_sources where url = 'https://www.deseret.com/2006/11/17/19986013/occupied-japan-a-confusing-mark' order by created_at, id limit 1), 'ответ читателю S.L.', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('made-in-prc', 'Made in PRC / People''s Republic of China', 1949, null, 'Надпись «People''s Republic of China» или сокращение «PRC» в марке не может быть раньше 1 октября 1949 года, когда была провозглашена Китайская Народная Республика (историческая служба Госдепартамента США). Ковелы так и датируют «People''s Republic of China» в марках — с 1949 года. Это только нижняя граница: источники не говорят, с какого времени сокращение «PRC» стало массовым на экспортном фарфоре. Для атрибуции это важная отсечка: вещь в старинном стиле с «PRC» на дне сделана не раньше середины XX века, какой бы эпохе ни подражала роспись. Просто «China» Ковелы видели в марках примерно с 1900 года, но верхней границы у этой надписи нет, и для датировки она почти ничего не даёт.', 'medium'::confidence_level, 130, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-prc'), (select id from reference_sources where url = 'https://history.state.gov/milestones/1945-1952/chinese-rev' order by created_at, id limit 1), 'первый абзац', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-prc'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Country Names, таблица ранних примеров', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('made-in-ussr', 'Made in USSR / Сделано в СССР', 1922, 1991, '«USSR», «Soviet Union», «Made in USSR» (и русское «Сделано в СССР») ограничены годами существования СССР: декларация и договор об образовании Союза утверждены 30 декабря 1922 года, а 25 декабря 1991 года Горбачёв признал роспуск СССР и ушёл в отставку (материалы проекта «Seventeen Moments in Soviet History» Мичиганского университета). Специальных данных об этих надписях на фарфоре мы нашли мало: Ковелы дают для «USSR» в одном месте 1922–1991 годы, в другом — «после 1924 — около 1991», а для «Soviet Union» — «около 1919 — около 1991», что раньше образования СССР. Из-за этих расхождений и отсутствия заводских и музейных данных достоверность низкая. Английская надпись указывает на экспортное изделие; русскую формулу источники отдельно не датируют.', 'low'::confidence_level, 140, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-ussr'), (select id from reference_sources where url = 'https://soviethistory.msu.edu/1921/transcaucasia/transcaucasia-texts/formation-of-the-ussr/' order by created_at, id limit 1), 'заголовок документа', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-ussr'), (select id from reference_sources where url = 'https://soviethistory.msu.edu/1991/end-of-the-soviet-union/' order by created_at, id limit 1), 'заключительный абзац', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'made-in-ussr'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'разделы Country Names и Words Found in Marks', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('nippon', 'Nippon', 1891, 1921, '«Nippon» — японское название Японии. Японские экспортёры стали ставить его, чтобы выполнить американский тариф Мак-Кинли, требовавший указывать страну происхождения; Porcelain Marks & More называет началом 1 сентября 1891 года. В 1921 году американские власти потребовали заменить его английским «Japan». Поэтому марка со словом «Nippon» как названием страны датируется примерно 1891–1921 годами — так считают Мэрилендская лаборатория археологической консервации, Porcelain Marks & More и Ковелы. Подводный камень: Ковелы отмечают, что «Nippon» встречается и как часть названия компании, а не страны, — такое употребление этим правилом не датируется. Важно смотреть, стоит ли слово отдельно как страна или внутри названия фирмы.', 'high'::confidence_level, 150, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'nippon'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/JapaneseHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'nippon'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'раздел McKinley Tariff Act (2)', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'nippon'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Nippon', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('rd-diamond', 'Rd (ромб регистрации)', 1842, 1883, 'Ромбовидный знак с буквами «Rd» в центре — британская регистрация рисунка или формы изделия в Патентном ведомстве по закону 1842 года. Ромб выдавали с 1842 по 1883 год (Стелле, Паркленд-колледж; Ковелы; thepotteries.org). Буквы и цифры в углах кодируют класс материала, год, месяц и день регистрации; в 1868 году расположение кодов и годовые буквы сменились, поэтому сначала нужно понять, какой это тип ромба — 1842–1867 или 1868–1883. Thepotteries.org и Hungerford Arcade начинают ромбы на керамике с 1843 года. Главное: ромб даёт дату регистрации рисунка, а не изготовления — узор или форму могли выпускать годами. Стелле для археологических находок предлагает брать дату регистрации плюс около трёх лет.', 'high'::confidence_level, 160, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-diamond'), (select id from reference_sources where url = 'https://virtual.parkland.edu/lstelle1/len/center_for_social_research/english_registry_marks/ARCH%20GUIDE_ENGLISH%20REGISTRY%20MARKS.html' order by created_at, id limit 1), 'раздел Diamond Marks: 1842 to 1883', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-diamond'), (select id from reference_sources where url = 'https://thepotteries.org/mark/reg.htm' order by created_at, id limit 1), 'вводный раздел', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-diamond'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Registry mark, diamond shaped', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-diamond'), (select id from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/' order by created_at, id limit 1), 'раздел о марках', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('rd-no', 'Rd No / Registered Number', 1884, null, 'С 1884 года, после вступления в силу британского закона 1883 года об охране образцов, ромб заменили сквозным номером: в марке пишут «Rd», «Rd No», «Reg. No.» и число. Номер 1 выдан в 1884 году, дальше нумерация шла подряд по всем материалам, и по таблицам первых номеров каждого года можно найти год регистрации: например, 18 993 — начало 1885 года, около 349 тысяч — 1900, около 546 тысяч — 1910 (Стелле). Таблицы разных составителей расходятся на сотни и тысячи номеров, поэтому год у границы таблицы стоит перепроверить. Как и ромб, номер даёт дату регистрации образца, а не изготовления: по thepotteries.org, форму или узор могли выпускать много лет. В августе 1990 года нумерацию начали заново с 2 000 000.', 'high'::confidence_level, 170, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-no'), (select id from reference_sources where url = 'https://virtual.parkland.edu/lstelle1/len/center_for_social_research/english_registry_marks/ARCH%20GUIDE_ENGLISH%20REGISTRY%20MARKS.html' order by created_at, id limit 1), 'раздел Registered Marks and Numbers, таблица 6', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-no'), (select id from reference_sources where url = 'https://thepotteries.org/mark/reg.htm' order by created_at, id limit 1), 'раздел Registration numbers', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'rd-no'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Reg., Rd, Registered', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('trade-mark', 'Trade Mark', 1862, null, 'Слова «Trade Mark» в британской марке — признак времени после закона о торговых знаках 1862 года, а чаще — после 1875 года. Мэрилендская лаборатория археологической консервации и Ковелы называют нижней границей 1862 год; гид Hungerford Arcade и те же Ковелы уточняют, что обычно это время после 1875 года, а thepotteries.org связывает перелом с законом о регистрации торговых знаков 1875 года, после которого фабрики смогли регистрировать и защищать свои знаки. Для американской керамики Ковелы называют время после 1875 года. Расхождение между 1862 и 1875 годами — причина средней достоверности: надпись надёжно отсекает время до 1862 года, а вероятнее указывает на последнюю четверть XIX века и позже.', 'medium'::confidence_level, 180, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'trade-mark'), (select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/EuropeanHardPastePorcelain.aspx' order by created_at, id limit 1), 'раздел Chronology, список надписей', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'trade-mark'), (select id from reference_sources where url = 'https://www.hungerfordarcade.com/a-guide-to-the-identification-of-british-ceramics/' order by created_at, id limit 1), 'раздел о марках', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'trade-mark'), (select id from reference_sources where url = 'https://www.thepotteries.org/mark/general.htm' order by created_at, id limit 1), 'раздел Trade Marks', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'trade-mark'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья Trademark', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('us-zone', 'US Zone / U.S. Zone Germany', 1945, 1949, '«US Zone», «U.S. Zone Germany» ставили фабрики американской оккупационной зоны Германии — она охватывала юг страны, Баварию и Гессен, где много фарфоровых заводов (Rosenthal, Schwarzenhammer, Zeh, Scherzer & Co. и другие). В 1949 году три западные зоны объединились в ФРГ, и надпись потеряла смысл. Ковелы датируют её 1945–1949 годами, а данные по конкретным фабрикам дают 1946–1949: так датирует марку Zeh, Scherzer & Co. Мемориальный музей Холокоста США, так же — все изделия Rosenthal с «U.S. Zone» (сайт коллекционеров Rosenthal) и марки Schwarzenhammer (Porcelain Marks & More). Поэтому верхняя граница 1949 год надёжна, а нижняя — 1945 или 1946 в зависимости от источника. Это одна из самых узких датировок по надписи.', 'medium'::confidence_level, 190, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'us-zone'), (select id from reference_sources where url = 'https://collections.ushmm.org/search/catalog/irn756750' order by created_at, id limit 1), 'описание предмета', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'us-zone'), (select id from reference_sources where url = 'https://www.collectrosenthal.com/markingsuszone.html' order by created_at, id limit 1), 'раздел Rosenthal Marks including ''U.S. Zone''', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'us-zone'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья U.S. Zone', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'us-zone'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/germany/bavaria/schwarzenhammer-01/' order by created_at, id limit 1), 'марка 0102-041-01-09', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('west-germany', 'West Germany / Western Germany', 1949, 1990, '«West Germany», «Western Germany», «W. Germany» (реже «BRD» или «FRG») — обозначения Федеративной Республики Германия. Основной закон ФРГ провозглашён 23 мая 1949 года, а 3 октября 1990 года ГДР вошла в состав ФРГ (Bundeszentrale für politische Bildung), после чего фирмы вернулись к «Germany». Ковелы и Porcelain Marks & More датируют такие надписи 1949–1990 годами. Обычный порядок форм — Western Germany → West Germany → W. Germany, но сроки у каждой фабрики свои: например, Schwarzenhammer добавляла «Western Germany» примерно с 1960 года, а некоторые фабрики держали «West Germany» до 1976 года. Не все западногерманские фабрики вообще писали «West»: часть все эти годы ставила просто «Germany», так что отсутствие слова ФРГ не исключает.', 'high'::confidence_level, 200, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'west-germany'), (select id from reference_sources where url = 'https://www.bpb.de/kurz-knapp/lexika/politiklexikon/17244/bundesrepublik-deutschland-deu/' order by created_at, id limit 1), 'статья Bundesrepublik Deutschland (DEU)', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'west-germany'), (select id from reference_sources where url = 'https://www.kovels.com/marks-identification-guide/identification-help/the-vocabulary-of-marks.html' order by created_at, id limit 1), 'раздел Words Found in Marks, статья West Germany', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'west-germany'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/resources/history-notes.php' order by created_at, id limit 1), 'раздел "MADE IN WEST GERMANY" or "MADE IN GDR"', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'west-germany'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/germany/bavaria/schwarzenhammer-01/' order by created_at, id limit 1), 'марка 0102-041-01-27', array['dating']::text[]
on conflict (clue_id, source_id) do nothing;

insert into dating_clues (slug, phrase, year_from, year_to, explanation_ru, confidence, sort_order, status)
values ('barcode-upc-ean', 'Штрихкод (UPC / EAN)', 1973, null, 'Штрихкод на этикетке, наклейке или напечатанный рядом с маркой — признак последней трети XX века и позже. По истории GS1 (организации, которая ведёт систему штрихкодов), код UPC создан в США 3 апреля 1973 года, первый товар отсканирован в магазине 26 июня 1974 года, а европейская система EAN, совместимая с UPC, появилась в 1977 году. Значит, предмет со штрихкодом подготовлен к продаже не раньше 1973 года, а с кодом системы EAN — не раньше 1977 года. Это граница по истории технологии: источника о фарфоре, который датировал бы появление штрихкодов именно на посуде, мы не нашли. Наклейку могли добавить и позже изготовления, поэтому она датирует продажу, а не обязательно сам предмет.', 'medium'::confidence_level, 210, 'review'::reference_status)
on conflict (slug) do nothing;

insert into clue_sources (clue_id, source_id, locator, supports)
select (select id from dating_clues where slug = 'barcode-upc-ean'), (select id from reference_sources where url = 'https://gs1.org/how-we-got-here' order by created_at, id limit 1), 'раздел Explore our history, годы 1973, 1974, 1977', array['dating', 'history']::text[]
on conflict (clue_id, source_id) do nothing;

-- ==== marks/de/kpm.json

-- Фабрика kpm

insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)
values ('kpm', 'Королевская фарфоровая мануфактура Берлина (KPM)', 'factory'::maker_kind, 'Königliche Porzellan-Manufaktur Berlin', 'DE', 'Берлин', 1763, null, false)
on conflict (slug) do nothing;

update makers set name_original = coalesce(name_original, 'Königliche Porzellan-Manufaktur Berlin'), country_code = coalesce(country_code, 'DE'), city = coalesce(city, 'Берлин'), active_from = coalesce(active_from, 1763) where slug = 'kpm';

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The KPM stamp and its history', null, null, 'KPM Königliche Porzellan-Manufaktur Berlin', 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'History of the manufactory', null, null, 'KPM Königliche Porzellan-Manufaktur Berlin', 'https://www.kpm-berlin.com/en/pages/historie', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/historie');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Königliche Porzellan-Manufaktur Berlin', null, null, 'Wikipedia (de)', 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Royal Porcelain Factory, Berlin', null, null, 'Wikipedia (en)', 'https://en.wikipedia.org/wiki/KPM_Berlin', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Berlin Porcelain Marks', null, null, 'Antique Marks (antique-marks.com)', 'https://antique-marks.com/berlin-porcelain-marks.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Porcelain and pottery marks — KPM Berlin marks', null, null, 'The Old Stuff (theoldstuff.com)', 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '50 years of innovation under the sign of the scepter. Porcelain of KPM Berlin 1918–1968', null, null, 'Lempertz (Academy)', 'https://www.lempertz.com/en/academy/50-years-of-innovation-under-the-sign-of-the-scepter.html', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.lempertz.com/en/academy/50-years-of-innovation-under-the-sign-of-the-scepter.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://www.porcelainmarksandmore.com/related/silesia/waldenburg-01/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.porcelainmarksandmore.com/related/silesia/waldenburg-01/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kranichfeld: Kranichfelder Porzellan-Manufaktur (1903 until 1910)', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://www.porcelainmarksandmore.com/germany/saxony/kranichfeld-01/index.php', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.porcelainmarksandmore.com/germany/saxony/kranichfeld-01/index.php');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Eisenberg: Porzellanmanufaktur J. Schmeisser', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://porcelainmarksandmore.com/germany/thuringia/eisenberg-06/index.php', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://porcelainmarksandmore.com/germany/thuringia/eisenberg-06/index.php');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Mark view M090639 (eagle with orb and sceptre)', 'C. S. Marshall', null, 'Porcelain Marks & More', 'https://www.porcelainmarksandmore.com/multiverse/mv-germany/m090639/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.porcelainmarksandmore.com/multiverse/mv-germany/m090639/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Figure of Cupid, Wegely''s porcelain factory, ca. 1755–57 (O333138)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O333138/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O333138/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot, Wegely''s factory, ca. 1755–57 (O300415)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O300415/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O300415/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tasse und Untertasse; 1914, Dekor „Eisernes Kreuz 1914“ (Inv. 1998/0002/211/1-2)', null, null, 'museum-digital Rheinland-Pfalz', 'https://rlp.museum-digital.de/object/41791', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://rlp.museum-digital.de/object/41791');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Coffee pot and cover, Gotzkowsky''s porcelain factory, 1761–1763 (O347077)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O347077/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O347077/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tea cup, Gotzkowsky''s porcelain factory, 1761–1763 (O347057)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O347057/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O347057/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase and cover, Königliche Porzellan Manufaktur Berlin, ca. 1768 (O347076)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O347076/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O347076/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup and saucer, Königliche Porzellan Manufaktur Berlin, 1837–1844 (O345782)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O345782/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O345782/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate, Königliche Porzellan Manufaktur Berlin, ca. 1840 (O277534)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O277534/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O277534/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate, Berlin, ca. 1853 (O228449)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O228449/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O228449/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Bride as Europa, designed by Adolph Amberg, made 1913–1914 (O9193)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O9193/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O9193/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup and saucer, Königliche Porzellan Manufaktur Berlin, first half of 19th century (O344433)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O344433/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O344433/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Mädchen mit Vogelbauer („Babet“), Wegely, um 1754 (Inv. Lg 698)', null, null, 'Kunstgewerbemuseum, Staatliche Museen zu Berlin (museum-digital)', 'https://global.museum-digital.org/object/434966', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/434966');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Schäferin als Wasser (Inv. S 1538)', null, null, 'Kunstgewerbemuseum, Staatliche Museen zu Berlin (museum-digital)', 'https://global.museum-digital.org/object/1647419', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/1647419');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Große ovale Servierplatte aus dem „Kartlower Tafelservice“, 1768 (Inv. KD2917)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/3933347', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/3933347');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kaffeekanne mit Strohblumendekor, 1785–1795 (Inv. KD3181)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/3955474', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/3955474');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Ansichtengedeck mit Darstellung von Schloss Putbus, 1836 (Inv. 2025-HV-003)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/3922536', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/3922536');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teller mit ländlicher Idylle, 1837–1844 (Inv. KD2934a)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/3933355', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/3933355');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/3961536', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/3961536');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027)', null, null, 'Demminer Museum (museum-digital)', 'https://global.museum-digital.org/object/4378106', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/4378106');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kaffeekanne (Form Kurland) (Inv. Kg 000350)', null, null, 'Schloß Wernigerode GmbH (museum-digital)', 'https://global.museum-digital.org/object/160534', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/160534');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Porzellanteller, Motiv Walderdbeeren und Haselnüsse, 1914–1918 (Inv. KG_6984)', null, null, 'Museum Wolmirstedt (museum-digital Sachsen-Anhalt)', 'https://st.museum-digital.de/object/104061', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://st.museum-digital.de/object/104061');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kuchenteller der Dampfyacht HOHENZOLLERN, 1914', null, null, 'Deutsches Schifffahrtsmuseum (museum-digital)', 'https://global.museum-digital.org/object/2947202', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/2947202');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Wandteller Nachtreiher (Inv. C 7302)', null, null, 'Museum für Kunst und Kulturgeschichte Dortmund (museum-digital)', 'https://global.museum-digital.org/object/1436069', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/1436069');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase mit Margeritendekor und Schmetterlingen, 1903', null, null, 'Museum für Kunst und Kulturgeschichte Dortmund (museum-digital)', 'https://global.museum-digital.org/object/1436048', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/1436048');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kaffee- und Teeservice „Koralle“, F. A. Schumann (Inv. K-Schum 1)', null, null, 'Mitte Museum Berlin (museum-digital)', 'https://global.museum-digital.org/object/1810383', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://global.museum-digital.org/object/1810383');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A KPM lettuce tureen and cover circa 1844-47 (lot 477, sale N09247)', null, 2014, 'Sotheby''s', 'https://www.sothebys.com/en/auctions/ecatalogue/2014/interiors-mellon-n09247/lot.477.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.sothebys.com/en/auctions/ecatalogue/2014/interiors-mellon-n09247/lot.477.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A pair of Berlin chargers circa 1847-49 (lot 54, sale W07650)', null, 2007, 'Sotheby''s', 'https://sothebys.com/en/auctions/ecatalogue/2007/european-ceramics-glass-silver-and-vertu-w07650/lot.54.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://sothebys.com/en/auctions/ecatalogue/2007/european-ceramics-glass-silver-and-vertu-w07650/lot.54.html');

insert into maker_reference_texts (maker_id, body_ru) select (select id from makers where slug = 'kpm'), '## Предшественники: Вегели и Гоцковский
Первую попытку наладить производство фарфора в Берлине предпринял торговец шерстью Вильгельм Каспар Вегели: в 1751 году Фридрих II дал ему привилегию на мануфактуру, освобождение от пошлин на ввоз сырья и защиту от конкурентов. С 1753 года у Вегели работал модельер Эрнст Генрих Райхард. Технические трудности и Семилетняя война заставили Вегели свернуть дело, и в 1757 году он продал запасы, инструменты и материалы берлинскому купцу Иоганну Эрнсту Гоцковскому.

В 1761 году Гоцковский по желанию короля начал строить мануфактуру на Лейпцигер-штрассе, 4. Он купил у Райхарда секрет фарфоровой массы (арканум) и запасы, пригласил из Мейсена модельмейстера Фридриха Элиаса Мейера и руководителя живописной мастерской Карла Вильгельма Бёме. За несколько месяцев предприятие заработало в полную силу, но Гоцковский попал в финансовые трудности и в 1763 году прекратил производство.

## Королевская мануфактура (1763–1918)
19 сентября 1763 года владельцем мануфактуры стал Фридрих II. По сведениям английской Википедии, он заплатил 225 000 талеров и принял 146 работников. Король дал предприятию название «Королевская фарфоровая мануфактура Берлин» и знак — скипетр из герба курфюршества Бранденбург. Сам Фридрих II стал крупнейшим заказчиком: для своих дворцов он заказал 21 столовый сервиз; первым, в 1765 году, был сервиз формы «Рельефцират» для Нового дворца в Потсдаме.

После смерти Фридриха II в 1786 году мануфактуру унаследовал Фридрих Вильгельм II. На предприятии появилась первая в Берлине паровая машина, а в оформлении изделий участвовали Шинкель, Шадов и Раух. В начале 1870-х годов участок у Потсдамской площади понадобился для здания прусского ландтага, и мануфактура переехала на новую площадку у Тиргартена, на берегу Шпрее (официальный сайт называет 1873 год, немецкая Википедия — полный пуск нового завода в 1872 году). В 1878 году при мануфактуре открылся химико-технический исследовательский институт; его руководитель Герман Зегер разработал более мягкую фарфоровую массу, обжигаемую при меньшей температуре, и новые цветные глазури. К 150-летию мануфактуры в 1913 году вышел сервиз CERES Теодора Шмуц-Баудиса.

## Государственная мануфактура (1918–1988)
После отречения Гогенцоллернов в 1918 году предприятие стало Государственной фарфоровой мануфактурой Берлин; знак скипетра и буквы KPM при этом сохранили. В 1920–1930-е годы под руководством Гюнтера фон Пехмана мануфактура перешла к формам «новой вещественности»; в 1931 году появился сервиз URBINO Труде Петри.

В ноябре 1943 года бомбардировка разрушила большую часть заводских построек, и производство эвакуировали в баварский город Зельб. Возвращение в Берлин источники датируют по-разному: официальный сайт и статья аукционного дома Lempertz называют 1955 год, немецкая и английская Википедия — 1957 год.

## После 1988 года
В 1988 году мануфактуру преобразовали в общество с ограниченной ответственностью, принадлежащее земле Берлин, и вернули ей историческое название «Королевская фарфоровая мануфактура Берлин». После нескольких попыток приватизации в 2006 году единственным владельцем стал берлинский банкир Йорг Вольтман.'
where (select id from makers where slug = 'kpm') is not null on conflict (maker_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kpm'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Geschichte», начало; раздел «Geschichte», о Вегели; раздел «Geschichte», о Гоцковском; раздел о сервизах Фридриха II; раздел о директоре Мёллере; раздел «Geschichte», 1918; раздел «Geschichte», после 1945', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kpm'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/historie' order by created_at, id limit 1), 'хронология, 1763; хронология, 1790–1830; хронология, 1931; хронология, 1943–1955; хронология, 1763–1780; хронология, 1873; хронология, 1878; хронология, 1913; хронология, 1988; хронология, 2006', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kpm'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел о скипетре', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kpm'), (select id from reference_sources where url = 'https://www.lempertz.com/en/academy/50-years-of-innovation-under-the-sign-of-the-scepter.html' order by created_at, id limit 1), 'статья, абзац о 1943 годе; статья, абзац о 1950–1960-х', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kpm'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел History, после Второй мировой войны; раздел History, о Гоцковском; раздел History, 1763', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

-- Марка kpm/bukva-w-vegeli-1751-1757

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'bukva-w-vegeli-1751-1757', 'Буква W мануфактуры Вегели', 'W', 'инициал фамилии владельца — Вильгельм Каспар Вегели (Wegely)', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram']::text[], 1751, 1757, 'мануфактура Вегели, до основания Королевской мануфактуры', true, 'high'::confidence_level,
  'На фигурах — на тыльной стороне постамента; на изделиях бывают и оттиснутые в массе цифры.', 'Одиночная заглавная латинская буква W, нанесённая синей краской под глазурью. Это знак первой берлинской фарфоровой мануфактуры Вильгельма Каспара Вегели, работавшей до появления Королевской мануфактуры; источники по маркам KPM ставят её первой в ряду берлинских марок. В отличие от всех последующих марок, здесь нет ни скипетра, ни державы, ни букв KPM — только инициал. Знак встречается и на посуде, и на фигурах: в собрании Музея Виктории и Альберта он есть на чайнике, а у фигур W стоит на тыльной стороне постамента. Рядом в массе могут быть оттиснуты номерные знаки формовщиков. Изделия Вегели редки и ценятся коллекционерами.', 'Буква W без скипетра указывает на годы мануфактуры Вегели — 1751–1757, то есть раньше 1763 года, когда Фридрих II взял производство в казну. Музейные предметы с этой маркой датированы около 1754–1757 годов.', null, null, 'Годы 1751–1757 дают antique-marks.com и theoldstuff.com; они совпадают с годами мануфактуры (привилегия 1751 года, продажа запасов Гоцковскому в 1757 году — немецкая Википедия). Датированные музейные предметы с W — около 1754 (Кунстгевербемузеум) и около 1755–1757 (V&A). Производство, вероятно, началось позже получения привилегии, поэтому начало периода отмечено как приблизительное.', 10, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок, первый пункт', array['years', 'inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 2 (?start=20), подпись «Wegely mark»', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O300415/' order by created_at, id limit 1), 'Summary; Marks and inscriptions: ''W''', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333138/' order by created_at, id limit 1), 'Marks and inscriptions; Summary', array['inscription', 'placement', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/434966' order by created_at, id limit 1), 'описание предмета, Inv. Lg 698; описание предмета, датировка', array['placement', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел History', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757'), 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок, первый пункт [years, inscription, description]: «1751 to 1757 -- while Wegely owned Berlin porcelain products were marked with the initial ''W'' in blue under glaze.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20), подпись «Wegely mark» [years]: «1751 - 1757 Wegely W mark»
— Teapot, Wegely''s factory, ca. 1755–57 (O300415), Summary; Marks and inscriptions: ''W'' [description, dating]: «Teapot with cover and stand of hard-paste porcelain painted in dark blue, Wegely''s factory, Berlin, ca. 1755-57»
— Figure of Cupid, Wegely''s porcelain factory, ca. 1755–57 (O333138), Marks and inscriptions; Summary [inscription, placement, description, dating]: «''W'' in underglaze blue at back of pedestal»
— Mädchen mit Vogelbauer („Babet“), Wegely, um 1754 (Inv. Lg 698), описание предмета, Inv. Lg 698 [placement, description, dating]: «Bezeichnet ist die Figur an der Rückseite des Sockels mit einem unterglasurblauen "W" für Wegely und an der Unterseite eingepressten Ziffern: 23, 99, 3.»
— Mädchen mit Vogelbauer („Babet“), Wegely, um 1754 (Inv. Lg 698), описание предмета, датировка [dating]: «Bei den Wegely-Figuren handelt es sich jedoch um die frühesten Nachschöpfungen der französischen Vorbilder, sie entstanden bereits um 1754.»
— Royal Porcelain Factory, Berlin, раздел History [description]: «Today, the porcelain pieces from the early days marked with a W for Wegely and a G for Gotzkowsky are rare and collector''s items.»

Годы вне жизни фабрики: Марка предшественника — берлинской мануфактуры Вегели (привилегия 1751 года, запасы проданы Гоцковскому в 1757 году). Королевской мануфактурой производство стало в 1763 году.

Проверка: Независимая проверка годов (2026-12-08): 1751–1757; источники проверяющего: antique-marks.com, collections.vam.ac.uk, theoldstuff.com.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-w-vegeli-1751-1757') and note = 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок, первый пункт [years, inscription, description]: «1751 to 1757 -- while Wegely owned Berlin porcelain products were marked with the initial ''W'' in blue under glaze.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20), подпись «Wegely mark» [years]: «1751 - 1757 Wegely W mark»
— Teapot, Wegely''s factory, ca. 1755–57 (O300415), Summary; Marks and inscriptions: ''W'' [description, dating]: «Teapot with cover and stand of hard-paste porcelain painted in dark blue, Wegely''s factory, Berlin, ca. 1755-57»
— Figure of Cupid, Wegely''s porcelain factory, ca. 1755–57 (O333138), Marks and inscriptions; Summary [inscription, placement, description, dating]: «''W'' in underglaze blue at back of pedestal»
— Mädchen mit Vogelbauer („Babet“), Wegely, um 1754 (Inv. Lg 698), описание предмета, Inv. Lg 698 [placement, description, dating]: «Bezeichnet ist die Figur an der Rückseite des Sockels mit einem unterglasurblauen "W" für Wegely und an der Unterseite eingepressten Ziffern: 23, 99, 3.»
— Mädchen mit Vogelbauer („Babet“), Wegely, um 1754 (Inv. Lg 698), описание предмета, датировка [dating]: «Bei den Wegely-Figuren handelt es sich jedoch um die frühesten Nachschöpfungen der französischen Vorbilder, sie entstanden bereits um 1754.»
— Royal Porcelain Factory, Berlin, раздел History [description]: «Today, the porcelain pieces from the early days marked with a W for Wegely and a G for Gotzkowsky are rare and collector''s items.»

Годы вне жизни фабрики: Марка предшественника — берлинской мануфактуры Вегели (привилегия 1751 года, запасы проданы Гоцковскому в 1757 году). Королевской мануфактурой производство стало в 1763 году.

Проверка: Независимая проверка годов (2026-12-08): 1751–1757; источники проверяющего: antique-marks.com, collections.vam.ac.uk, theoldstuff.com.');

-- Марка kpm/bukva-g-gotskovskogo-1761-1763

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'bukva-g-gotskovskogo-1761-1763', 'Буква G мануфактуры Гоцковского', 'G', 'инициал фамилии владельца — Иоганн Эрнст Гоцковский (Gotzkowsky)', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram']::text[], 1761, 1763, 'мануфактура Гоцковского', false, 'high'::confidence_level,
  null, 'Заглавная латинская буква G — знак мануфактуры берлинского купца Иоганна Эрнста Гоцковского, второй попытки наладить производство фарфора в Берлине. По справочнику antique-marks.com, букву наносили синей краской под глазурью, как и W у Вегели. В собрании Музея Виктории и Альберта буква G есть на кофейнике и на чайной чашке, датированных 1761–1763 годами. Знак отличается от W мануфактуры Вегели только буквой, а от королевских марок — отсутствием скипетра. Модели времён Гоцковского продолжали формовать и после 1763 года: инвентарная запись Кунстгевербемузеума описывает такую фигуру с синим скипетром и буквой G одновременно.', 'Одна буква G без скипетра указывает на 1761–1763 годы. Если рядом стоит скипетр, предмет сделан уже на Королевской мануфактуре (после 1763 года) по модели времён Гоцковского.', null, null, 'Способ нанесения расходится: antique-marks.com пишет о синей подглазурной букве, а инвентарная запись Кунстгевербемузеума (Inv. S 1538) называет G «штемпельной маркой» рядом с синим скипетром. V&A приводит только саму букву ''G'' без указания способа.', 20, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок, второй пункт', array['years', 'inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O347077/' order by created_at, id limit 1), 'Marks and inscriptions; Summary', array['inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O347057/' order by created_at, id limit 1), 'Marks and inscriptions; Summary', array['inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/1647419' order by created_at, id limit 1), 'инвентарная запись, Inv. S 1538', array['dating', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел History', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763'), 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок, второй пункт [years, inscription, description]: «1761 to 1763 -- while Gotzkowsky was in command, Berlin porcelain was marked with the initial ''G'' in blue under glaze.»
— Coffee pot and cover, Gotzkowsky''s porcelain factory, 1761–1763 (O347077), Marks and inscriptions; Summary [inscription, years]: «Coffee pot and cover of hard-paste porcelain painted in colours and gilded, Gotzkowsky''s porcelain factory, Berlin, 1761-1763.»
— Tea cup, Gotzkowsky''s porcelain factory, 1761–1763 (O347057), Marks and inscriptions; Summary [inscription, years]: «Tea cup of hard-paste porcelain painted with enamels and gilded, Gotzkowsky''s porcelain factory, Berlin, 1761-1763.»
— Schäferin als Wasser (Inv. S 1538), инвентарная запись, Inv. S 1538 [dating, description]: «Berlin nach 1763 Blaumarke: gezeichnetes Zepter Stempelmarke gezeichnetes G und eine Kerbe Modell der Gotzkowski-Zeit»
— Royal Porcelain Factory, Berlin, раздел History [description]: «Today, the porcelain pieces from the early days marked with a W for Wegely and a G for Gotzkowsky are rare and collector''s items.»

Годы вне жизни фабрики: Марка предшественника — мануфактуры Гоцковского. В 1763 году её взял в казну Фридрих II; с этого года считается история KPM.

Проверка: Независимая проверка годов (2026-12-08): 1761–1763; источники проверяющего: antique-marks.com, collections.vam.ac.uk. У V&A есть и кофейник Гоцковского 1761–1763 с «G» золотом (O347077): буква встречается не только кобальтом под глазурью.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'bukva-g-gotskovskogo-1761-1763') and note = 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок, второй пункт [years, inscription, description]: «1761 to 1763 -- while Gotzkowsky was in command, Berlin porcelain was marked with the initial ''G'' in blue under glaze.»
— Coffee pot and cover, Gotzkowsky''s porcelain factory, 1761–1763 (O347077), Marks and inscriptions; Summary [inscription, years]: «Coffee pot and cover of hard-paste porcelain painted in colours and gilded, Gotzkowsky''s porcelain factory, Berlin, 1761-1763.»
— Tea cup, Gotzkowsky''s porcelain factory, 1761–1763 (O347057), Marks and inscriptions; Summary [inscription, years]: «Tea cup of hard-paste porcelain painted with enamels and gilded, Gotzkowsky''s porcelain factory, Berlin, 1761-1763.»
— Schäferin als Wasser (Inv. S 1538), инвентарная запись, Inv. S 1538 [dating, description]: «Berlin nach 1763 Blaumarke: gezeichnetes Zepter Stempelmarke gezeichnetes G und eine Kerbe Modell der Gotzkowski-Zeit»
— Royal Porcelain Factory, Berlin, раздел History [description]: «Today, the porcelain pieces from the early days marked with a W for Wegely and a G for Gotzkowsky are rare and collector''s items.»

Годы вне жизни фабрики: Марка предшественника — мануфактуры Гоцковского. В 1763 году её взял в казну Фридрих II; с этого года считается история KPM.

Проверка: Независимая проверка годов (2026-12-08): 1761–1763; источники проверяющего: antique-marks.com, collections.vam.ac.uk. У V&A есть и кофейник Гоцковского 1761–1763 с «G» золотом (O347077): буква встречается не только кобальтом под глазурью.');

-- Марка kpm/skipetr-kobaltom-1763-1837

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'skipetr-kobaltom-1763-1837', 'Скипетр кобальтом под глазурью (без букв)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter']::text[], 1763, 1837, 'ранний королевский период', false, 'medium'::confidence_level,
  'На дне изделия; у фигур — на основании. Рядом часто есть оттиснутые в массе знаки формовщиков и цифры.', 'Вертикальный скипетр — знак из герба курфюршества Бранденбург, который Фридрих II дал мануфактуре в 1763 году. Скипетр рисовали кобальтом по обожжённому черепку до глазурования, поэтому марка лежит под глазурью и не стирается. Ранние марки заметно различаются по рисунку: их наносили кистью ученики, и рука у всех была разная. По antique-marks.com, у скипетра этого периода поперечина горизонтальная. Букв KPM под скипетром ещё нет. На расписных предметах с 1803 года рядом появляется отдельная живописная марка. По немецкой Википедии, фарфор второго сорта отмечают шлифовальным штрихом по скипетру; на блюде 1768 года из Демминского музея рядом со скипетром виден след сошлифованной марки.', 'Синий скипетр без букв под ним относит предмет к 1763–1837 годам: в 1837 году к скипетру добавили буквы KPM. Если на расписном предмете нет живописной марки, Демминский музей датирует его временем до 1803 года. Красная держава с K.P.M. рядом указывает на роспись не ранее 1832 года.', null, 'Фабрика Кристера в Вальденбурге (Силезия) с 1830-х годов подражала берлинской марке, ставя вместо скипетра простую вертикальную черту. Похожие на скипетр KPM марки использовали также фабрики Шумана в берлинском Моабите и Шмайссера в Айзенберге.', 'Antique-marks.com и theoldstuff.com делят период на подпериоды с разным рисунком скипетра (1763–1780, 1780–1790, 1790–1800 и т. д.), но описания этих рисунков в открытых источниках нет — по ним не датируем. Английская Википедия пишет, что поначалу на расписном фарфоре марку ставили коричневой краской; другим источником это не подтверждено. Демминский музей в одной записи (Inv. 2025-HV-004) датирует скипетр с KPM уже 1832–1840 годами — расходится с общепринятой границей 1837 года. Конец периода, 1837 год, при перепроверке подтвердился только одним открытым справочником; музейного источника с этой границей не нашлось.', 30, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел о скипетре; статья, раздел об изменениях марки; статья, раздел «The painting marks»', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок, третий пункт', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел Sceptre', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O347076/' order by created_at, id limit 1), 'Marks and inscriptions', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3933347' order by created_at, id limit 1), 'описание предмета, Inv. KD2917 (1768)', array['placement', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3955474' order by created_at, id limit 1), 'описание предмета, Inv. KD3181', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3922536' order by created_at, id limit 1), 'описание предмета, Inv. 2025-HV-003 (1836)', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Zeptermarke»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/related/silesia/waldenburg-01/' order by created_at, id limit 1), 'история фабрики Кристера', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://porcelainmarksandmore.com/germany/thuringia/eisenberg-06/index.php' order by created_at, id limit 1), 'история фабрики Шмайссера', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3961536' order by created_at, id limit 1), 'описание предмета, Inv. 2025-HV-004', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837'), 'Основания фактов (конвейер контента, план 3):
— The KPM stamp and its history, статья, раздел о скипетре [years, description]: «When Friedrich the Great purchased the manufactory from the Berlin merchant Johann Ernst Gotzkowsky more than 255 years ago, he literally left his mark on the porcelain.»
— The KPM stamp and its history, статья, раздел о скипетре [description]: «If the porcelain piece passes the test after the bisque firing, the scepter is applied to the porcelain with blue underglaze paint. Only then is it glazed and fired a second time»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «The slight variations in the early days were mainly due to the apprentices, who applied the logo with a brush»
— Berlin Porcelain Marks, список марок, третий пункт [years, description]: «1763 to 1837 -- Berlin porcelain was marked with the sceptre mark in blue under glaze. The Berlin sceptre mark was introduced when Frederick the Great bought the factory. In this period the sceptre was shown with a horizontal bar.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years]: «In 1837, the letters KPM were added to protect the brand from counterfeits.»
— Vase and cover, Königliche Porzellan Manufaktur Berlin, ca. 1768 (O347076), Marks and inscriptions [description, dating]: «A sceptre, in underglaze blue»
— Große ovale Servierplatte aus dem „Kartlower Tafelservice“, 1768 (Inv. KD2917), описание предмета, Inv. KD2917 (1768) [placement, description]: «Auf der Unterseite unterglasurblaue Zeptermarke, links daneben Schleifspur einer ausgeschliffenen Marke (mutmaßlich ebenfalls eine Zeptermarke)»
— Kaffeekanne mit Strohblumendekor, 1785–1795 (Inv. KD3181), описание предмета, Inv. KD3181 [dating]: «Markiert ist das Stück auf der Unterseite mit unterglasurblauer Zeptermarke (ohne Malereimarke, daher vor 1803)»
— Ansichtengedeck mit Darstellung von Schloss Putbus, 1836 (Inv. 2025-HV-003), описание предмета, Inv. 2025-HV-003 (1836) [dating]: «Auf der Unterseite die unterglasurblaue Zeptermarke (verwendet ca. 1830–1840)»
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [description]: «Porzellane der zweiten Sortierung werden mit einem Schleifstrich auf dem Zepter markiert und grundsätzlich nicht bemalt.»
— The KPM stamp and its history, статья, раздел «The painting marks» [dating]: «Since 1803, decorated porcelain has also been marked with a painting mark.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [description]: «Straight from the start Krister tried to catch customers by imitating the item style and base mark of the Königliche Porzellan-Manufaktur (KPM) in Berlin. Being very cautious, he decided to use a simple vertical bar instead of a sceptre.»
— Eisenberg: Porzellanmanufaktur J. Schmeisser, история фабрики Шмайссера [description]: «they later also used a mark similar to the K.P.M. Berlin scepter mark. The version used by Schmeisser however is also very similar to the one used by the Schumann factory from Berlin-Moabit.»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [dating]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»

Проверка: Независимая проверка годов (2026-12-08): 1763–1837; источники проверяющего: antique-marks.com, theoldstuff.com. Начало 1763 (покупка мануфактуры Фридрихом II) бесспорно, подтверждается и сайтом KPM. Конец 1837 — только по antique-marks (появление букв KPM под скипетром); theoldstuff даёт подварианты по десятилетиям. Музейного источника с границей 1837 не найдено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1763-1837') and note = 'Основания фактов (конвейер контента, план 3):
— The KPM stamp and its history, статья, раздел о скипетре [years, description]: «When Friedrich the Great purchased the manufactory from the Berlin merchant Johann Ernst Gotzkowsky more than 255 years ago, he literally left his mark on the porcelain.»
— The KPM stamp and its history, статья, раздел о скипетре [description]: «If the porcelain piece passes the test after the bisque firing, the scepter is applied to the porcelain with blue underglaze paint. Only then is it glazed and fired a second time»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «The slight variations in the early days were mainly due to the apprentices, who applied the logo with a brush»
— Berlin Porcelain Marks, список марок, третий пункт [years, description]: «1763 to 1837 -- Berlin porcelain was marked with the sceptre mark in blue under glaze. The Berlin sceptre mark was introduced when Frederick the Great bought the factory. In this period the sceptre was shown with a horizontal bar.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years]: «In 1837, the letters KPM were added to protect the brand from counterfeits.»
— Vase and cover, Königliche Porzellan Manufaktur Berlin, ca. 1768 (O347076), Marks and inscriptions [description, dating]: «A sceptre, in underglaze blue»
— Große ovale Servierplatte aus dem „Kartlower Tafelservice“, 1768 (Inv. KD2917), описание предмета, Inv. KD2917 (1768) [placement, description]: «Auf der Unterseite unterglasurblaue Zeptermarke, links daneben Schleifspur einer ausgeschliffenen Marke (mutmaßlich ebenfalls eine Zeptermarke)»
— Kaffeekanne mit Strohblumendekor, 1785–1795 (Inv. KD3181), описание предмета, Inv. KD3181 [dating]: «Markiert ist das Stück auf der Unterseite mit unterglasurblauer Zeptermarke (ohne Malereimarke, daher vor 1803)»
— Ansichtengedeck mit Darstellung von Schloss Putbus, 1836 (Inv. 2025-HV-003), описание предмета, Inv. 2025-HV-003 (1836) [dating]: «Auf der Unterseite die unterglasurblaue Zeptermarke (verwendet ca. 1830–1840)»
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [description]: «Porzellane der zweiten Sortierung werden mit einem Schleifstrich auf dem Zepter markiert und grundsätzlich nicht bemalt.»
— The KPM stamp and its history, статья, раздел «The painting marks» [dating]: «Since 1803, decorated porcelain has also been marked with a painting mark.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [description]: «Straight from the start Krister tried to catch customers by imitating the item style and base mark of the Königliche Porzellan-Manufaktur (KPM) in Berlin. Being very cautious, he decided to use a simple vertical bar instead of a sceptre.»
— Eisenberg: Porzellanmanufaktur J. Schmeisser, история фабрики Шмайссера [description]: «they later also used a mark similar to the K.P.M. Berlin scepter mark. The version used by Schmeisser however is also very similar to the one used by the Schumann factory from Berlin-Moabit.»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [dating]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»

Проверка: Независимая проверка годов (2026-12-08): 1763–1837; источники проверяющего: antique-marks.com, theoldstuff.com. Начало 1763 (покупка мануфактуры Фридрихом II) бесспорно, подтверждается и сайтом KPM. Конец 1837 — только по antique-marks (появление букв KPM под скипетром); theoldstuff даёт подварианты по десятилетиям. Музейного источника с границей 1837 не найдено.');

-- Марка kpm/krasnaya-derzhava-kpm-s-1832

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'krasnaya-derzhava-kpm-s-1832', 'Живописная марка: держава над K.P.M.', 'K.P.M.', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'stamp'::mark_type,
  array['red']::text[], array['cross', 'monogram']::text[], 1832, null, 'живописная марка (Malereimarke)', false, 'medium'::confidence_level,
  'Надглазурный штамп на дне рядом со скипетром или под ним; иногда — в ободке ножки.', 'Держава — шар с крестом наверху — над буквами K.P.M., оттиснутая красной (железной красной) краской поверх глазури. Это не знак фабрики, а живописная марка: её ставят на предмет, расписанный на самой мануфактуре, обычно рядом с синим подглазурным скипетром. По официальному сайту KPM, цвет державы говорит о виде декора: красная — цветочная роспись, а также раскрашенные фигуры и пейзажи; зелёная — декор без цветов (золотой или платиновый край, монограммы); синяя — краски большого огня; чёрная — печатный декор. Живописными марками мануфактура отмечает расписной фарфор с 1803 года, но форма державы с K.P.M. в источниках появляется с 1832 года.', 'Красная держава с K.P.M. рядом со скипетром без букв или со скипетром над KPM указывает на роспись не ранее 1832 года. Сама по себе держава эпоху не определяет: её ставят и сегодня, поэтому датируют по подглазурной марке рядом. Theoldstuff.com выделяет вариант 1832–1892 годов и отдельный более поздний рисунок.', 'По немецкой Википедии, живописная марка подтверждает подлинность росписи: расписанный предмет без державы, за немногими исключениями, расписан не на мануфактуре. Исключения перечисляет официальный сайт: например, ручки столовых приборов и декоративные тарелки с неглазурованным дном получают только скипетр.', null, 'Начало периода — 1832 год — дают Демминский музей и theoldstuff.com; antique-marks.com подписывает изображение этой марки «Berlin KPM Mark 1832». Официальный сайт пишет о живописных марках с 1803 года, не уточняя их вида в ранний период. Конечной даты нет: держава используется и сейчас, но её рисунок менялся (theoldstuff.com: вариант 1832–1892, красная марка до 1992 года, современная — с 1993 года); эти подпериоды подтверждены только одним вторичным источником.', 40, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3961536' order by created_at, id limit 1), 'описание предмета, Inv. 2025-HV-004', array['years', 'description', 'placement', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1, подпись «KPM red mark»', array['years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'изображение berlin-1832-on.jpg, подпись (alt)', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел «The painting marks»; статья, раздел «The painting marks», Red; статья, раздел «The painting marks», Green; статья, раздел «Exceptions»', array['description', 'placement', 'fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Malereimarken»', array['fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O344433/' order by created_at, id limit 1), 'Marks and inscriptions', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3933355' order by created_at, id limit 1), 'описание предмета, Inv. KD2934a', array['placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832'), 'Основания фактов (конвейер контента, план 3):
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years, description, placement]: «darunter aufglasurrot gestempelter Reichsapfel über “K.P.M.” (Malereimarke für Blumendekor)»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years, dating]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1, подпись «KPM red mark» [years, dating]: «KPM 1832 - 1892 red decoration mark»
— Berlin Porcelain Marks, изображение berlin-1832-on.jpg, подпись (alt) [years]: «Berlin KPM Mark 1832»
— The KPM stamp and its history, статья, раздел «The painting marks» [description, placement]: «Since 1803, decorated porcelain has also been marked with a painting mark. Today, this stamp, in the form of an imperial orb, is usually placed next to the scepter.»
— The KPM stamp and its history, статья, раздел «The painting marks», Red [description]: «Red: A red imperial orb marks the porcelains decorated with floral paintings. However, colored figures and landscape paintings also receive the red stamp.»
— The KPM stamp and its history, статья, раздел «The painting marks», Green [description]: «If porcelain pieces are decorated without floral painting, for example with a gold or platinum border, color decorations or monograms, the imperial orb is stamped in green.»
— The KPM stamp and its history, статья, раздел «Exceptions» [fakes]: «Cutlery handles and decorative plates whose underside is not glazed are also only marked with the sceptre.»
— Königliche Porzellan-Manufaktur Berlin, раздел «Malereimarken» [fakes]: «Befindet sich kein Reichsapfel auf dem Porzellan, wurde das Stück mit wenigen Ausnahmen [ 21 ] nicht in der Manufaktur bemalt.»
— Cup and saucer, Königliche Porzellan Manufaktur Berlin, first half of 19th century (O344433), Marks and inscriptions [description, placement]: «A sceptre in blue and ''KPM'' (Königliche Porzellan Manufaktur) in blue, and benearth an orb and ''KPM'' in red»
— Teller mit ländlicher Idylle, 1837–1844 (Inv. KD2934a), описание предмета, Inv. KD2934a [placement]: «darunter die aufglasurrote Malermarke mit dem Reichsapfel über “K.P.M.”»

Проверка: Независимая проверка годов (2026-12-08): 1832–н. в.; источники проверяющего: antique-marks.com, kpm-berlin.com, theoldstuff.com. 1832 дают только theoldstuff и подпись к картинке antique-marks (саму картинку открыть не удалось, соответствие «1832 = красная держава над K.P.M.» глазами не проверено). Сайт KPM говорит о живописных марках с 1803, без описания формы. Christie''s lot 4000544 (сервиз ок. 1844–1870) упоминает «PRINTED IRON-RED ORB AND KPM MARKS» — марка точно в ходу в середине XIX в. Ранний рисунок theoldstuff ограничивает 1892 годом; красная держава с KPM в целом используется до сих пор.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'krasnaya-derzhava-kpm-s-1832') and note = 'Основания фактов (конвейер контента, план 3):
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years, description, placement]: «darunter aufglasurrot gestempelter Reichsapfel über “K.P.M.” (Malereimarke für Blumendekor)»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years, dating]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1, подпись «KPM red mark» [years, dating]: «KPM 1832 - 1892 red decoration mark»
— Berlin Porcelain Marks, изображение berlin-1832-on.jpg, подпись (alt) [years]: «Berlin KPM Mark 1832»
— The KPM stamp and its history, статья, раздел «The painting marks» [description, placement]: «Since 1803, decorated porcelain has also been marked with a painting mark. Today, this stamp, in the form of an imperial orb, is usually placed next to the scepter.»
— The KPM stamp and its history, статья, раздел «The painting marks», Red [description]: «Red: A red imperial orb marks the porcelains decorated with floral paintings. However, colored figures and landscape paintings also receive the red stamp.»
— The KPM stamp and its history, статья, раздел «The painting marks», Green [description]: «If porcelain pieces are decorated without floral painting, for example with a gold or platinum border, color decorations or monograms, the imperial orb is stamped in green.»
— The KPM stamp and its history, статья, раздел «Exceptions» [fakes]: «Cutlery handles and decorative plates whose underside is not glazed are also only marked with the sceptre.»
— Königliche Porzellan-Manufaktur Berlin, раздел «Malereimarken» [fakes]: «Befindet sich kein Reichsapfel auf dem Porzellan, wurde das Stück mit wenigen Ausnahmen [ 21 ] nicht in der Manufaktur bemalt.»
— Cup and saucer, Königliche Porzellan Manufaktur Berlin, first half of 19th century (O344433), Marks and inscriptions [description, placement]: «A sceptre in blue and ''KPM'' (Königliche Porzellan Manufaktur) in blue, and benearth an orb and ''KPM'' in red»
— Teller mit ländlicher Idylle, 1837–1844 (Inv. KD2934a), описание предмета, Inv. KD2934a [placement]: «darunter die aufglasurrote Malermarke mit dem Reichsapfel über “K.P.M.”»

Проверка: Независимая проверка годов (2026-12-08): 1832–н. в.; источники проверяющего: antique-marks.com, kpm-berlin.com, theoldstuff.com. 1832 дают только theoldstuff и подпись к картинке antique-marks (саму картинку открыть не удалось, соответствие «1832 = красная держава над K.P.M.» глазами не проверено). Сайт KPM говорит о живописных марках с 1803, без описания формы. Christie''s lot 4000544 (сервиз ок. 1844–1870) упоминает «PRINTED IRON-RED ORB AND KPM MARKS» — марка точно в ходу в середине XIX в. Ранний рисунок theoldstuff ограничивает 1892 годом; красная держава с KPM в целом используется до сих пор.');

-- Марка kpm/skipetr-nad-kpm-1837-1844

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'skipetr-nad-kpm-1837-1844', 'Скипетр над буквами KPM', 'KPM', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter', 'monogram']::text[], 1837, 1844, null, false, 'medium'::confidence_level,
  'На дне: синий скипетр, под ним синие буквы KPM; ниже или рядом часто стоит красная держава с K.P.M.', 'Синий подглазурный скипетр, под которым теми же синими чернилами напечатаны буквы KPM — сокращение названия Королевской фарфоровой мануфактуры. Буквы добавили к скипетру, чтобы защитить знак от подделок. На расписных предметах этого времени под маркой обычно стоит красная надглазурная держава с K.P.M., а рядом — мелкие знаки живописца и оттиснутые цифры формовщика. Важно не путать синие подглазурные буквы KPM под скипетром с красными K.P.M. под державой — это разные марки.', 'Скипетр с синими буквами KPM под ним датирует изготовление 1837–1844 годами. В конце 1844 года вместо скипетра в марку ввели орла, так что предмет с этой маркой не позже 1844 года.', null, 'Фабрика Кристера в Вальденбурге тоже ставила буквы KPM (Krister Porzellan Manufaktur) — под вертикальной чертой вместо скипетра — и отстояла их в суде против берлинской мануфактуры. Черта без навершия и поперечин отличает вальденбургскую марку.', 'Годы 1837–1844 дают Демминский музей («Markenperiode 1837–1844»), V&A (чашка с такой маркой датирована 1837–1844), antique-marks.com и theoldstuff.com; английская Википедия называет 1837 год. Расхождение: в записи Демминского музея Inv. 2025-HV-004 скипетр с KPM и красная держава датированы 1832 — около 1840 года. Аукционный дом Stahl показывает эту марку на блюдце, датированном около 1844–1847 годов, — марка могла встречаться и после 1844 года.', 50, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3933355' order by created_at, id limit 1), 'описание предмета, Inv. KD2934a', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок', array['years', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел Sceptre', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O345782/' order by created_at, id limit 1), 'Marks and inscriptions; дата 1837-1844', array['years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O277534/' order by created_at, id limit 1), 'Marks and inscriptions (ca. 1840)', array['description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/related/silesia/waldenburg-01/' order by created_at, id limit 1), 'история фабрики Кристера', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/3961536' order by created_at, id limit 1), 'описание предмета, Inv. 2025-HV-004', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844'), 'Основания фактов (конвейер контента, план 3):
— Teller mit ländlicher Idylle, 1837–1844 (Inv. KD2934a), описание предмета, Inv. KD2934a [years, description, placement]: «unterglasurblaue Manufakturmarke mit dem Zepter über dem Schriftzug “KPM” (Markenperiode 1837–1844)»
— Berlin Porcelain Marks, список марок [years, inscription]: «1837 to 1844 -- the initials ''KPM'' were added to the Berlin sceptre mark (KPM stands for Königliche Porzellan Manufaktur'').»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «1837 - 1844 KPM scepter mark»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years, description]: «In 1837, the letters KPM were added to protect the brand from counterfeits.»
— Cup and saucer, Königliche Porzellan Manufaktur Berlin, 1837–1844 (O345782), Marks and inscriptions; дата 1837-1844 [years, placement]: «''KPM'' under a royal orb»
— Plate, Königliche Porzellan Manufaktur Berlin, ca. 1840 (O277534), Marks and inscriptions (ca. 1840) [description, inscription]: «A sceptre above ''KPM'', printed in blue»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [description]: «When KPM Berlin shortly afterwards added the initials "KPM" to their mark, Krister also added these letters (for Krister Porzellan Manufaktur ) and successfully defended them even after the KPM Berlin tried to stop him via court decision.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [dating]: «From the end of 1844 onwards, the KPM Berlin changed the strategy and introduced the imperial eagle with sceptre and orb over the initials ''KPM''.»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»

Проверка: Независимая проверка годов (2026-12-08): 1837–1844; источники проверяющего: antique-marks.com, auktionshaus-stahl.de, theoldstuff.com. Два справочника сходятся на 1837–1844. Аукцион Stahl показывает скипетр над KPM на блюдце ок. 1844–1847 (в паре с чашкой с орлом): марка могла встречаться и после 1844. theoldstuff также даёт «KPM scepter 1830 - 1840 mark»; Kovels (по выдаче поиска, страница не открылась) — «initials used in mark, 1823-1847», не проверено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-1837-1844') and note = 'Основания фактов (конвейер контента, план 3):
— Teller mit ländlicher Idylle, 1837–1844 (Inv. KD2934a), описание предмета, Inv. KD2934a [years, description, placement]: «unterglasurblaue Manufakturmarke mit dem Zepter über dem Schriftzug “KPM” (Markenperiode 1837–1844)»
— Berlin Porcelain Marks, список марок [years, inscription]: «1837 to 1844 -- the initials ''KPM'' were added to the Berlin sceptre mark (KPM stands for Königliche Porzellan Manufaktur'').»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «1837 - 1844 KPM scepter mark»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years, description]: «In 1837, the letters KPM were added to protect the brand from counterfeits.»
— Cup and saucer, Königliche Porzellan Manufaktur Berlin, 1837–1844 (O345782), Marks and inscriptions; дата 1837-1844 [years, placement]: «''KPM'' under a royal orb»
— Plate, Königliche Porzellan Manufaktur Berlin, ca. 1840 (O277534), Marks and inscriptions (ca. 1840) [description, inscription]: «A sceptre above ''KPM'', printed in blue»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [description]: «When KPM Berlin shortly afterwards added the initials "KPM" to their mark, Krister also added these letters (for Krister Porzellan Manufaktur ) and successfully defended them even after the KPM Berlin tried to stop him via court decision.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [dating]: «From the end of 1844 onwards, the KPM Berlin changed the strategy and introduced the imperial eagle with sceptre and orb over the initials ''KPM''.»
— Gedeck (zweiteilig), Dekor „Streublumen“, 1832–1840 (Inv. 2025-HV-004), описание предмета, Inv. 2025-HV-004 [years]: «Die Kombination der unterglasurblauen Zeptermarke mit der Buchstabenfolge “KPM” und dem ab 1832 eingeführten roten Reichsapfel belegt die vollständige Ausformung und Dekoration in der Berliner Manufaktur zwischen 1832 und ca. 1840.»

Проверка: Независимая проверка годов (2026-12-08): 1837–1844; источники проверяющего: antique-marks.com, auktionshaus-stahl.de, theoldstuff.com. Два справочника сходятся на 1837–1844. Аукцион Stahl показывает скипетр над KPM на блюдце ок. 1844–1847 (в паре с чашкой с орлом): марка могла встречаться и после 1844. theoldstuff также даёт «KPM scepter 1830 - 1840 mark»; Kovels (по выдаче поиска, страница не открылась) — «initials used in mark, 1823-1847», не проверено.');

-- Марка kpm/orel-nad-kpm-1844-1847

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'orel-nad-kpm-1844-1847', 'Орёл со скипетром и державой над KPM', 'KPM', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['eagle', 'scepter', 'monogram']::text[], 1844, 1847, null, false, 'low'::confidence_level,
  null, 'Синяя подглазурная марка, в которой место скипетра занимает прусский орёл, держащий скипетр и державу; под орлом — буквы KPM. Официальный сайт мануфактуры объясняет появление орла волной подражаний в XIX веке: королевский герб должен был подчеркнуть, что фарфор королевский. От круглой печати 1847–1870 годов эта марка отличается отсутствием кольца с надписью: орёл стоит прямо над буквами.', 'Орёл над буквами KPM без кольцевой надписи указывает на 1844–1847 годы. Sotheby''s датирует супницу с такой маркой около 1844–1847 годов.', 'Antique-marks.com предупреждает: эту марку недавно использовала неустановленная фабрика на плохо отформованном и небрежно расписанном фарфоре. Качество формы и росписи здесь важнее самой марки.', 'Орла над KPM ставили и другие фабрики: Кристер в Вальденбурге — орла без скипетра и державы (марки 1845–1870 годов часто нарочно размыты), фабрика в Кёнигсцельте — орла со скипетром и державой и тоже с буквами KPM. Отдельно встречается орёл с державой и скипетром над MADE IN GERMANY, в том числе оттиснутый на расписных пластинах; его производитель не установлен, и к берлинской мануфактуре он не относится.', 'Все источники с годами вторичные, но независимо друг от друга сходятся: antique-marks.com — 1844–1847, Porcelain Marks & More — «с конца 1844 года», Sotheby''s — предмет около 1844–1847. Официальный сайт KPM и английская Википедия упоминают орла в марке без точных лет. Музейного предмета с этой маркой не нашли.', 60, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок', array['years', 'description', 'fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/related/silesia/waldenburg-01/' order by created_at, id limit 1), 'история фабрики Кристера; марка 0207-009-01-05', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://www.sothebys.com/en/auctions/ecatalogue/2014/interiors-mellon-n09247/lot.477.html' order by created_at, id limit 1), 'описание лота 477; заголовок лота 477', array['dating', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел об изменениях марки', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел Sceptre', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/multiverse/mv-germany/m090639/' order by created_at, id limit 1), 'комментарий к марке M090639', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847'), 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок [years, description, fakes]: «1844 to 1847 -- the sceptre in the above mark was replaced by an eagle holding a sceptre and a globe. Be aware of objects offered with this type of mark as it was recently used by an unknown factory producing porcelain which is poorly modelled and badly decorated.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [years, description]: «From the end of 1844 onwards, the KPM Berlin changed the strategy and introduced the imperial eagle with sceptre and orb over the initials ''KPM''. Krister followed up with an own version of the mark, omitting the scepter and orb.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, марка 0207-009-01-05 [description]: «Used between 1845 and 1870. This type is often very blurred, presumably on purpose, making it hard to hold apart KPM Berlin and Krister marks.»
— A KPM lettuce tureen and cover circa 1844-47 (lot 477, sale N09247), описание лота 477 [dating, description]: «KPM eagle mark in underglaze-blue.»
— A KPM lettuce tureen and cover circa 1844-47 (lot 477, sale N09247), заголовок лота 477 [dating]: «A KPM lettuce tureen and cover circa 1844-47»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «the Prussian eagle was used to evoke royal authority.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [description]: «A few years later, the royal Prussian eagle became part of the trademark.»
— Mark view M090639 (eagle with orb and sceptre), комментарий к марке M090639 [description]: «An eagle with orb and sceptre is of course often claimed to be either KPM Berlin or Porzellanfabrik Königszelt ; those however both came with the letters "KPM".»
— Mark view M090639 (eagle with orb and sceptre), комментарий к марке M090639 [description]: «The version shown here is (as far as I know) never was positively identified and can also be found as impressed version, especially often on decorated porcelain plaques which come with the same nonsensical claims of manufacture.»

Проверка: Независимая проверка годов (2026-12-08): 1844–1847; источники проверяющего: antique-marks.com, auktionshaus-stahl.de. antique-marks предупреждает о современных подделках с этой маркой. Датировка аукциона Stahl, вероятно, сама выведена из марки, поэтому независимость второго источника ограничена.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'orel-nad-kpm-1844-1847') and note = 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок [years, description, fakes]: «1844 to 1847 -- the sceptre in the above mark was replaced by an eagle holding a sceptre and a globe. Be aware of objects offered with this type of mark as it was recently used by an unknown factory producing porcelain which is poorly modelled and badly decorated.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, история фабрики Кристера [years, description]: «From the end of 1844 onwards, the KPM Berlin changed the strategy and introduced the imperial eagle with sceptre and orb over the initials ''KPM''. Krister followed up with an own version of the mark, omitting the scepter and orb.»
— Waldenburg (Wałbrzych): Krister Porzellan-Manufaktur, марка 0207-009-01-05 [description]: «Used between 1845 and 1870. This type is often very blurred, presumably on purpose, making it hard to hold apart KPM Berlin and Krister marks.»
— A KPM lettuce tureen and cover circa 1844-47 (lot 477, sale N09247), описание лота 477 [dating, description]: «KPM eagle mark in underglaze-blue.»
— A KPM lettuce tureen and cover circa 1844-47 (lot 477, sale N09247), заголовок лота 477 [dating]: «A KPM lettuce tureen and cover circa 1844-47»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «the Prussian eagle was used to evoke royal authority.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [description]: «A few years later, the royal Prussian eagle became part of the trademark.»
— Mark view M090639 (eagle with orb and sceptre), комментарий к марке M090639 [description]: «An eagle with orb and sceptre is of course often claimed to be either KPM Berlin or Porzellanfabrik Königszelt ; those however both came with the letters "KPM".»
— Mark view M090639 (eagle with orb and sceptre), комментарий к марке M090639 [description]: «The version shown here is (as far as I know) never was positively identified and can also be found as impressed version, especially often on decorated porcelain plaques which come with the same nonsensical claims of manufacture.»

Проверка: Независимая проверка годов (2026-12-08): 1844–1847; источники проверяющего: antique-marks.com, auktionshaus-stahl.de. antique-marks предупреждает о современных подделках с этой маркой. Датировка аукциона Stahl, вероятно, сама выведена из марки, поэтому независимость второго источника ограничена.');

-- Марка kpm/pechat-s-orlom-1847-1870

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'pechat-s-orlom-1847-1870', 'Круглая печать с прусским орлом (Pfennigmarke)', 'KOENIGLICHE PORZELLAN MANUFAKTUR', 'Королевская фарфоровая мануфактура', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['eagle', 'scepter']::text[], 1847, 1870, '«пфенниговая» марка', false, 'medium'::confidence_level,
  'На дне; с 1849 года — под синим скипетром. На расписных предметах рядом стоит красная держава с KPM.', 'Круглая синяя подглазурная печать, похожая на монету: в центре прусский орёл, по кругу — надпись с названием Королевской фарфоровой мануфактуры. В немецкой литературе её называют «пфенниговой маркой» (Pfennigmarke). Сначала печать ставили одну, затем под синим скипетром: скипетр сверху, круглая печать под ним. На расписных предметах рядом бывает красная надглазурная держава с буквами KPM. Написание надписи в источниках разное: V&A приводит «KOENIGLICHE PORZELLAN MANUFAKTUR», antique-marks.com — сокращённое «KOENIGL. PORZELLAN MANUFAKTUR». От орла над KPM 1844–1847 годов печать отличается кольцом с надписью вокруг орла.', 'Печать с орлом указывает на 1847–1870 годы. Печать под скипетром, по Демминскому музею, вводят с 1849 года, и в 1870 году её сменяет держава — так что сочетание «скипетр над печатью» датирует предмет 1849–1870 годами. Печать без скипетра theoldstuff.com относит к 1847–1849 годам.', null, 'Берлинская фабрика Ф. А. Шумана в Моабите тоже ставила синюю подглазурную марку с орлом — с буквами SPM или FAS — и «пфенниговую» марку синего или хромово-зелёного цвета (по собранию Музея Митте, 1864–1880 годы). Буквы SPM или FAS под орлом и хромово-зелёный цвет указывают на Шумана; синюю «пфенниговую» марку Шумана сверяйте с изображениями в справочнике.', 'Конечный год расходится: theoldstuff.com датирует печать с орлом 1847–1849 годами, antique-marks.com — 1847–1870 (подписи изображений: «Seal Mark» 1847–1849 и «Seal Mark with Sceptre» 1849–1870), Демминский музей — печать под скипетром с 1849 по 1870 год. Тарелка V&A с такой печатью датирована около 1853 года, лот Sotheby''s с «Pfennigmarke» — около 1847–1849. Начальный год 1847 подтверждают только вторичные источники.', 70, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/4378106' order by created_at, id limit 1), 'описание предмета, Inv. 2025-TR-027', array['years', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O228449/' order by created_at, id limit 1), 'Marks and inscriptions (ca. 1853)', array['inscription', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок; изображение berlin-1849-70.jpg, подпись (alt)', array['years', 'description', 'inscription', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://sothebys.com/en/auctions/ecatalogue/2007/european-ceramics-glass-silver-and-vertu-w07650/lot.54.html' order by created_at, id limit 1), 'описание лота 54; заголовок лота 54', array['dating', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/1810383' order by created_at, id limit 1), 'описание собрания, Inv. K-Schum 1', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870'), 'Основания фактов (конвейер контента, план 3):
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years, dating, placement]: «Auf der Unterseite des Standbodens befindet sich die unterglasurblaue Herstellermarke der KPM Berlin (Zepter), darunter die ebenfalls unterglasurblaue sogenannte Pfennigmarke (preußischer Adler).»
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years, dating]: «wobei sich die Entstehungszeit durch die Verwendung der ab 1849 eingeführten und 1870 durch den Reichsapfel abgelösten Pfennigmarke exakt eingrenzen lässt.»
— Plate, Berlin, ca. 1853 (O228449), Marks and inscriptions (ca. 1853) [inscription, description, dating]: «Marked with a Prussian eagle within a band inscribed ''KOENIGLICHE PORZELLAN MANUFAKTUR''»
— Berlin Porcelain Marks, список марок [years, description, inscription]: «1847 to 1870 -- a circular seal was used for marking purposes. It depicted the eagle as already described and surrounded by ''KOENIGL. PORZELLAN MANUFAKTUR''»
— Berlin Porcelain Marks, изображение berlin-1849-70.jpg, подпись (alt) [dating]: «Berlin Seal Mark with Sceptre 1849»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Koenigliche Porzellan Manufaktur eagle 1847 - 1849 mark»
— A pair of Berlin chargers circa 1847-49 (lot 54, sale W07650), описание лота 54 [dating, description]: «eagle mark (Pfennigmarke) in underglaze-blue, orb and "KPM" stencilled in iron-red»
— A pair of Berlin chargers circa 1847-49 (lot 54, sale W07650), заголовок лота 54 [dating]: «A pair of Berlin chargers circa 1847-49»
— Kaffee- und Teeservice „Koralle“, F. A. Schumann (Inv. K-Schum 1), описание собрания, Inv. K-Schum 1 [description]: «Kanne und Stövchen haben auf der Unterseite eine blaue Unterglasurmarke: Adlermotiv, darunter die Großbuchstaben "SPM" (Markentafel Nr. 3 nach Ponert 1993)»
— Kaffee- und Teeservice „Koralle“, F. A. Schumann (Inv. K-Schum 1), описание собрания, Inv. K-Schum 1 [description]: «Alle Objekte haben dieselbe Unterglasurmarke: Pfennigmarke in Blau oder Chromgrün (Markentafel Nr. 6 nach Ponert 1993) und können von 1864 bis 1880 datiert werden.»

Проверка: Независимая проверка годов (2026-12-08): 1847–1870; источники проверяющего: antique-marks.com, theoldstuff.com. Расхождение по концу: antique-marks — круглая печать 1847–1870, но в его же таблице она делится на печать 1847–1849 и печать со скипетром 1849–1870; theoldstuff даёт для печати с орлом только 1847–1849. Christie''s lot 4000544 (сервиз «CIRCA 1844-1870 ... PRINTED PRUSSIAN EAGLE AND KPM MARKS») границ не уточняет. Название «Pfennigmarke» ни в одном открытом источнике не встретилось.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'pechat-s-orlom-1847-1870') and note = 'Основания фактов (конвейер контента, план 3):
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years, dating, placement]: «Auf der Unterseite des Standbodens befindet sich die unterglasurblaue Herstellermarke der KPM Berlin (Zepter), darunter die ebenfalls unterglasurblaue sogenannte Pfennigmarke (preußischer Adler).»
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years, dating]: «wobei sich die Entstehungszeit durch die Verwendung der ab 1849 eingeführten und 1870 durch den Reichsapfel abgelösten Pfennigmarke exakt eingrenzen lässt.»
— Plate, Berlin, ca. 1853 (O228449), Marks and inscriptions (ca. 1853) [inscription, description, dating]: «Marked with a Prussian eagle within a band inscribed ''KOENIGLICHE PORZELLAN MANUFAKTUR''»
— Berlin Porcelain Marks, список марок [years, description, inscription]: «1847 to 1870 -- a circular seal was used for marking purposes. It depicted the eagle as already described and surrounded by ''KOENIGL. PORZELLAN MANUFAKTUR''»
— Berlin Porcelain Marks, изображение berlin-1849-70.jpg, подпись (alt) [dating]: «Berlin Seal Mark with Sceptre 1849»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Koenigliche Porzellan Manufaktur eagle 1847 - 1849 mark»
— A pair of Berlin chargers circa 1847-49 (lot 54, sale W07650), описание лота 54 [dating, description]: «eagle mark (Pfennigmarke) in underglaze-blue, orb and "KPM" stencilled in iron-red»
— A pair of Berlin chargers circa 1847-49 (lot 54, sale W07650), заголовок лота 54 [dating]: «A pair of Berlin chargers circa 1847-49»
— Kaffee- und Teeservice „Koralle“, F. A. Schumann (Inv. K-Schum 1), описание собрания, Inv. K-Schum 1 [description]: «Kanne und Stövchen haben auf der Unterseite eine blaue Unterglasurmarke: Adlermotiv, darunter die Großbuchstaben "SPM" (Markentafel Nr. 3 nach Ponert 1993)»
— Kaffee- und Teeservice „Koralle“, F. A. Schumann (Inv. K-Schum 1), описание собрания, Inv. K-Schum 1 [description]: «Alle Objekte haben dieselbe Unterglasurmarke: Pfennigmarke in Blau oder Chromgrün (Markentafel Nr. 6 nach Ponert 1993) und können von 1864 bis 1880 datiert werden.»

Проверка: Независимая проверка годов (2026-12-08): 1847–1870; источники проверяющего: antique-marks.com, theoldstuff.com. Расхождение по концу: antique-marks — круглая печать 1847–1870, но в его же таблице она делится на печать 1847–1849 и печать со скипетром 1849–1870; theoldstuff даёт для печати с орлом только 1847–1849. Christie''s lot 4000544 (сервиз «CIRCA 1844-1870 ... PRINTED PRUSSIAN EAGLE AND KPM MARKS») границ не уточняет. Название «Pfennigmarke» ни в одном открытом источнике не встретилось.');

-- Марка kpm/skipetr-kobaltom-1870-1945

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'skipetr-kobaltom-1870-1945', 'Скипетр кобальтом (королевский и государственный период)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter']::text[], 1870, 1945, 'до эвакуации в Зельб', true, 'medium'::confidence_level,
  'На дне; рядом на расписных предметах — живописная держава с KPM, знаки живописца, оттиснутые номера модели.', 'После отказа от печати с орлом мануфактура вернулась к одному синему подглазурному скипетру. По antique-marks.com, у скипетра этого периода поперечина диагональная, а не горизонтальная, как до 1837 года. Музейные описания предметов 1903–1914 годов называют синий скипетр и рядом — отдельную живописную державу с буквами KPM; на предметах второго сорта под скипетром процарапан или прошлифован штрих. В музейных описаниях встречаются также номер модели и буквенный знак года (Jahresbuchstabe). После 1918 года, когда мануфактура стала государственной, знак не изменили: скипетр и буквы KPM сохранили.', 'Синий скипетр без кольцевой печати под ним и рядом держава с KPM — признаки изделия после 1870 года. Отличить королевский период от государственного (после 1918 года) по скипетру нельзя: смотрите на модель, декор, дополнительные знаки. Знак второго сорта — штрих под скипетром или по нему.', null, 'Кранихфельдская фарфоровая мануфактура Рейнхарда Роте в 1903–1910 годах оттискивала KPM под стилизованным скипетром; суд по иску берлинской мануфактуры признал марку обманной, и фабрика закрылась в 1910 году.', 'Начало периода — 1870 год — дают antique-marks.com и theoldstuff.com; Демминский музей подтверждает, что в 1870 году сменили «пфенниговую» печать. Конец периода связан с эвакуацией в Зельб (с 1944 года — марка со «S») и не указан ни одним источником точно; antique-marks.com подписывает изображение 1870–1945. Расхождение: Музей замка Йевер описывает на блюдце около 1900 года «скипетр над KPM» синим под глазурью — возможно, буквы под скипетром в этот период тоже встречаются.', 80, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок; изображение berlin-1870-45.jpg, подпись (alt)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/4378106' order by created_at, id limit 1), 'описание предмета, Inv. 2025-TR-027', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/2947202' order by created_at, id limit 1), 'описание предмета (1914)', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/1436069' order by created_at, id limit 1), 'описание предмета, Inv. C 7302', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/1436048' order by created_at, id limit 1), 'описание предмета (1903)', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Geschichte», 1918', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://www.lempertz.com/en/academy/50-years-of-innovation-under-the-sign-of-the-scepter.html' order by created_at, id limit 1), 'статья, первый абзац', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), (select id from reference_sources where url = 'https://www.porcelainmarksandmore.com/germany/saxony/kranichfeld-01/index.php' order by created_at, id limit 1), 'история фабрики; марка 0109-008-01-01', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945'), 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок [years, description]: «From 1870 -- the Berlin Sceptre mark was re-introduced, but with a diagonal bar instead of the earlier horizontal one.»
— Berlin Porcelain Marks, изображение berlin-1870-45.jpg, подпись (alt) [years]: «Berlin Sceptre Mark 1870»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM Berlin scepter mark used from 1870 onwards»
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years]: «wobei sich die Entstehungszeit durch die Verwendung der ab 1849 eingeführten und 1870 durch den Reichsapfel abgelösten Pfennigmarke exakt eingrenzen lässt.»
— Kuchenteller der Dampfyacht HOHENZOLLERN, 1914, описание предмета (1914) [description, placement]: «Auf der Unterseite befinden sich die Zeptermarke in Blau, der Reichsapfel mit Aufschrift "KPM", "1914", "XII", "a" und "16".»
— Wandteller Nachtreiher (Inv. C 7302), описание предмета, Inv. C 7302 [description, dating]: «Am Boden: blaue Zeptermarke, Porzellan-Manufaktur Berlin, Modellnummer 7949, Jahresbuchstabe M (1912)»
— Vase mit Margeritendekor und Schmetterlingen, 1903, описание предмета (1903) [description, dating]: «Am Boden: blaue Zeptermarke, darunter geritzter Strich (2. Wahl)»
— Königliche Porzellan-Manufaktur Berlin, раздел «Geschichte», 1918 [dating]: «Mit dem Ende der Monarchie im Jahr 1918 wurde die KPM zur Staatlichen Porzellan-Manufaktur Berlin. Das Signet KPM und die Zeptermarke blieben allerdings erhalten.»
— 50 years of innovation under the sign of the scepter. Porcelain of KPM Berlin 1918–1968, статья, первый абзац [dating]: «the old electoral Brandenburg scepter was retained as the company’s signet»
— Kranichfeld: Kranichfelder Porzellan-Manufaktur (1903 until 1910), история фабрики [description]: «A court case initiated by the KPM Berlin came to the conclusion that the only factory mark used by Rothe was created with intent to deceive and therefore illegal, leading to a huge fine which forced the factory to close in 1910.»
— Kranichfeld: Kranichfelder Porzellan-Manufaktur (1903 until 1910), марка 0109-008-01-01 [description]: «Used between 1903 and 1910, impressed "KPM" underneath a stylized scepter.»

Проверка: Независимая проверка годов (2026-12-08): 1870–1945; источники проверяющего: antique-marks.com, theoldstuff.com. Конец 1945 — только по таблице antique-marks (следующая позиция «1945-1962»); theoldstuff верхней границы не даёт. Внутри периода есть варианты: S.gr.P (Seger-Porzellan, 1882–1918 по antique-marks), военные марки 1914–1918, буква S (Зельб) с 1944.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-kobaltom-1870-1945') and note = 'Основания фактов (конвейер контента, план 3):
— Berlin Porcelain Marks, список марок [years, description]: «From 1870 -- the Berlin Sceptre mark was re-introduced, but with a diagonal bar instead of the earlier horizontal one.»
— Berlin Porcelain Marks, изображение berlin-1870-45.jpg, подпись (alt) [years]: «Berlin Sceptre Mark 1870»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM Berlin scepter mark used from 1870 onwards»
— Prunkvase im maurischen Stil, 1849–1870 (Inv. 2025-TR-027), описание предмета, Inv. 2025-TR-027 [years]: «wobei sich die Entstehungszeit durch die Verwendung der ab 1849 eingeführten und 1870 durch den Reichsapfel abgelösten Pfennigmarke exakt eingrenzen lässt.»
— Kuchenteller der Dampfyacht HOHENZOLLERN, 1914, описание предмета (1914) [description, placement]: «Auf der Unterseite befinden sich die Zeptermarke in Blau, der Reichsapfel mit Aufschrift "KPM", "1914", "XII", "a" und "16".»
— Wandteller Nachtreiher (Inv. C 7302), описание предмета, Inv. C 7302 [description, dating]: «Am Boden: blaue Zeptermarke, Porzellan-Manufaktur Berlin, Modellnummer 7949, Jahresbuchstabe M (1912)»
— Vase mit Margeritendekor und Schmetterlingen, 1903, описание предмета (1903) [description, dating]: «Am Boden: blaue Zeptermarke, darunter geritzter Strich (2. Wahl)»
— Königliche Porzellan-Manufaktur Berlin, раздел «Geschichte», 1918 [dating]: «Mit dem Ende der Monarchie im Jahr 1918 wurde die KPM zur Staatlichen Porzellan-Manufaktur Berlin. Das Signet KPM und die Zeptermarke blieben allerdings erhalten.»
— 50 years of innovation under the sign of the scepter. Porcelain of KPM Berlin 1918–1968, статья, первый абзац [dating]: «the old electoral Brandenburg scepter was retained as the company’s signet»
— Kranichfeld: Kranichfelder Porzellan-Manufaktur (1903 until 1910), история фабрики [description]: «A court case initiated by the KPM Berlin came to the conclusion that the only factory mark used by Rothe was created with intent to deceive and therefore illegal, leading to a huge fine which forced the factory to close in 1910.»
— Kranichfeld: Kranichfelder Porzellan-Manufaktur (1903 until 1910), марка 0109-008-01-01 [description]: «Used between 1903 and 1910, impressed "KPM" underneath a stylized scepter.»

Проверка: Независимая проверка годов (2026-12-08): 1870–1945; источники проверяющего: antique-marks.com, theoldstuff.com. Конец 1945 — только по таблице antique-marks (следующая позиция «1945-1962»); theoldstuff верхней границы не даёт. Внутри периода есть варианты: S.gr.P (Seger-Porzellan, 1882–1918 по antique-marks), военные марки 1914–1918, буква S (Зельб) с 1944.');

-- Марка kpm/zelenaya-derzhava-kpm-1913-1992

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'zelenaya-derzhava-kpm-1913-1992', 'Зелёная держава с KPM', 'KPM', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'stamp'::mark_type,
  array['green']::text[], array['cross', 'monogram']::text[], 1913, 1992, 'живописная марка', false, 'medium'::confidence_level,
  'Надглазурный штамп на дне рядом с синим подглазурным скипетром.', 'Держава с крестом над буквами KPM, оттиснутая зелёной краской поверх глазури, рядом с синим подглазурным скипетром. Это живописная марка: по официальному сайту мануфактуры, зелёную державу ставят на предметы с декором без цветочной росписи — золотым или платиновым краем, цветными плоскими декорами или монограммами. Так она отличается от красной державы, которой отмечают цветочную роспись, фигуры и пейзажи. На кофейнике формы «Курланд» в собрании замка Вернигероде — синий скипетр под глазурью и зелёная марка KPM на глазури.', 'Зелёная держава с KPM указывает на предмет, расписанный (обычно золотом или простым декором) на мануфактуре в 1913–1992 годах. Внутри этого периода точнее датируют по подглазурной марке: скипетр, скипетр со «S» (Зельб) или поздние варианты.', null, null, 'Годы 1913–1992 дают Музей замка Вернигероде и theoldstuff.com; theoldstuff.com также подписывает отдельный рисунок «зелёной марки до 1992 года». Откуда взят начальный год 1913, источники не объясняют. Зелёную державу ставят и сегодня (официальный сайт); theoldstuff.com ограничивает рисунок с KPM 1992 годом.', 90, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zelenaya-derzhava-kpm-1913-1992'), (select id from reference_sources where url = 'https://global.museum-digital.org/object/160534' order by created_at, id limit 1), 'описание предмета, Inv. Kg 000350', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zelenaya-derzhava-kpm-1913-1992'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zelenaya-derzhava-kpm-1913-1992'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел «The painting marks», Green', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zelenaya-derzhava-kpm-1913-1992'), 'Основания фактов (конвейер контента, план 3):
— Kaffeekanne (Form Kurland) (Inv. Kg 000350), описание предмета, Inv. Kg 000350 [years, description, placement]: «gemarkt: Unterglasur blaues Zepter sowie auf Glasur grüne KPM Marke (nach 1913 bis 1992)»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Green KPM decoration mark used in the 1913 - 1992 period»
— The KPM stamp and its history, статья, раздел «The painting marks», Green [description, dating]: «If porcelain pieces are decorated without floral painting, for example with a gold or platinum border, color decorations or monograms, the imperial orb is stamped in green.»

Проверка: Независимая проверка годов (2026-12-08): 1913–1992; источники проверяющего: kpm-berlin.com, theoldstuff.com. Годы 1913–1992 даёт только theoldstuff (вторичный справочник, без ссылок). Сайт KPM и antique-marks объясняют значение зелёной державы (декор без цветочной росписи), но лет не дают. Независимого второго источника с годами не найдено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zelenaya-derzhava-kpm-1913-1992') and note = 'Основания фактов (конвейер контента, план 3):
— Kaffeekanne (Form Kurland) (Inv. Kg 000350), описание предмета, Inv. Kg 000350 [years, description, placement]: «gemarkt: Unterglasur blaues Zepter sowie auf Glasur grüne KPM Marke (nach 1913 bis 1992)»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Green KPM decoration mark used in the 1913 - 1992 period»
— The KPM stamp and its history, статья, раздел «The painting marks», Green [description, dating]: «If porcelain pieces are decorated without floral painting, for example with a gold or platinum border, color decorations or monograms, the imperial orb is stamped in green.»

Проверка: Независимая проверка годов (2026-12-08): 1913–1992; источники проверяющего: kpm-berlin.com, theoldstuff.com. Годы 1913–1992 даёт только theoldstuff (вторичный справочник, без ссылок). Сайт KPM и antique-marks объясняют значение зелёной державы (декор без цветочной росписи), но лет не дают. Независимого второго источника с годами не найдено.');

-- Марка kpm/zheleznyy-krest-1914-1918

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'zheleznyy-krest-1914-1918', 'Железный крест рядом со скипетром', null, null, null, 'stamp'::mark_type,
  array['black', 'blue']::text[], array['cross', 'scepter']::text[], 1914, 1918, 'Первая мировая война', true, 'medium'::confidence_level,
  'На дне, рядом с синим подглазурным скипетром и красной державой с KPM.', 'Небольшой Железный крест — прусская военная награда — на дне рядом с обычными знаками мануфактуры: синим подглазурным скипетром и красной державой с буквами KPM. В описании тарелки с лесной земляникой и орехами из Музея Вольмирштедта (1914–1918) крест чёрный и стоит рядом со скипетром; theoldstuff.com знает также синий вариант креста. В собрании V&A крест («German cross») отмечен среди марок фигуры из свадебной процессии Адольфа Амберга вместе со скипетром, буквами KPM и державой.', 'Железный крест на дне рядом со скипетром относит изготовление ко времени Первой мировой войны. Theoldstuff.com датирует чёрный крест 1914–1919, синий — 1915–1918 годами.', null, 'Железный крест в росписи предмета — не марка: патриотическую посуду с таким декором в 1914–1916 годах выпускали и другие фабрики, например Rosenthal в Зельбе. Марка — только крест на дне рядом со скипетром.', 'Расхождение: V&A датирует фигуру Адольфа Амберга с «German cross» среди марок 1913–1914 годами, то есть отчасти до войны; theoldstuff.com — чёрный крест 1914–1919, синий 1915–1918; Музей Вольмирштедта датирует тарелку с чёрным крестом 1914–1918. Способ нанесения креста (под или на глазури) источники не указывают.', 100, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918'), (select id from reference_sources where url = 'https://st.museum-digital.de/object/104061' order by created_at, id limit 1), 'описание предмета, Inv. KG_6984 (1914–1918)', array['description', 'placement', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1; галерея марок, стр. 2 (?start=20)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O9193/' order by created_at, id limit 1), 'Marks and inscriptions; дата изготовления 1913-1914', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918'), (select id from reference_sources where url = 'https://rlp.museum-digital.de/object/41791' order by created_at, id limit 1), 'описание предмета', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918'), 'Основания фактов (конвейер контента, план 3):
— Porzellanteller, Motiv Walderdbeeren und Haselnüsse, 1914–1918 (Inv. KG_6984), описание предмета, Inv. KG_6984 (1914–1918) [description, placement, years]: «Auf der Rückseite ein roter Stempel: Reichskugel mit einem Kreuz, darunter stehen die Buchstaben: KPM. Daneben ein aufrechtstehendes kobaltblaues Zepter. Neben dem Zepter ein schwarzes Eisernes Kreuz.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Black cross KPM Berlin 1914 - 1919 mark»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20) [years, description]: «Blue wartime KPM Berlin 1915 - 1918 mark»
— The Bride as Europa, designed by Adolph Amberg, made 1913–1914 (O9193), Marks and inscriptions; дата изготовления 1913-1914 [description, years]: «German cross»
— The Bride as Europa, designed by Adolph Amberg, made 1913–1914 (O9193), Marks and inscriptions [description]: «Sceptre / KMP / orb»
— Tasse und Untertasse; 1914, Dekor „Eisernes Kreuz 1914“ (Inv. 1998/0002/211/1-2), описание предмета [description]: «Dekor: "Eisernes Kreuz 1914"; Prägestempel auf Boden der Tasse und der Untertasse: "Rosenthal Selb Bavaria"»

Проверка: Независимая проверка годов (2026-12-08): 1914–1918; источники проверяющего: proantic.com, theoldstuff.com. Источники только вторичные и дилерские (theoldstuff, Proantic); музейного подтверждения не найдено. Расхождения: чёрный крест 1914–1919 (theoldstuff) против 1914–1918 (Proantic); синяя военная марка у theoldstuff — 1915–1918. Форум Collectors Weekly (не открывался) упоминает 1914–1917.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'zheleznyy-krest-1914-1918') and note = 'Основания фактов (конвейер контента, план 3):
— Porzellanteller, Motiv Walderdbeeren und Haselnüsse, 1914–1918 (Inv. KG_6984), описание предмета, Inv. KG_6984 (1914–1918) [description, placement, years]: «Auf der Rückseite ein roter Stempel: Reichskugel mit einem Kreuz, darunter stehen die Buchstaben: KPM. Daneben ein aufrechtstehendes kobaltblaues Zepter. Neben dem Zepter ein schwarzes Eisernes Kreuz.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «Black cross KPM Berlin 1914 - 1919 mark»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20) [years, description]: «Blue wartime KPM Berlin 1915 - 1918 mark»
— The Bride as Europa, designed by Adolph Amberg, made 1913–1914 (O9193), Marks and inscriptions; дата изготовления 1913-1914 [description, years]: «German cross»
— The Bride as Europa, designed by Adolph Amberg, made 1913–1914 (O9193), Marks and inscriptions [description]: «Sceptre / KMP / orb»
— Tasse und Untertasse; 1914, Dekor „Eisernes Kreuz 1914“ (Inv. 1998/0002/211/1-2), описание предмета [description]: «Dekor: "Eisernes Kreuz 1914"; Prägestempel auf Boden der Tasse und der Untertasse: "Rosenthal Selb Bavaria"»

Проверка: Независимая проверка годов (2026-12-08): 1914–1918; источники проверяющего: proantic.com, theoldstuff.com. Источники только вторичные и дилерские (theoldstuff, Proantic); музейного подтверждения не найдено. Расхождения: чёрный крест 1914–1919 (theoldstuff) против 1914–1918 (Proantic); синяя военная марка у theoldstuff — 1915–1918. Форум Collectors Weekly (не открывался) упоминает 1914–1917.');

-- Марка kpm/skipetr-s-bukvoy-s-1944-1957

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'skipetr-s-bukvoy-s-1944-1957', 'Скипетр с буквой S (производство в Зельбе)', 'S', 'Selb — баварский город, куда эвакуировали производство', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter']::text[], 1944, 1957, 'эвакуация в Зельб', true, 'low'::confidence_level,
  'На дне, буква S — под скипетром.', 'Синий подглазурный скипетр с буквой S под ним. После разрушения берлинского завода бомбардировкой в ноябре 1943 года мануфактура работала в баварском Зельбе, и изделия этого производства отмечали буквой S при скипетре. Марка помогает отличить фарфор из Зельба от берлинского: theoldstuff.com приводит для берлинского производства 1945–1962 годов отдельный скипетр без буквы. На расписных предметах рядом стоит обычная живописная держава. Пишут о букве S все найденные справочники, но изображения марки в музейных описаниях не нашли.', 'Буква S под скипетром указывает на производство в Зельбе в годы эвакуации — по немецкой и английской Википедии и theoldstuff.com, 1944–1957. Граница возвращения в Берлин спорная (см. заметки).', null, null, 'Годы 1944–1957 дают немецкая и английская Википедия и theoldstuff.com; antique-marks.com описывает марку без лет. Официальный сайт KPM и статья Lempertz называют возобновление работы в Берлине 1955 годом (Lempertz: модель «Kruke» выпускали в Зельбе с ноября 1951, в Берлине — с ноября 1955), Википедия — 1957 годом. Был ли период одновременной работы двух площадок, источники не говорят.', 110, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Zeptermarke»', array['years', 'inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел Sceptre', array['years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 2 (?start=20); галерея марок, стр. 1', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://antique-marks.com/berlin-porcelain-marks.html' order by created_at, id limit 1), 'список марок', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/historie' order by created_at, id limit 1), 'хронология, 1943–1955', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), (select id from reference_sources where url = 'https://www.lempertz.com/en/academy/50-years-of-innovation-under-the-sign-of-the-scepter.html' order by created_at, id limit 1), 'статья, подпись к вазе «Kruke»', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957'), 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, inscription, description]: «In den Jahren der Auslagerung der Produktion nach Selb von 1944 bis 1957 wurde dem Zepter ein S hinzugefügt.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years, placement]: «In those years (1944–1957), the porcelain was marked with the letter “S” underneath the sceptre.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20) [years]: «KPM scepter S 1944 - 1957 mark used on porcelain manufactured in the Selb factory»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [description]: «KPM Berlin 1945 - 1962 mark on items produced in Berlin»
— Berlin Porcelain Marks, список марок [description]: «Berlin porcelain produced during this period is marked with the sceptre mark and the initial ''S''.»
— History of the manufactory, хронология, 1943–1955 [dating]: «The Berlin State Porcelain Factory moved into exile in Selb, Bavaria.»
— 50 years of innovation under the sign of the scepter. Porcelain of KPM Berlin 1918–1968, статья, подпись к вазе «Kruke» [dating]: «from November 1951 was produced in the outsourced plant in Serb, and from November 1955 in the extensively renovated main facility of the Berlin manufactory.»

Проверка: Независимая проверка годов (2026-12-08): 1944–1957; источники проверяющего: Lempertz.com, chairish.com, theoldstuff.com. 1944–1957 дают theoldstuff и дилер Chairish (возможно, не независимо). Lempertz: после бомбёжки в ноябре 1943 производство эвакуировали в Зельб, в Берлине оно возобновилось с ноября 1955; 1stDibs (по выдаче поиска) — возвращение в 1957. Конец периода — 1955 или 1957.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-s-bukvoy-s-1944-1957') and note = 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, inscription, description]: «In den Jahren der Auslagerung der Produktion nach Selb von 1944 bis 1957 wurde dem Zepter ein S hinzugefügt.»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years, placement]: «In those years (1944–1957), the porcelain was marked with the letter “S” underneath the sceptre.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 2 (?start=20) [years]: «KPM scepter S 1944 - 1957 mark used on porcelain manufactured in the Selb factory»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [description]: «KPM Berlin 1945 - 1962 mark on items produced in Berlin»
— Berlin Porcelain Marks, список марок [description]: «Berlin porcelain produced during this period is marked with the sceptre mark and the initial ''S''.»
— History of the manufactory, хронология, 1943–1955 [dating]: «The Berlin State Porcelain Factory moved into exile in Selb, Bavaria.»
— 50 years of innovation under the sign of the scepter. Porcelain of KPM Berlin 1918–1968, статья, подпись к вазе «Kruke» [dating]: «from November 1951 was produced in the outsourced plant in Serb, and from November 1955 in the extensively renovated main facility of the Berlin manufactory.»

Проверка: Независимая проверка годов (2026-12-08): 1944–1957; источники проверяющего: Lempertz.com, chairish.com, theoldstuff.com. 1944–1957 дают theoldstuff и дилер Chairish (возможно, не независимо). Lempertz: после бомбёжки в ноябре 1943 производство эвакуировали в Зельб, в Берлине оно возобновилось с ноября 1955; 1stDibs (по выдаче поиска) — возвращение в 1957. Конец периода — 1955 или 1957.');

-- Марка kpm/skipetr-nad-kpm-2000-2006

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'skipetr-nad-kpm-2000-2006', 'Скипетр над KPM (возвращённые буквы)', 'KPM', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter', 'monogram']::text[], 2000, 2006, null, false, 'low'::confidence_level,
  'На дне.', 'Синий подглазурный скипетр с буквами KPM под ним. В 2000 году буквы KPM вернули в фабричную марку, и до 2007 года мануфактура ставила этот вариант; затем его сменила марка с удлинённым скипетром и более мелкими буквами. Внешне марка напоминает скипетр над KPM 1837–1844 годов, поэтому важны и другие признаки: современная живописная держава, модель и декор.', 'Скипетр с KPM обычной длины на предмете с современной живописной маркой — 2000–2006 годы; если скипетр заметно длиннее, а буквы мельче — с 2007 года.', null, 'Похожа на марку 1837–1844 годов «скипетр над KPM»; различайте по живописной марке, модели и декору.', 'Годы дают только вторичные источники: немецкая Википедия («с 2000 года», новая марка «с 2007 года»), английская Википедия (буквы KPM вернули в 2000 году) и theoldstuff.com (2000–2006).', 120, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-2000-2006'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Zeptermarke»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-2000-2006'), (select id from reference_sources where url = 'https://en.wikipedia.org/wiki/KPM_Berlin' order by created_at, id limit 1), 'раздел Sceptre', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-2000-2006'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-2000-2006'), 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, description]: «Seit 2000 zeigt die Unterglasur-Marke ein blaues Zepter und darunter die Buchstaben KPM , die aktuelle Marke wird seit 2007 verwendet»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years]: «In 2000, the letters KPM were reintroduced as part of the logo.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM scepter 2000 - 2006 mark»

Проверка: Независимая проверка годов (2026-12-08): 2000–2006; источники проверяющего: theoldstuff.com. Единственный найденный источник — theoldstuff (подпись к изображению). Официального подтверждения на сайте KPM нет; 2006 совпадает с приватизацией (Йорг Вольтман — единственный владелец, по Invaluable), но это лишь косвенно.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'skipetr-nad-kpm-2000-2006') and note = 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, description]: «Seit 2000 zeigt die Unterglasur-Marke ein blaues Zepter und darunter die Buchstaben KPM , die aktuelle Marke wird seit 2007 verwendet»
— Royal Porcelain Factory, Berlin, раздел Sceptre [years]: «In 2000, the letters KPM were reintroduced as part of the logo.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM scepter 2000 - 2006 mark»

Проверка: Независимая проверка годов (2026-12-08): 2000–2006; источники проверяющего: theoldstuff.com. Единственный найденный источник — theoldstuff (подпись к изображению). Официального подтверждения на сайте KPM нет; 2006 совпадает с приватизацией (Йорг Вольтман — единственный владелец, по Invaluable), но это лишь косвенно.');

-- Марка kpm/udlinennyy-skipetr-kpm-s-2007

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kpm'), 'udlinennyy-skipetr-kpm-s-2007', 'Удлинённый скипетр над мелкими буквами KPM (современная марка)', 'KPM', 'Königliche Porzellan-Manufaktur — Королевская фарфоровая мануфактура', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['scepter', 'monogram']::text[], 2007, null, 'современная марка', false, 'low'::confidence_level,
  'На дне; рядом на расписных предметах — держава, цвет которой зависит от вида декора, и знак живописца на ножке.', 'Нынешняя фабричная марка: синий подглазурный скипетр, вытянутый по сравнению с вариантом 2000–2006 годов, а под ним уменьшенные буквы KPM. По официальному сайту, современный знак сознательно повторяет исходную форму скипетра. Скипетр наносят кобальтом после первого обжига, затем предмет глазуруют и обжигают снова. На расписных изделиях рядом стоит живописная держава (красная, зелёная, синяя или чёрная — по виду декора), на ножке — личный знак живописца и номер декора; особые декоры несут номер 99.', 'Удлинённый скипетр над мелкими KPM — изделие 2007 года или позже.', null, null, 'Год 2007 дают немецкая Википедия и theoldstuff.com (оба вторичные); официальный сайт описывает современную марку без года введения.', 130, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'udlinennyy-skipetr-kpm-s-2007'), (select id from reference_sources where url = 'https://de.wikipedia.org/wiki/K%C3%B6nigliche_Porzellan-Manufaktur_Berlin' order by created_at, id limit 1), 'раздел «Zeptermarke»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'udlinennyy-skipetr-kpm-s-2007'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/category/314-kpm-berlin-marks' order by created_at, id limit 1), 'галерея марок, стр. 1', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'udlinennyy-skipetr-kpm-s-2007'), (select id from reference_sources where url = 'https://www.kpm-berlin.com/en/blogs/news/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'статья, раздел об изменениях марки; статья, раздел «Painter''s mark»', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'udlinennyy-skipetr-kpm-s-2007'), 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, description]: «die aktuelle Marke wird seit 2007 verwendet und ist eine davon abgewandelte Version mit verlängertem Zepter und verkleinertem KPM-Schriftzug darunter.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM scepter mark used from 2007 onwards»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «By drawing on its original form, however, the current KPM stamp embodies its tradition-rich heritage»
— The KPM stamp and its history, статья, раздел «Painter''s mark» [description, placement]: «At the end, the painter puts his signature on the foot ring of the porcelain part he has decorated.»
— The KPM stamp and its history, статья, раздел «Painter''s mark» [description]: «In addition, numbers identify the different painting decors. Special decors bear the number 99.»

Проверка: Независимая проверка годов (2026-12-08): 2007–н. в.; источники проверяющего: theoldstuff.com. Единственный найденный источник — theoldstuff. Описание формы («удлинённый скипетр, мелкие буквы») ни в одном открытом источнике не подтверждено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kpm') and slug = 'udlinennyy-skipetr-kpm-s-2007') and note = 'Основания фактов (конвейер контента, план 3):
— Königliche Porzellan-Manufaktur Berlin, раздел «Zeptermarke» [years, description]: «die aktuelle Marke wird seit 2007 verwendet und ist eine davon abgewandelte Version mit verlängertem Zepter und verkleinertem KPM-Schriftzug darunter.»
— Porcelain and pottery marks — KPM Berlin marks, галерея марок, стр. 1 [years]: «KPM scepter mark used from 2007 onwards»
— The KPM stamp and its history, статья, раздел об изменениях марки [description]: «By drawing on its original form, however, the current KPM stamp embodies its tradition-rich heritage»
— The KPM stamp and its history, статья, раздел «Painter''s mark» [description, placement]: «At the end, the painter puts his signature on the foot ring of the porcelain part he has decorated.»
— The KPM stamp and its history, статья, раздел «Painter''s mark» [description]: «In addition, numbers identify the different painting decors. Special decors bear the number 99.»

Проверка: Независимая проверка годов (2026-12-08): 2007–н. в.; источники проверяющего: theoldstuff.com. Единственный найденный источник — theoldstuff. Описание формы («удлинённый скипетр, мелкие буквы») ни в одном открытом источнике не подтверждено.');

-- ==== marks/de/meissen.json

-- Фабрика meissen

insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)
values ('meissen', 'Мейсенская фарфоровая мануфактура', 'factory'::maker_kind, 'Staatliche Porzellan-Manufaktur Meissen GmbH', 'DE', 'Мейсен', 1710, null, false)
on conflict (slug) do nothing;

update makers set name_original = coalesce(name_original, 'Staatliche Porzellan-Manufaktur Meissen GmbH'), country_code = coalesce(country_code, 'DE'), city = coalesce(city, 'Мейсен'), active_from = coalesce(active_from, 1710) where slug = 'meissen';

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'History of the MEISSEN porcelain manufactory (Geschichte)', null, null, 'Staatliche Porzellan-Manufaktur Meissen GmbH', 'https://www.meissen.com/de/geschichte', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/de/geschichte');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '300 Years Swords Anniversary', null, null, 'Staatliche Porzellan-Manufaktur Meissen GmbH', 'https://www.meissen.com/en/momentodetail/300-years-swords', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»)', null, null, 'Staatliche Porzellan-Manufaktur Meissen GmbH (Erlebniswelt Haus Meissen)', 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'MEISSEN: Recognize originals', null, null, 'Staatliche Porzellan-Manufaktur Meissen GmbH', 'https://www.meissen.com/en/meissen-originals', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/meissen-originals');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»)', null, 2025, 'Deutsches Patent- und Markenamt', 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase and cover, Meissen porcelain factory, ca. 1734 (C.574&A-1922)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O332838', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O332838');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase and cover, Wolfsohn of Dresden, 19th century (429&A-1903)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O307858', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O307858');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot, Meissen porcelain factory, 1722 (C.120&A-1940)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O333564', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Soup plate, Meissen porcelain factory, ca. 1800–1810 (1978-1855)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O121775', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O121775');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot and cover, Meissen porcelain factory, 18th century (CIRC.694&A1956)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O308695', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O308695');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Augustus-Rex-Vase, um 1730', null, null, 'GRASSI Museum für Angewandte Kunst Leipzig (museum-digital:sachsen)', 'https://sachsen.museum-digital.de/object/4462', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://sachsen.museum-digital.de/object/4462');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Zuckerdose mit Chinoiserie, 1723–1724', null, null, 'GRASSI Museum für Angewandte Kunst Leipzig (museum-digital:sachsen)', 'https://sachsen.museum-digital.de/object/29579', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://sachsen.museum-digital.de/object/29579');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot, 1724–1725', null, null, 'The Walters Art Museum (Google Arts & Culture)', 'https://artsandculture.google.com/asset/teapot/SgFC_UidZiprpQ', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://artsandculture.google.com/asset/teapot/SgFC_UidZiprpQ');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Porzellanteller mit Watteaumalerei, um 1850', null, null, 'Schloß Wernigerode GmbH (museum-digital:sachsen-anhalt)', 'https://st.museum-digital.de/object/14045', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://st.museum-digital.de/object/14045');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Markings and numbering of Meissen porcelain', null, null, 'Meissen Modellnummern Datenbank (meidabank.de)', 'https://meidabank.de/en/model-numbers', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://meidabank.de/en/model-numbers');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Meissen marks', null, null, 'antique-marks.com', 'https://antique-marks.com/meissen-marks.html', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://antique-marks.com/meissen-marks.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Eleven Meissen Punktzeit cups and saucers (лот аукциона)', null, null, 'Christie''s', 'https://www.christies.com.cn/lot/lot-1813965', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.christies.com.cn/lot/lot-1813965');

insert into maker_reference_texts (maker_id, body_ru) select (select id from makers where slug = 'meissen'), '## Основание
В 1702 году Август Сильный, курфюрст Саксонии и король Польши, привёз в Дрезден молодого алхимика Иоганна Фридриха Бёттгера. Вместе с Эренфридом Вальтером фон Чирнхаусом Бёттгер в 1707 году получил красную тонкую каменную массу — «бёттгеровскую керамику», а 15 января 1708 года удался первый обжиг европейского твёрдого фарфора. 23 января 1710 года Август основал Королевско-Польскую и Курфюршеско-Саксонскую фарфоровую мануфактуру; производство началось 6 июня 1710 года в замке Альбрехтсбург в Мейсене и оставалось там почти 150 лет.

## XVIII век
Состав массы держали в секрете, но работник мануфактуры Самуэль Штёльцель бежал в Вену, где в 1718 году возникла вторая фарфоровая мануфактура Европы. В 1720 году из Вены в Мейсен приехал живописец Иоганн Грегориус Хёрольдт; при нём мануфактура получила подглазурные и надглазурные краски, выдерживающие высокий обжиг. В 1722 году инспектор мануфактуры Иоганн Мельхиор Штейнбрюк предложил метить фарфор скрещёнными мечами из герба курфюршества Саксония. В 1733 году Август Сильный умер, и в том же году Иоганн Иоахим Кендлер стал модельмейстером мануфактуры. Семилетняя война (1756–1763) завершила первый период расцвета. С 1774 года мануфактурой руководил граф Камилло Марколини; его именем называют период до 1814 года, когда пестроту барокко сменили формы и орнаменты, восходящие к античности.

## XIX век
С 1814 года директором был Карл Вильгельм фон Оппель. В 1861–1864 годах в долине Трибиш построили новое производство, и работу в Альбрехтсбурге прекратили; DPMA датирует переезд 1865 годом. После вступления в силу имперского закона о защите товарных знаков мануфактура 20 мая 1875 года зарегистрировала свои марки.

## XX век
После падения монархии в 1918 году мануфактуру национализировали и переименовали в Государственную фарфоровую мануфактуру Мейсен (Staatliche Porzellan-Manufaktur Meissen); в том же году директором стал Макс Адольф Пфайффер. В 1945 году производство остановилось, с июня по сентябрь Советская военная администрация демонтировала часть оборудования; работу возобновили при директоре Герберте Нойхаузе. 1 августа 1946 года мануфактуру передали советскому акционерному обществу «Цемент» в счёт репараций, 1 июля 1950 года — ГДР, после чего она стала народным предприятием (VEB) «Государственная фарфоровая мануфактура Мейсен». С 1948 года на изделиях появился знак года выпуска.

## После 1991 года
26 июня 1991 года народное предприятие преобразовали в Staatliche Porzellan-Manufaktur Meissen GmbH; единственный владелец — Свободное государство Саксония. Производство по-прежнему находится в долине Трибиш, а мечи наносят на каждый предмет вручную кобальтом под глазурь.'
where (select id from makers where slug = 'meissen') is not null on conflict (maker_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'meissen'), (select id from reference_sources where url = 'https://www.meissen.com/de/geschichte' order by created_at, id limit 1), 'раздел о 1702–1710 гг.; раздел о 1702–1708 гг.; раздел о 1708 г.; раздел «1720 Chinoiseries & Blue Onion»; раздел о 1733 г.; раздел «1764 In search of style»; раздел о периоде Марколини; раздел о переезде в долину Трибиш; раздел о 1918 г.; раздел о 1945–1946 гг.; раздел о 1946–1950 гг.; раздел о 1950 г.; раздел «1990–2008 Meissen after reunification»', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'meissen'), (select id from reference_sources where url = 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter' order by created_at, id limit 1), 'раздел «Die Erfindung des "Meissener Porzellans"»; раздел «Die Entstehung der "gekreuzten Schwerter"»; раздел «Porzellan Manufaktur Meissen»; раздел «Die älteste deutsche Marke», последний абзац', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'meissen'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'первый раздел (о Штейнбрюке); первый раздел; раздел о XIX веке', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'meissen'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O121775' order by created_at, id limit 1), 'Summary description', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

-- Марка meissen/monogramma-ar-1723-1740

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'monogramma-ar-1723-1740', 'Монограмма AR (Augustus Rex)', 'AR', '«Август Король» (лат. Augustus Rex), лигатура букв A и R', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram']::text[], 1723, 1740, 'придворные заказы Августа II и Августа III', true, 'medium'::confidence_level,
  'На дне предмета, синим (V&A, GRASSI); по antique-marks.com — от руки, под глазурью.', 'Переплетённые латинские буквы A и R — монограмма «Augustus Rex». Её ставили вместо скрещённых мечей на фарфор, который предназначался самому королю — Августу II Сильному, а затем его сыну Августу III, — для убранства резиденций или в качестве подарков. Марку писали синим на дне; в музейных собраниях она встречается прежде всего на крупных парадных вазах и гарнитурах с росписью в восточноазиатском вкусе. В отличие от остальных марок фабрики в ней нет мечей: это знак адресата заказа, а не мануфактуры. По antique-marks.com, подлинные предметы с этой маркой редки и почти все находятся в королевских и музейных собраниях.', 'Монограмма указывает на придворный заказ примерно 1723–1740 годов — так обозначает время её употребления музей GRASSI. Смерть Августа II в 1733 году не означает конца марки: V&A допускает, что монограмма на вазе около 1734 года относится уже к Августу III. Точнее марка предмет не датирует — нужны стиль росписи и форма.', 'Монограмму AR широко подделывали. В V&A хранятся вазы дрезденской мастерской Вольфсон второй половины XIX века с синей монограммой AR, сделанные в подражание мейсенскому фарфору периода Марколини. Справочник antique-marks.com считает, что предметы с AR, которые появляются на аукционах и рынках, почти все подражания, в основном второй половины XIX века, обычно пёстрые и далёкие по стилю от раннего XVIII века; самым убедительным имитатором он называет мастерскую Хелены Вольфсон в Дрездене (основана в 1843 году, марка — около 1880-х).', null, 'Начало употребления расходится: в брошюре мануфактуры монограмма стоит у даты 1720, музей GRASSI называет 1723–1740. Конечный год 1740 даёт только GRASSI; V&A подтверждает употребление марки после 1733 года (около 1734).', 10, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://sachsen.museum-digital.de/object/4462' order by created_at, id limit 1), 'Beschreibung (описание вазы, инв. 1921.106 a/b по перекрёстным ссылкам)', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O332838' order by created_at, id limit 1), 'Summary description; Marks and inscriptions: «''AR'' [in monogram]», In blue', array['description', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1720» (дата сопоставлена по вёрстке)', array['inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «Monogram brands»', array['inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O307858' order by created_at, id limit 1), 'Brief description', array['fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'раздел «The Meissen Augustus Rex Mark»; раздел об имитаторах марки AR, «Helena Wolfsohn - Dresden»', array['fakes', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740'), 'Основания фактов (конвейер контента, план 3):
— Augustus-Rex-Vase, um 1730, Beschreibung (описание вазы, инв. 1921.106 a/b по перекрёстным ссылкам) [years, description, placement]: «Am Boden ist die Vase mit einem ligierten „AR“ bezeichnet, eine Abkürzung , die als „Augustus Rex“ aufzulösen ist. Dieses Kürzel wurde in der Zeit zwischen 1723 und 1740 anstelle der gekreuzten Schwerter auf jenen Porzellanen verwendet»
— Vase and cover, Meissen porcelain factory, ca. 1734 (C.574&A-1922), Summary description; Marks and inscriptions: «''AR'' [in monogram]», In blue [description, dating, placement]: «The ''AR'' mark on its base stands for Augustus Rex and indicates that it was originally intended for display in a royal residence or for use by the Elector as a personal or diplomatic gift.»
— Vase and cover, Meissen porcelain factory, ca. 1734 (C.574&A-1922), Summary description [dating]: «As Augustus II died in 1733, it is possible the mark relates to his son Augustus III, as many such items were delivered at the time of his coronation in 1734.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1720» (дата сопоставлена по вёрстке) [inscription, years]: «Monogramm des Kurfürsten von Sachsen, König von Polen – Augustus Rex –, August der Starke.»
— Markings and numbering of Meissen porcelain, раздел «Monogram brands» [inscription]: «Ligatur aus A und R = Augustus Rex»
— Vase and cover, Wolfsohn of Dresden, 19th century (429&A-1903), Brief description [fakes]: «Mark, A R in monogram, in blue. Made by Wolfsohn of Dresden, in imitation of MEissen porcelain of the Marcolini period. German; second half of 19th century.»
— Meissen marks, раздел «The Meissen Augustus Rex Mark» [fakes, description]: «buyers should be aware that they are probably all imitations, most having been produced in the second half of the 19th century. Most imitations will be colourful and completely different in style from the original early 18th century meissen pieces.»
— Meissen marks, раздел об имитаторах марки AR, «Helena Wolfsohn - Dresden» [fakes]: «Helena Wolfsohn - Dresden (Germany - Saxony) Founded in 1843 by Helena Wolfsohn Used: c1880s»

Проверка: Независимая проверка годов (2026-12-08): 1723–1740; источники проверяющего: antique-marks.com, collections.vam.ac.uk, sachsen.museum-digital.de. Начало 1723 подтверждено музеем (GRASSI, Лейпциг, через museum-digital). Конечная граница расплывчата: 1740 даёт только GRASSI; V&A показывает использование при Августе III (предмет ок. 1734, этикетка галереи — около 1754), т. е. марка могла ставиться и после 1740. Справочника с точной верхней границей не найдено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'monogramma-ar-1723-1740') and note = 'Основания фактов (конвейер контента, план 3):
— Augustus-Rex-Vase, um 1730, Beschreibung (описание вазы, инв. 1921.106 a/b по перекрёстным ссылкам) [years, description, placement]: «Am Boden ist die Vase mit einem ligierten „AR“ bezeichnet, eine Abkürzung , die als „Augustus Rex“ aufzulösen ist. Dieses Kürzel wurde in der Zeit zwischen 1723 und 1740 anstelle der gekreuzten Schwerter auf jenen Porzellanen verwendet»
— Vase and cover, Meissen porcelain factory, ca. 1734 (C.574&A-1922), Summary description; Marks and inscriptions: «''AR'' [in monogram]», In blue [description, dating, placement]: «The ''AR'' mark on its base stands for Augustus Rex and indicates that it was originally intended for display in a royal residence or for use by the Elector as a personal or diplomatic gift.»
— Vase and cover, Meissen porcelain factory, ca. 1734 (C.574&A-1922), Summary description [dating]: «As Augustus II died in 1733, it is possible the mark relates to his son Augustus III, as many such items were delivered at the time of his coronation in 1734.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1720» (дата сопоставлена по вёрстке) [inscription, years]: «Monogramm des Kurfürsten von Sachsen, König von Polen – Augustus Rex –, August der Starke.»
— Markings and numbering of Meissen porcelain, раздел «Monogram brands» [inscription]: «Ligatur aus A und R = Augustus Rex»
— Vase and cover, Wolfsohn of Dresden, 19th century (429&A-1903), Brief description [fakes]: «Mark, A R in monogram, in blue. Made by Wolfsohn of Dresden, in imitation of MEissen porcelain of the Marcolini period. German; second half of 19th century.»
— Meissen marks, раздел «The Meissen Augustus Rex Mark» [fakes, description]: «buyers should be aware that they are probably all imitations, most having been produced in the second half of the 19th century. Most imitations will be colourful and completely different in style from the original early 18th century meissen pieces.»
— Meissen marks, раздел об имитаторах марки AR, «Helena Wolfsohn - Dresden» [fakes]: «Helena Wolfsohn - Dresden (Germany - Saxony) Founded in 1843 by Helena Wolfsohn Used: c1880s»

Проверка: Независимая проверка годов (2026-12-08): 1723–1740; источники проверяющего: antique-marks.com, collections.vam.ac.uk, sachsen.museum-digital.de. Начало 1723 подтверждено музеем (GRASSI, Лейпциг, через museum-digital). Конечная граница расплывчата: 1740 даёт только GRASSI; V&A показывает использование при Августе III (предмет ок. 1734, этикетка галереи — около 1754), т. е. марка могла ставиться и после 1740. Справочника с точной верхней границей не найдено.');

-- Марка meissen/kpm-nad-mechami-1723-1725

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'kpm-nad-mechami-1723-1725', 'Буквенная марка K.P.M. над мечами', 'K.P.M.', 'Королевская фарфоровая мануфактура (Königliche Porzellan-Manufaktur)', null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1723, 1725, 'середина 1720-х годов', true, 'medium'::confidence_level,
  'На дне, подглазурным синим: буквы K.P.M., под ними скрещённые мечи (GRASSI; antique-marks.com).', 'Инициалы K.P.M. — Königliche Porzellan-Manufaktur, «Королевская фарфоровая мануфактура», — написанные подглазурным синим на дне; под буквами стоят скрещённые мечи (так описана сахарница в музее GRASSI в Лейпциге). Это одна из нескольких буквенных марок первых лет: DPMA перечисляет также M.P.M. и K.P.F. и пишет, что такие сочетания букв были в ходу рядом с мечами до 1730 года. В музейных собраниях K.P.M. встречается на чайниках и сахарницах с шинуазри и тонкой золотой орнаментикой. По Музею Уолтерса, марка служила для того, чтобы отличать фарфор, расписанный на самой мануфактуре, от росписи независимых мастеров-хаусмалеров.', 'Марка K.P.M. датирует предмет серединой 1720-х годов: Музей Уолтерса пишет, что её применяли в 1724–1725 годах, а сахарница музея GRASSI с K.P.M. над мечами датирована 1723–1724 годами. DPMA говорит обобщённо, что буквенные марки бытовали до 1730 года.', null, null, 'Сроки разнятся: Уолтерс — 1724–1725, GRASSI датирует предмет 1723–1724, antique-marks.com — 1723–1725; DPMA — буквенные марки до 1730 года без разбивки. Родственная марка M.P.M. (Meissener Porzellan-Manufaktur), по V&A, применялась только в 1722 году, до введения мечей; второго независимого подтверждения её годов и способа нанесения не нашлось, поэтому отдельной записью она не вынесена. Марку K.P.F. (Königliche Porzellan-Fabrik) упоминают DPMA и meidabank.de без дат.', 20, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), (select id from reference_sources where url = 'https://sachsen.museum-digital.de/object/29579' order by created_at, id limit 1), 'Beschreibung; Hergestellt: 1723-1724', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), (select id from reference_sources where url = 'https://artsandculture.google.com/asset/teapot/SgFC_UidZiprpQ' order by created_at, id limit 1), 'описание предмета, первый абзац', array['years', 'dating', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), (select id from reference_sources where url = 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter' order by created_at, id limit 1), 'раздел «Die älteste deutsche Marke»; раздел «Die älteste deutsche Marke», список буквенных марок', array['inscription', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564' order by created_at, id limit 1), 'Summary description; Marks and inscriptions: «''M. P. M.''»', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725'), 'Основания фактов (конвейер контента, план 3):
— Zuckerdose mit Chinoiserie, 1723–1724, Beschreibung; Hergestellt: 1723-1724 [years, description, placement]: «Am Boden "K.P.M." über Schwertermarke in Unterglasurblau»
— Teapot, 1724–1725, описание предмета, первый абзац [years, dating, description]: «It bears the underglaze blue mark KPM (Königliche Porzellan Manufaktur), which was used in 1724-25 to distinguish the Meissen porcelains decorated at the royal factory from those decorated by "hausmalerei," or independent workers.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke» [inscription, dating]: «Neben dem gekreuzten Schwerterpaar waren bis 1730 auch Buchstabenfolgen üblich, beispielsweise»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», список буквенных марок [inscription]: «K.P.M. = Königliche Porzellan Manufaktur»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, placement]: «1723-1725 -- Original kpm mark with blue crossed swords beneath.»
— Teapot, Meissen porcelain factory, 1722 (C.120&A-1940), Summary description; Marks and inscriptions: «''M. P. M.''» [dating]: «the teapot bears the rare mark ‘M.P.M’ (Meissener Porzellan Manufaktur’ or Meissen Porcelain Factory) used only in 1722, before the factory introduced its famous crossed swords mark.»

Проверка: Независимая проверка годов (2026-12-08): 1723–1725; источники проверяющего: antique-marks.com, christies.com.cn, si.edu. Ядро 1723–1725 сходится у трёх источников. Отдельные предметы датируют позже: Christie''s lot 6355013 — «CIRCA 1728, UNDERGLAZE BLUE K.P.M. MARK, BLUE ENAMEL CROSSED SWORDS MARK»; Bonhams — «circa 1723-30» (по выдаче поиска); DPMA: буквенные марки (K.P.M. и др.) встречались «until 1730». У чайника Смитсоновского института в описании марки мечи не упомянуты — только K.P.M.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'kpm-nad-mechami-1723-1725') and note = 'Основания фактов (конвейер контента, план 3):
— Zuckerdose mit Chinoiserie, 1723–1724, Beschreibung; Hergestellt: 1723-1724 [years, description, placement]: «Am Boden "K.P.M." über Schwertermarke in Unterglasurblau»
— Teapot, 1724–1725, описание предмета, первый абзац [years, dating, description]: «It bears the underglaze blue mark KPM (Königliche Porzellan Manufaktur), which was used in 1724-25 to distinguish the Meissen porcelains decorated at the royal factory from those decorated by "hausmalerei," or independent workers.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke» [inscription, dating]: «Neben dem gekreuzten Schwerterpaar waren bis 1730 auch Buchstabenfolgen üblich, beispielsweise»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», список буквенных марок [inscription]: «K.P.M. = Königliche Porzellan Manufaktur»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, placement]: «1723-1725 -- Original kpm mark with blue crossed swords beneath.»
— Teapot, Meissen porcelain factory, 1722 (C.120&A-1940), Summary description; Marks and inscriptions: «''M. P. M.''» [dating]: «the teapot bears the rare mark ‘M.P.M’ (Meissener Porzellan Manufaktur’ or Meissen Porcelain Factory) used only in 1722, before the factory introduced its famous crossed swords mark.»

Проверка: Независимая проверка годов (2026-12-08): 1723–1725; источники проверяющего: antique-marks.com, christies.com.cn, si.edu. Ядро 1723–1725 сходится у трёх источников. Отдельные предметы датируют позже: Christie''s lot 6355013 — «CIRCA 1728, UNDERGLAZE BLUE K.P.M. MARK, BLUE ENAMEL CROSSED SWORDS MARK»; Bonhams — «circa 1723-30» (по выдаче поиска); DPMA: буквенные марки (K.P.M. и др.) встречались «until 1730». У чайника Смитсоновского института в описании марки мечи не упомянуты — только K.P.M.');

-- Марка meissen/rannie-mechi-1722-1763

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'rannie-mechi-1722-1763', 'Ранние скрещённые мечи', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1722, 1763, 'от введения мечей до «точечного периода»', true, 'medium'::confidence_level,
  'Как правило, на дне, подглазурным синим. По meidabank.de, на ранних моделях с неглазурованным дном знак бледный или отсутствует, а в 1745–1750 годах мечи иногда ставили на тыльную сторону или нижний край постамента, очень мелко.', 'Два скрещённых меча из герба курфюршества Саксония, нарисованные от руки кобальтом под глазурью. Знак предложил в 1722 году инспектор мануфактуры Иоганн Мельхиор Штейнбрюк, чтобы отличать мейсенский фарфор от подражаний. По DPMA, поначалу мечи писали неединообразно и неравномерно, в 1720-е рядом с ними бытовали буквенные марки, а к 1731 году мечи утвердились как основной знак. В отличие от более поздних вариантов у этой марки нет ни точки между рукоятями, ни звезды. Справочник antique-marks.com описывает у мечей 1725–1732 годов изогнутые гарды и рукояти.', 'Мечи без точки и без звезды на предмете XVIII века указывают на период примерно от 1722 года до начала 1760-х, но только вместе с формой, массой и росписью: мечи без добавочных знаков ставили и в XIX веке. Отсутствие или едва заметная марка на раннем предмете с неглазурованным дном, по meidabank.de, обычное дело и сама по себе не опровергает раннюю датировку.', null, 'Небольшие небрежно написанные мечи 1824–1850 годов, по meidabank.de, бывает трудно отличить от марок XVIII века, и их иногда путают с мечами около 1730–1740 годов. Кроме того, знак мечей в XVIII веке воспроизводили другие фабрики: antique-marks.com среди имитаторов называет, в частности, берлинскую мануфактуру Вегели (1751–1757), Челси (1755–1758), Бристоль и Коглей (1772–1799).', 'Начальный год: мануфактура и DPMA называют 1722 год (предложение Штейнбрюка); DPMA добавляет, что мечи утвердились к 1731 году. Конечный год условный — начало «точечного периода» (1763 у meidabank.de, 1765 у мануфактуры).', 30, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'первый раздел', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «ab 1722» (дата сопоставлена по вёрстке)', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), (select id from reference_sources where url = 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter' order by created_at, id limit 1), 'раздел «Die älteste deutsche Marke»; раздел «Die älteste deutsche Marke», последний абзац', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «1722-1762»; раздел «The "crossed swords"», подраздел «1824-1923»', array['placement', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»; раздел «The Meissen blue crossed sword mark imitators»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763'), 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, первый раздел [years, description]: «in 1722 suggested that the crossed swords of the coat of arms of the Electorate of Saxony be used to mark the original Meissen porcelains.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «ab 1722» (дата сопоставлена по вёрстке) [years]: «Vorschlag des Manufakurinspektors Steinbrück, die sächsischen Kurschwerter als Markierung für Porzellan aus der „Königlichen Manufactur zu Meißen“ zu verwenden.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke» [description]: «Von Beginn an führte man das per Handmalerei, jedoch zunächst weitgehend uneinheitlich und unregelmäßig aus.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», последний абзац [years, dating]: «Ab 1731 hatten sich die "gekreuzten Schwerter" durchgesetzt.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1722-1762» [placement, dating]: «early models often have no or only an indistinctly visible brand. Therefore the brand of swords was applied to the rear or to the lower edge of the base underneath the glaze from 1745 until 1750, usually in a tiny small format and therefore strongly blended.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [dating]: «These mostly relatively small swords from the first half of the 19th century are often difficult to distinguish from those of the 18th century and are occasionally confused with the stamps of the period around 1730-1740.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [description]: «1725-1732 -- Original blue crossed swords mark with curved crosspieces and handles.»
— Meissen marks, раздел «The Meissen blue crossed sword mark imitators» [description]: «Berlin (Germany - Prussia) Founded in 1751 - By: Wilhelm Caspar Wegely Used From: 1751-1757»

Проверка: Независимая проверка годов (2026-12-08): 1722–1763; источники проверяющего: dpma.de, meidabank.de, meissen.com. Начало 1722 (предложение инспектора Штайнбрюка) — у мануфактуры и meidabank; Смитсоновский институт (кофейник nmah_1415406, по выдаче поиска) пишет о введении мечей в 1723. antique-marks дробит период иначе: 1723–1725 (K.P.M. с мечами), 1725–1732 (ранние мечи) и начинает «точку» уже с 1732. Верхняя граница зависит от начала точечного периода: 1762/1763 (meidabank, Christie''s) или 1765 (сайт мануфактуры).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'rannie-mechi-1722-1763') and note = 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, первый раздел [years, description]: «in 1722 suggested that the crossed swords of the coat of arms of the Electorate of Saxony be used to mark the original Meissen porcelains.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «ab 1722» (дата сопоставлена по вёрстке) [years]: «Vorschlag des Manufakurinspektors Steinbrück, die sächsischen Kurschwerter als Markierung für Porzellan aus der „Königlichen Manufactur zu Meißen“ zu verwenden.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke» [description]: «Von Beginn an führte man das per Handmalerei, jedoch zunächst weitgehend uneinheitlich und unregelmäßig aus.»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», последний абзац [years, dating]: «Ab 1731 hatten sich die "gekreuzten Schwerter" durchgesetzt.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1722-1762» [placement, dating]: «early models often have no or only an indistinctly visible brand. Therefore the brand of swords was applied to the rear or to the lower edge of the base underneath the glaze from 1745 until 1750, usually in a tiny small format and therefore strongly blended.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [dating]: «These mostly relatively small swords from the first half of the 19th century are often difficult to distinguish from those of the 18th century and are occasionally confused with the stamps of the period around 1730-1740.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [description]: «1725-1732 -- Original blue crossed swords mark with curved crosspieces and handles.»
— Meissen marks, раздел «The Meissen blue crossed sword mark imitators» [description]: «Berlin (Germany - Prussia) Founded in 1751 - By: Wilhelm Caspar Wegely Used From: 1751-1757»

Проверка: Независимая проверка годов (2026-12-08): 1722–1763; источники проверяющего: dpma.de, meidabank.de, meissen.com. Начало 1722 (предложение инспектора Штайнбрюка) — у мануфактуры и meidabank; Смитсоновский институт (кофейник nmah_1415406, по выдаче поиска) пишет о введении мечей в 1723. antique-marks дробит период иначе: 1723–1725 (K.P.M. с мечами), 1725–1732 (ранние мечи) и начинает «точку» уже с 1732. Верхняя граница зависит от начала точечного периода: 1762/1763 (meidabank, Christie''s) или 1765 (сайт мануфактуры).');

-- Марка meissen/mechi-s-tochkoy-1763-1774

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'mechi-s-tochkoy-1763-1774', 'Мечи с точкой («точечный период»)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1763, 1774, '«точечный период» (Punktzeit)', true, 'medium'::confidence_level,
  'На дне, подглазурным синим; точка — между рукоятями мечей, ниже перекрестья клинков.', 'Скрещённые мечи, между рукоятями которых, ниже места пересечения клинков, поставлена точка. Брошюра мануфактуры называет этот знак «Punktschwertermarke» и отмечает, что значение точки не выяснено; то же сказано на странице мануфактуры к 300-летию мечей. В описаниях V&A он выглядит как «скрещённые мечи, точка между рукоятями». От марки времени Пфайффера (1924–1934) отличается положением точки: там она вверху, между клинками. От марки Марколини — тем, что вместо звезды стоит точка. По meidabank.de, точку в эти годы ставили часто, но не на каждый предмет.', 'Точка между рукоятями относит предмет к годам между Семилетней войной и приходом графа Марколини: по мануфактуре — 1765–1774, по meidabank.de и аукционному дому Christie''s — с 1763 года. Отсутствие точки этих лет не исключает: её ставили не всегда.', null, null, 'Начало периода расходится: мануфактура (брошюра и страница к 300-летию) — 1765; meidabank.de — точка «в 1763–1773»; Christie''s — около 1763–1774. antique-marks.com даёт для «точечного периода» 1732–1773, что противоречит остальным источникам, и не учтён. Год начала поставлен 1763 с пометкой «приблизительно».', 40, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1765 – 1774» (дата сопоставлена по вёрстке)', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'второй раздел', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O308695' order by created_at, id limit 1), 'Physical description', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «1763-1823»', array['years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), (select id from reference_sources where url = 'https://www.christies.com.cn/lot/lot-1813965' order by created_at, id limit 1), 'заголовок лота', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774'), 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1765 – 1774» (дата сопоставлена по вёрстке) [years, description, placement]: «Sogenannte „Punktschwertermarke“ mit Punkt zwischen den Schwertern unterhalb der Klingenkreuzung (Bedeutung nicht geklärt).»
— 300 Years Swords Anniversary, второй раздел [years, description]: «the porcelains were marked as originals from 1765 to 1774 with the so-called "Dot Sword Mark", although the exact meaning of the dot remains a mystery to this day.»
— Teapot and cover, Meissen porcelain factory, 18th century (CIRC.694&A1956), Physical description [description, placement]: «Marks: crossed swords, a dot between the hilts, in underglaze blue»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1763-1823» [years, dating]: «Often (but not regularly!) One point was added to the swords between 1763-1773.»
— Eleven Meissen Punktzeit cups and saucers (лот аукциона), заголовок лота [years]: «CIRCA 1763-1774, WITH UNDERGLAZE BLUE CROSSED SWORDS MARK ENCLOSING A DOT»

Проверка: Независимая проверка годов (2026-12-08): 1763–1774; источники проверяющего: christies.com.cn, meidabank.de, meissen.com. Расхождение по началу: 1763 (Christie''s, meidabank; Brooklyn Museum по выдаче поиска — 1763–1774) против 1765 (официальный сайт и брошюра Meissen: «1765 – 1774»). Выбросы: antique-marks.com/meissen.html — 1756–1773, antique-marks.com/meissen-marks.html — 1732–1773; их не поддерживает ни один музейный или аукционный источник. meidabank подчёркивает, что точку ставили нерегулярно.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-1763-1774') and note = 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1765 – 1774» (дата сопоставлена по вёрстке) [years, description, placement]: «Sogenannte „Punktschwertermarke“ mit Punkt zwischen den Schwertern unterhalb der Klingenkreuzung (Bedeutung nicht geklärt).»
— 300 Years Swords Anniversary, второй раздел [years, description]: «the porcelains were marked as originals from 1765 to 1774 with the so-called "Dot Sword Mark", although the exact meaning of the dot remains a mystery to this day.»
— Teapot and cover, Meissen porcelain factory, 18th century (CIRC.694&A1956), Physical description [description, placement]: «Marks: crossed swords, a dot between the hilts, in underglaze blue»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1763-1823» [years, dating]: «Often (but not regularly!) One point was added to the swords between 1763-1773.»
— Eleven Meissen Punktzeit cups and saucers (лот аукциона), заголовок лота [years]: «CIRCA 1763-1774, WITH UNDERGLAZE BLUE CROSSED SWORDS MARK ENCLOSING A DOT»

Проверка: Независимая проверка годов (2026-12-08): 1763–1774; источники проверяющего: christies.com.cn, meidabank.de, meissen.com. Расхождение по началу: 1763 (Christie''s, meidabank; Brooklyn Museum по выдаче поиска — 1763–1774) против 1765 (официальный сайт и брошюра Meissen: «1765 – 1774»). Выбросы: antique-marks.com/meissen.html — 1756–1773, antique-marks.com/meissen-marks.html — 1732–1773; их не поддерживает ни один музейный или аукционный источник. meidabank подчёркивает, что точку ставили нерегулярно.');

-- Марка meissen/mechi-so-zvezdoy-markolini-1774-1814

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'mechi-so-zvezdoy-markolini-1774-1814', 'Мечи со звездой (период Марколини)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords', 'star']::text[], 1774, 1814, 'период Марколини', false, 'high'::confidence_level,
  'На дне, подглазурным синим; звезда в нижней части знака — под мечами (мануфактура) или между рукоятями (meidabank.de).', 'Скрещённые мечи с добавленной звездой. Её ввели по распоряжению графа Камилло Марколини, директора мануфактуры с 1774 года, отсюда названия «звезда Марколини» и «марка Марколини». Положение звезды источники описывают по-разному: мануфактура — под мечами, meidabank.de — между рукоятями, antique-marks.com — под гардами или между ними. В собрании V&A марку «скрещённые мечи со звездой» несут, например, суповые тарелки в неоклассическом вкусе около 1790–1810 годов. Звезда отличает этот знак и от ранних мечей, и от «точечной» марки предыдущего периода.', 'Звезда относит предмет к директорству Марколини — 1774–1814 годы (мануфактура, V&A). С 1814 года, при директоре фон Оппеле, мечи пишут уже без звезды, широкими неровными мазками.', 'В V&A хранятся вазы дрезденской мастерской Вольфсон второй половины XIX века, сделанные в подражание мейсенскому фарфору периода Марколини, — но с синей монограммой AR, а не с мечами и звездой.', null, 'Годы 1774–1814 совпадают у мануфактуры (брошюра, страница к 300-летию, история) и V&A; antique-marks.com начинает период с 1773 года.', 50, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1774 – 1814» (дата сопоставлена по вёрстке)', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'второй раздел', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O121775' order by created_at, id limit 1), 'Marks and inscriptions; Summary description', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «1763-1823»', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O307858' order by created_at, id limit 1), 'Brief description', array['fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814'), 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1774 – 1814» (дата сопоставлена по вёрстке) [years, description, placement]: «Schwertermarke mit Stern unterhalb der Schwerter auf Anweisung des neuen Direktors Graf Camillo Marcolini, sogenannter „Marcolini-Stern“ bzw. „Marcolini-Marke“.»
— 300 Years Swords Anniversary, второй раздел [years, description]: «From 1774 onwards, a "Marcolini star" was added to the trademark below the swords.»
— Soup plate, Meissen porcelain factory, ca. 1800–1810 (1978-1855), Marks and inscriptions; Summary description [years, description, dating]: «Factory mark, in blue - crossed swords with a star»
— Soup plate, Meissen porcelain factory, ca. 1800–1810 (1978-1855), Summary description [years, dating]: «This plate was made towards the end of the period (1774-1814) when the Italian born Camillo Marcolini was director of the Meissen factory»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1763-1823» [description, placement]: «Under the direction of Count Marcolini, a star was added to the swords between the handles»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [description]: «1773-1814 -- Marcolini period blue crossed swords mark with asterix below or between crosspieces.»
— 300 Years Swords Anniversary, второй раздел [dating]: «With the new director Carl Wilhelm von Oppel from 1814, the swords change again and are henceforth characterised by broad, irregular brushstrokes.»
— Vase and cover, Wolfsohn of Dresden, 19th century (429&A-1903), Brief description [fakes]: «Mark, A R in monogram, in blue. Made by Wolfsohn of Dresden, in imitation of MEissen porcelain of the Marcolini period. German; second half of 19th century.»

Проверка: Независимая проверка годов (2026-12-08): 1774–1814; источники проверяющего: antique-marks.com, christies.com.cn, meissen.com. Сходится: 1774–1814 (брошюра Meissen тоже «1774 – 1814»). Мелкие расхождения: antique-marks/meissen-marks — 1773–1814; meidabank объединяет период под заголовком «1763-1823» без точной границы звезды. Положение звезды описывают по-разному: между рукоятями (meidabank, antique-marks) или под мечами (сайт Meissen, Christie''s).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-so-zvezdoy-markolini-1774-1814') and note = 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1774 – 1814» (дата сопоставлена по вёрстке) [years, description, placement]: «Schwertermarke mit Stern unterhalb der Schwerter auf Anweisung des neuen Direktors Graf Camillo Marcolini, sogenannter „Marcolini-Stern“ bzw. „Marcolini-Marke“.»
— 300 Years Swords Anniversary, второй раздел [years, description]: «From 1774 onwards, a "Marcolini star" was added to the trademark below the swords.»
— Soup plate, Meissen porcelain factory, ca. 1800–1810 (1978-1855), Marks and inscriptions; Summary description [years, description, dating]: «Factory mark, in blue - crossed swords with a star»
— Soup plate, Meissen porcelain factory, ca. 1800–1810 (1978-1855), Summary description [years, dating]: «This plate was made towards the end of the period (1774-1814) when the Italian born Camillo Marcolini was director of the Meissen factory»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1763-1823» [description, placement]: «Under the direction of Count Marcolini, a star was added to the swords between the handles»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [description]: «1773-1814 -- Marcolini period blue crossed swords mark with asterix below or between crosspieces.»
— 300 Years Swords Anniversary, второй раздел [dating]: «With the new director Carl Wilhelm von Oppel from 1814, the swords change again and are henceforth characterised by broad, irregular brushstrokes.»
— Vase and cover, Wolfsohn of Dresden, 19th century (429&A-1903), Brief description [fakes]: «Mark, A R in monogram, in blue. Made by Wolfsohn of Dresden, in imitation of MEissen porcelain of the Marcolini period. German; second half of 19th century.»

Проверка: Независимая проверка годов (2026-12-08): 1774–1814; источники проверяющего: antique-marks.com, christies.com.cn, meissen.com. Сходится: 1774–1814 (брошюра Meissen тоже «1774 – 1814»). Мелкие расхождения: antique-marks/meissen-marks — 1773–1814; meidabank объединяет период под заголовком «1763-1823» без точной границы звезды. Положение звезды описывают по-разному: между рукоятями (meidabank, antique-marks) или под мечами (сайт Meissen, Christie''s).');

-- Марка meissen/razmazannye-mechi-1814-1850

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'razmazannye-mechi-1814-1850', '«Размазанные» мечи (Schmierschwerter)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1814, 1850, 'от директорства фон Оппеля до середины XIX века', true, 'low'::confidence_level,
  'На дне, подглазурным синим.', 'Мечи первой половины XIX века, написанные широкими неровными мазками кисти; брошюра мануфактуры называет их «Schmierschwerter». Мануфактура связывает перемену с приходом директора Карла Вильгельма фон Оппеля в 1814 году. Знак без звезды и без точки, нередко небольшой и небрежный. По meidabank.de, примерно с 1824 до 1850 года мечи писали особенно небрежно, поэтому эти годы называют «смазанным» периодом. Справочник antique-marks.com для 1814–1824 годов описывает мечи с прямыми рукоятями и вертикальной чертой под ними. От более поздних «кнауф-мечей» отличаются отсутствием наверший на рукоятях.', 'Широкие неровные мазки без звезды и точки указывают на XIX век — примерно от 1814 года до середины столетия, когда появляются мечи с навершиями на рукоятях. Границы источники дают по-разному, поэтому марка датирует предмет лишь ориентировочно.', null, 'Небольшие мечи первой половины XIX века, по meidabank.de, бывает трудно отличить от марок XVIII века, и их иногда путают с мечами около 1730–1740 годов.', 'Мануфактура: с 1814 года (страница к 300-летию) или с 1815 года (брошюра, общая позиция «1815–1924» для «размазанных» и «кнауф-мечей»), конец отдельно не указан; meidabank.de: «смазанный» период 1824 — около 1850; antique-marks.com: 1814–1824 — мечи с вертикальной чертой, 1825–1924 — мечи с изогнутыми рукоятями. Годы 1814–1850 поставлены условно.', 60, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'второй раздел', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «1824-1923»', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850'), 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, второй раздел [years, description]: «With the new director Carl Wilhelm von Oppel from 1814, the swords change again and are henceforth characterised by broad, irregular brushstrokes.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке) [years, description]: «Schwertermarke in verschiedenen Ausführungen, darunter die sogenannten „Schmierschwerter“ (breite, unregelmäßige Pinselstriche) sowie die „Knaufschwerter“ (breiter Knauf).»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [years, description]: «Between 1824 and circa 1850, the stamps were painted quite negligently. This quarter of a century is therefore referred to as a so-called "lubrication period".»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [dating]: «These mostly relatively small swords from the first half of the 19th century are often difficult to distinguish from those of the 18th century and are occasionally confused with the stamps of the period around 1730-1740.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1814-1824 -- blue crossed swords mark with straight hilts and vertical bar below»

Проверка: Независимая проверка годов (2026-12-08): 1814–1850; источники проверяющего: meidabank.de, meissen.com, pressglas-korrespondenz.de. Границы расходятся: начало 1814 (сайт Meissen), 1815 (Pressglas-Korrespondenz, брошюра Meissen) или 1824 (meidabank; 1817–1824 у него — мечи с римскими I/II); конец ок. 1850 (meidabank) или 1840 (Pressglas-Korrespondenz со ссылкой на sammler.com). Официальная брошюра Meissen (Image_Broschuere.pdf) не разделяет «размазанные» и кнауф-мечи и даёт общий период «1815 – 1924».'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'razmazannye-mechi-1814-1850') and note = 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, второй раздел [years, description]: «With the new director Carl Wilhelm von Oppel from 1814, the swords change again and are henceforth characterised by broad, irregular brushstrokes.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке) [years, description]: «Schwertermarke in verschiedenen Ausführungen, darunter die sogenannten „Schmierschwerter“ (breite, unregelmäßige Pinselstriche) sowie die „Knaufschwerter“ (breiter Knauf).»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [years, description]: «Between 1824 and circa 1850, the stamps were painted quite negligently. This quarter of a century is therefore referred to as a so-called "lubrication period".»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [dating]: «These mostly relatively small swords from the first half of the 19th century are often difficult to distinguish from those of the 18th century and are occasionally confused with the stamps of the period around 1730-1740.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1814-1824 -- blue crossed swords mark with straight hilts and vertical bar below»

Проверка: Независимая проверка годов (2026-12-08): 1814–1850; источники проверяющего: meidabank.de, meissen.com, pressglas-korrespondenz.de. Границы расходятся: начало 1814 (сайт Meissen), 1815 (Pressglas-Korrespondenz, брошюра Meissen) или 1824 (meidabank; 1817–1824 у него — мечи с римскими I/II); конец ок. 1850 (meidabank) или 1840 (Pressglas-Korrespondenz со ссылкой на sammler.com). Официальная брошюра Meissen (Image_Broschuere.pdf) не разделяет «размазанные» и кнауф-мечи и даёт общий период «1815 – 1924».');

-- Марка meissen/knauf-mechi-1850-1924

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'knauf-mechi-1850-1924', 'Кнауф-мечи (мечи с навершиями)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1850, 1924, 'вторая половина XIX — начало XX века', true, 'medium'::confidence_level,
  'На дне, подглазурным синим. По meidabank.de, на посуде с «луковичным» декором с 1888 года мечи повторяются ещё и в самом рисунке.', 'Скрещённые мечи со слегка изогнутыми клинками и навершиями (по-немецки Knauf) на концах рукоятей. Брошюра мануфактуры называет их «Knaufschwerter» и выделяет по широкому навершию; meidabank.de описывает навершие как точку на конце каждой рукояти и сообщает, что такие мечи стали писать около 1850 года. В музее замка Вернигероде тарелка около 1850 года описана с маркой «Knaufschwerter ab 1850». Навершия отличают этот знак от мечей первой половины XIX века, а отсутствие точки между клинками — от марки времени Пфайффера.', 'Навершия на рукоятях указывают на период примерно с 1850 года до 1924-го, когда при директоре Пфайффере между клинками появилась точка. Внутри этого периода марка почти не меняется, поэтому для более точной даты нужны номера формы, декор и другие признаки.', null, null, 'Начальный год (около 1850) — у meidabank.de и в описании музея Вернигероде; мануфактура включает «кнауф-мечи» в общую позицию 1815–1924 без отдельного начала. antique-marks.com для 1825–1924 описывает лишь «мечи с изогнутыми рукоятями». Конец периода определён началом марки Пфайффера (1924).', 70, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924'), (select id from reference_sources where url = 'https://st.museum-digital.de/object/14045' order by created_at, id limit 1), 'Beschreibung; Hergestellt: um 1850', array['years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «1824-1923»; раздел «"Onion Pattern"»', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'раздел о XX веке', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924'), 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке) [years, description]: «Schwertermarke in verschiedenen Ausführungen, darunter die sogenannten „Schmierschwerter“ (breite, unregelmäßige Pinselstriche) sowie die „Knaufschwerter“ (breiter Knauf).»
— Porzellanteller mit Watteaumalerei, um 1850, Beschreibung; Hergestellt: um 1850 [years, dating]: «Marke: Meissen, Knaufschwerter ab 1850»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [years, description]: «Around 1850, the swords were created with slightly curved blades and a point as a pommel at each end of the handle (referred to by the trade as "Knauf-Schwerter").»
— Markings and numbering of Meissen porcelain, раздел «"Onion Pattern"» [placement]: «the swords have been repeated in the decor since 1888.»
— 300 Years Swords Anniversary, раздел о XX веке [dating]: «From 1924 to 1934, the Crossed Swords were given the "Pfeiffer Dot" between the blades.»

Проверка: Независимая проверка годов (2026-12-08): 1850–1924; источники проверяющего: erlebniswelt-meissen.com, meidabank.de, st.museum-digital.de. Начало ок. 1850 — meidabank и музей замка Вернигероде (museum-digital, предмет «um 1850»); конец 1924 — переход к мечам с точкой Пфайффера (сайт и брошюра Meissen, meidabank). antique-marks даёт для мечей «with curved handles» 1825–1924, официальная брошюра — 1815–1924 без деления на подвиды.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'knauf-mechi-1850-1924') and note = 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1815 – 1924» (дата сопоставлена по вёрстке) [years, description]: «Schwertermarke in verschiedenen Ausführungen, darunter die sogenannten „Schmierschwerter“ (breite, unregelmäßige Pinselstriche) sowie die „Knaufschwerter“ (breiter Knauf).»
— Porzellanteller mit Watteaumalerei, um 1850, Beschreibung; Hergestellt: um 1850 [years, dating]: «Marke: Meissen, Knaufschwerter ab 1850»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «1824-1923» [years, description]: «Around 1850, the swords were created with slightly curved blades and a point as a pommel at each end of the handle (referred to by the trade as "Knauf-Schwerter").»
— Markings and numbering of Meissen porcelain, раздел «"Onion Pattern"» [placement]: «the swords have been repeated in the decor since 1888.»
— 300 Years Swords Anniversary, раздел о XX веке [dating]: «From 1924 to 1934, the Crossed Swords were given the "Pfeiffer Dot" between the blades.»

Проверка: Независимая проверка годов (2026-12-08): 1850–1924; источники проверяющего: erlebniswelt-meissen.com, meidabank.de, st.museum-digital.de. Начало ок. 1850 — meidabank и музей замка Вернигероде (museum-digital, предмет «um 1850»); конец 1924 — переход к мечам с точкой Пфайффера (сайт и брошюра Meissen, meidabank). antique-marks даёт для мечей «with curved handles» 1825–1924, официальная брошюра — 1815–1924 без деления на подвиды.');

-- Марка meissen/mechi-s-tochkoy-pfayffera-1924-1934

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'mechi-s-tochkoy-pfayffera-1924-1934', 'Мечи с точкой Пфайффера', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1924, 1934, 'директорство Макса Адольфа Пфайффера', false, 'high'::confidence_level,
  'На дне, подглазурным синим; точка — вверху, между клинками.', 'Скрещённые мечи с точкой в верхней части знака — между клинками, у их остриёв. Точку ввели по распоряжению директора Макса Адольфа Пфайффера, и мануфактура называет её «точкой Пфайффера» (Pfeiffer-Punkt). Положение точки — главное отличие от марки «точечного периода» 1760–1770-х годов, где точка стоит внизу, между рукоятями. Звезды, дуги или наверший у этого знака нет. Мануфактура, meidabank.de и antique-marks.com независимо друг от друга дают для него одни и те же годы.', 'Точка между верхними концами клинков датирует предмет 1924–1934 годами. Пфайффер стал директором в 1918 году, но точку, по данным мануфактуры и meidabank.de, ставили только с 1924-го.', null, null, 'Годы 1924–1934 у всех найденных источников одинаковы. Положение точки: мануфактура — «между клинками» / «вверху между клинками», meidabank.de — «между остриями», antique-marks.com — «между верхними концами клинков». Положение «между рукоятями», указанное в задании, источниками не подтверждено: между рукоятями стоит точка 1760–1770-х годов.', 80, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1924 – 1934» (дата сопоставлена по вёрстке)', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'раздел о XX веке', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «From 1924»', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), (select id from reference_sources where url = 'https://www.meissen.com/de/geschichte' order by created_at, id limit 1), 'раздел о 1918 г.', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934'), 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1924 – 1934» (дата сопоставлена по вёрстке) [years, description, placement]: «Schwertermarke mit Punkt oben zwischen den Klingen auf Anweisung des Manufakturdirektors Max Adolf Pfeiffer, sogenannter „Pfeiffer-Punkt“.»
— 300 Years Swords Anniversary, раздел о XX веке [years, description]: «From 1924 to 1934, the Crossed Swords were given the "Pfeiffer Dot" between the blades.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [years, description, dating]: «Under the direction of Max Adolf Pfeiffer, 1924-1934, the swords carried a point between the tips.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1924-1934 -- blue crossed swords mark with dot between top of blades.»
— History of the MEISSEN porcelain manufactory (Geschichte), раздел о 1918 г. [dating]: «the Meissen porcelain manufactory was nationalized and renamed the State Porcelain Manufactory Meissen. In the same year, Max Adolf Pfeiffer was appointed director.»

Проверка: Независимая проверка годов (2026-12-08): 1924–1934; источники проверяющего: antique-marks.com, meidabank.de, meissen.com.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-tochkoy-pfayffera-1924-1934') and note = 'Основания фактов (конвейер контента, план 3):
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиция с датой «1924 – 1934» (дата сопоставлена по вёрстке) [years, description, placement]: «Schwertermarke mit Punkt oben zwischen den Klingen auf Anweisung des Manufakturdirektors Max Adolf Pfeiffer, sogenannter „Pfeiffer-Punkt“.»
— 300 Years Swords Anniversary, раздел о XX веке [years, description]: «From 1924 to 1934, the Crossed Swords were given the "Pfeiffer Dot" between the blades.»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [years, description, dating]: «Under the direction of Max Adolf Pfeiffer, 1924-1934, the swords carried a point between the tips.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1924-1934 -- blue crossed swords mark with dot between top of blades.»
— History of the MEISSEN porcelain manufactory (Geschichte), раздел о 1918 г. [dating]: «the Meissen porcelain manufactory was nationalized and renamed the State Porcelain Manufactory Meissen. In the same year, Max Adolf Pfeiffer was appointed director.»

Проверка: Независимая проверка годов (2026-12-08): 1924–1934; источники проверяющего: antique-marks.com, meidabank.de, meissen.com.');

-- Марка meissen/edinye-mechi-s-1934

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'edinye-mechi-s-1934', 'Мечи единого рисунка (с 1934 года)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1934, null, 'с 1934 года: время ГДР (VEB) и современность', false, 'medium'::confidence_level,
  'На дне, подглазурным синим, от руки. По мануфактуре, черта шлифовки под маркой означает второй сорт, несколько черт — бой и брак, предмет без черты — первый сорт. С 1948 года в дно вдавлен знак года (DPMA).', 'Скрещённые мечи без точки, звезды и наверший, написанные по единому образцу. Мануфактура пишет, что после 1934 года знак менялся лишь незначительно; по meidabank.de, с 1947 года применяются одинаковые, слегка изогнутые внутрь мечи. Мечи по-прежнему наносят на каждый предмет вручную кобальтом под глазурь. В брошюре мануфактуры отдельно отмечено незначительное обновление рисунка с 2018 года в рамках нового фирменного стиля. Отдельной марки для времени ГДР, когда мануфактура была народным предприятием (VEB), найденные источники не выделяют.', 'Сама марка после 1934 года почти не меняется, поэтому датируют по сопутствующим знакам. С 1948 года на предметах есть знак года (DPMA); по meidabank.de, он добавляется к номеру формовщика, сначала в виде геометрической фигуры, с 1980 года — буквы. На предметах с подглазурной синей росписью, по meidabank.de, у марки ставили дополнительный знак: 1951–1953 — точку под мечами, 1953–1957 — вертикальную черту под ними, 1957–1972 — горизонтальную черту под ними, 1972–1980 — вертикальную черту рядом, с 1980 года — горизонтальную черту рядом. Вариант 1945–1947 годов с дугой под мечами — отдельная запись.', null, null, 'Начало периода: мануфактура — 1934 (страница к 300-летию и брошюра); meidabank.de — 1947, после варианта 1945–1947 годов с дугой; antique-marks.com — 1947–1973 «мечи с прямыми гардами», с 1974 года — с надписью «Meissen» под мечами (другими источниками не подтверждено, в описание не включено).', 90, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/300-years-swords' order by created_at, id limit 1), 'раздел о XX веке; первый раздел', array['years', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://www.erlebniswelt-meissen.com/media/wysiwyg/PDF/Image_Broschuere.pdf' order by created_at, id limit 1), 'с. 3, «Die Schwerter im Wandel der Zeit», позиции с датами «ab 1934» и «seit 2018» (даты сопоставлены по вёрстке)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «From 1924»; раздел «Underglaze blue decoration at the edge of the underside starting from 1950»; раздел «Year-marks»', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://www.dpma.de/das-dpma/wir-ueber-uns/geschichte/30-jahre-deutsche-einheit/traditionsmarken-ost/die-gekreuzten-schwerter' order by created_at, id limit 1), 'раздел «Die älteste deutsche Marke», последний абзац', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://www.meissen.com/en/meissen-originals' order by created_at, id limit 1), 'раздел о шлифовочных метках', array['placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934'), 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, раздел о XX веке [years, description]: «After 1934, the uniform sword mark was only very slightly altered.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиции с датами «ab 1934» и «seit 2018» (даты сопоставлены по вёрстке) [years, description]: «Gleichförmige Schwertermarke, nur noch geringfügige Veränderungen im Zuge einer Erneuerung des Corporate Designs.»
— 300 Years Swords Anniversary, первый раздел [description, placement]: «To this day, the swords are hand-applied to each individual porcelain in cobalt blue underglaze painting by specially»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [description, years]: «1945-1947, the two swords were connected by a bow below. From 1947 uniform and slightly inwardly curved swords are in use.»
— Markings and numbering of Meissen porcelain, раздел «Underglaze blue decoration at the edge of the underside starting from 1950» [dating]: «1951-1953 a point below the swords mark 1953-1957 a vertical line below the swords mark 1957-1972 a horizontal line below the swords mark 1972-1980 a vertical line next to the swords mark From 1980 a horizontal line next to the swords mark»
— Markings and numbering of Meissen porcelain, раздел «Year-marks» [dating]: «From 1948, a year sign is added to the Bossierer number. Initially in geometric form, from 1980 in alphabetical form»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», последний абзац [dating]: «Ab 1948 prägte man als zusätzliche Markierung in den Boden eines jeden Stückes "Meissener Porzellan" ein Jahreszeichen.»
— MEISSEN: Recognize originals, раздел о шлифовочных метках [placement]: «1st choice = a product without a grind mark; 2nd choice = a grind mark below the mark;»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years]: «1947-1973 -- blue crossed swords mark with straight crosspieces.»

Проверка: Независимая проверка годов (2026-12-08): 1934–н. в.; источники проверяющего: erlebniswelt-meissen.com, meidabank.de, meissen.com. Мануфактура (сайт и брошюра) ведёт единый рисунок с 1934; meidabank и antique-marks (1947–1973, «straight crosspieces») — с 1947, после варианта с дугой 1945–1947. В брошюре Meissen есть отдельная ступень «seit 2018» — незначительная правка в рамках обновления фирменного стиля.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'edinye-mechi-s-1934') and note = 'Основания фактов (конвейер контента, план 3):
— 300 Years Swords Anniversary, раздел о XX веке [years, description]: «After 1934, the uniform sword mark was only very slightly altered.»
— Porzellan-Manufaktur Meissen. Image-Broschüre (разворот «Die Schwerter im Wandel der Zeit»), с. 3, «Die Schwerter im Wandel der Zeit», позиции с датами «ab 1934» и «seit 2018» (даты сопоставлены по вёрстке) [years, description]: «Gleichförmige Schwertermarke, nur noch geringfügige Veränderungen im Zuge einer Erneuerung des Corporate Designs.»
— 300 Years Swords Anniversary, первый раздел [description, placement]: «To this day, the swords are hand-applied to each individual porcelain in cobalt blue underglaze painting by specially»
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [description, years]: «1945-1947, the two swords were connected by a bow below. From 1947 uniform and slightly inwardly curved swords are in use.»
— Markings and numbering of Meissen porcelain, раздел «Underglaze blue decoration at the edge of the underside starting from 1950» [dating]: «1951-1953 a point below the swords mark 1953-1957 a vertical line below the swords mark 1957-1972 a horizontal line below the swords mark 1972-1980 a vertical line next to the swords mark From 1980 a horizontal line next to the swords mark»
— Markings and numbering of Meissen porcelain, раздел «Year-marks» [dating]: «From 1948, a year sign is added to the Bossierer number. Initially in geometric form, from 1980 in alphabetical form»
— Die gekreuzten Schwerter (Reihe «30 Jahre Deutsche Einheit – Traditionsmarken Ost»), раздел «Die älteste deutsche Marke», последний абзац [dating]: «Ab 1948 prägte man als zusätzliche Markierung in den Boden eines jeden Stückes "Meissener Porzellan" ein Jahreszeichen.»
— MEISSEN: Recognize originals, раздел о шлифовочных метках [placement]: «1st choice = a product without a grind mark; 2nd choice = a grind mark below the mark;»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years]: «1947-1973 -- blue crossed swords mark with straight crosspieces.»

Проверка: Независимая проверка годов (2026-12-08): 1934–н. в.; источники проверяющего: erlebniswelt-meissen.com, meidabank.de, meissen.com. Мануфактура (сайт и брошюра) ведёт единый рисунок с 1934; meidabank и antique-marks (1947–1973, «straight crosspieces») — с 1947, после варианта с дугой 1945–1947. В брошюре Meissen есть отдельная ступень «seit 2018» — незначительная правка в рамках обновления фирменного стиля.');

-- Марка meissen/mechi-s-dugoy-1945-1947

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'meissen'), 'mechi-s-dugoy-1945-1947', 'Мечи с дугой под ними', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1945, 1947, 'первые послевоенные годы', false, 'low'::confidence_level,
  'На дне, синим (antique-marks.com относит знак к подглазурным маркам).', 'Послевоенный вариант марки: под скрещёнными мечами — дуга, соединяющая их внизу. meidabank.de описывает её как дугу, связывающую два меча снизу, antique-marks.com — как полумесяц под мечами. Это годы, когда после остановки производства в 1945 году и демонтажа части оборудования Советской военной администрацией мануфактура возобновила работу при директоре Герберте Нойхаузе. Описаний этой марки у музеев или самой мануфактуры найти не удалось, поэтому сведения о ней предварительные.', 'Дуга под мечами относит предмет к 1945–1947 годам — так у обоих найденных справочников. С 1947 года, по meidabank.de, снова пишут одинаковые мечи без добавочных знаков.', null, null, 'Оба источника вторичные и описывают знак по-разному (дуга, соединяющая мечи, или полумесяц под ними); годы совпадают. Мануфактура в своей хронологии этот вариант отдельно не выделяет (у неё с 1934 года — «единая марка»). На Wikimedia Commons есть фото «марки 1946 года» (см. commons_candidates) — его стоит сверить с описанием.', 100, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-dugoy-1945-1947'), (select id from reference_sources where url = 'https://meidabank.de/en/model-numbers' order by created_at, id limit 1), 'раздел «The "crossed swords"», подраздел «From 1924»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-dugoy-1945-1947'), (select id from reference_sources where url = 'https://antique-marks.com/meissen-marks.html' order by created_at, id limit 1), 'список «The Meissen Blue Crossed Swords and Augustus Rex marks»', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-dugoy-1945-1947'), (select id from reference_sources where url = 'https://www.meissen.com/de/geschichte' order by created_at, id limit 1), 'раздел о 1945–1946 гг.', array['history']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-dugoy-1945-1947'), 'Основания фактов (конвейер контента, план 3):
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [years, description]: «1945-1947, the two swords were connected by a bow below. From 1947 uniform and slightly inwardly curved swords are in use.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1945-1947 -- blue crossed swords mark with crescent below.»
— History of the MEISSEN porcelain manufactory (Geschichte), раздел о 1945–1946 гг. [history]: «between June and September 1945, several production facilities were dismantled by the Soviet Military Administration. Under director Herbert Neuhaus, production resumed with approximately 200 employees»

Проверка: Независимая проверка годов (2026-12-08): 1945–1947; источники проверяющего: antique-marks.com, meidabank.de. Оба источника — вторичные справочники; музейного или официального подтверждения не найдено (на сайте мануфактуры и в её брошюре этот вариант не упомянут). antique-marks называет элемент «crescent» (полумесяц), meidabank — «bow» (дуга).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'meissen') and slug = 'mechi-s-dugoy-1945-1947') and note = 'Основания фактов (конвейер контента, план 3):
— Markings and numbering of Meissen porcelain, раздел «The "crossed swords"», подраздел «From 1924» [years, description]: «1945-1947, the two swords were connected by a bow below. From 1947 uniform and slightly inwardly curved swords are in use.»
— Meissen marks, список «The Meissen Blue Crossed Swords and Augustus Rex marks» [years, description]: «1945-1947 -- blue crossed swords mark with crescent below.»
— History of the MEISSEN porcelain manufactory (Geschichte), раздел о 1945–1946 гг. [history]: «between June and September 1945, several production facilities were dismantled by the Soviet Military Administration. Under director Herbert Neuhaus, production resumed with approximately 200 employees»

Проверка: Независимая проверка годов (2026-12-08): 1945–1947; источники проверяющего: antique-marks.com, meidabank.de. Оба источника — вторичные справочники; музейного или официального подтверждения не найдено (на сайте мануфактуры и в её брошюре этот вариант не упомянут). antique-marks называет элемент «crescent» (полумесяц), meidabank — «bow» (дуга).');

-- ==== marks/ru/gardner.json

-- Фабрика gardner

insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)
values ('gardner', 'Гарднеръ (Вербилки)', 'factory'::maker_kind, 'Фабрика Ф.Я. Гарднера', 'RU', 'Вербилки', 1766, 1891, false)
on conflict (slug) do nothing;

update makers set name_original = coalesce(name_original, 'Фабрика Ф.Я. Гарднера'), country_code = coalesce(country_code, 'RU'), city = coalesce(city, 'Вербилки'), active_from = coalesce(active_from, 1766), active_to = coalesce(active_to, 1891) where slug = 'gardner';

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Орденские сервизы завода Гарднера', 'И. Р. Багдасарова', 2017, 'Журнал «Коллекция» (sammlung.ru); текст из каталога выставки Государственного Эрмитажа «Из сервизных кладовых» (2016)', 'https://sammlung.ru/?p=2533', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://sammlung.ru/?p=2533');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля', 'Н. В. Шарикова', null, 'Музеи Московского Кремля', 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Завод Гарднера. Историческая справка', null, null, 'Музеи Московского Кремля, «Коллекция онлайн»', 'https://collectiononline.kreml.ru/entity/AVTOR/648', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/648');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость»', null, null, 'Музей-заповедник «Кузнецкая крепость»', 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu/klejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost.html', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu/klejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Марки на изделиях завода Гарднера в Вербилках', 'Ольга Новикова', 2008, 'Журнал «Антиквариат, предметы искусства и коллекционирования», № 56 (перепечатка на antiqueland.ru)', 'https://antiqueland.ru/articles/1108/', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://antiqueland.ru/articles/1108/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate, Gardner Porcelain Factory, late 18th century (O278489)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O278489/', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278489/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate, Gardner Porcelain Factory, first half of 19th century (O278492)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O278492/', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278492/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Figure and cover, Gardner Porcelain Factory, middle of 19th century (O308287)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O308287/', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O308287/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot, Gardner Porcelain Factory, ca. 1880–1920 (O1263572)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O1263572/teapot-gardner-porcelain-factory', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O1263572/teapot-gardner-porcelain-factory');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup from a tea and coffee service, one of six (25.29.13)', null, null, 'Hillwood Estate, Museum & Gardens', 'https://hillwoodmuseum.org/collection/item/25.29.13', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.29.13');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Platter (25.444)', null, null, 'Hillwood Estate, Museum & Gardens', 'https://www.hillwoodmuseum.org/collection/item/25.444', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.444');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Figure group (25.57)', null, null, 'Hillwood Estate, Museum & Gardens', 'https://hillwoodmuseum.org/collection/item/25.57', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.57');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Merrymakers (25.71)', null, null, 'Hillwood Estate, Museum & Gardens', 'https://www.hillwoodmuseum.org/collection/item/25.71', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.71');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bureaucrat and the Street Cobbler (25.460)', null, null, 'Hillwood Estate, Museum & Gardens', 'https://www.hillwoodmuseum.org/collection/item/25.460', 'museum'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.460');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Завод Гарднера — клейма', null, null, 'Антикварный салон «СОВ-АРТ», справочник антиквара', 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Вербилки (история подмосковного русского фарфора)', null, null, 'Монетник (monetnik.ru)', 'https://www.monetnik.ru/obuchenie/antikvariat/verbilki-farfor-istoriya/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.monetnik.ru/obuchenie/antikvariat/verbilki-farfor-istoriya/');

insert into maker_reference_texts (maker_id, body_ru) select (select id from makers where slug = 'gardner'), '## Основание
Фарфоровый завод в селе Вербилки Дмитровского уезда Московской губернии основал купец Франц Яковлевич (Фрэнсис) Гарднер. Большинство источников называют его англичанином, «Коллекция онлайн» Музеев Московского Кремля — шотландским купцом. До середины XX века основание завода относили к 1754 году, и эта дата стояла в заводских документах. В книге Ю. А. Арбата «Фарфоровый городок» (1957) датой основания принят 1766 год — по протоколу Мануфактур-коллегии от 18 января 1766 года, разрешавшему Гарднеру построить фабрику; эта дата закрепилась в литературе. Первых мастеров Гарднер пригласил из Мейсена, позже на заводе работали в основном русские специалисты. Это было первое частное фарфоровое производство в России.

## Орденские сервизы и ранние марки
В 1777–1785 годах завод исполнил для императорского двора четыре орденских сервиза: Георгиевский (1777–1778), Андреевский (1778–1780), Александровский (1778–1780) и Владимирский (1783–1785). В 1770-х — начале 1780-х годов изделия маркировали главным образом синей подглазурной латинской буквой G, иногда — заимствованной у Мейсена маркой в виде скрещённых мечей кобальтом; в массе ставили производственные знаки — числа, кружки, звёздочки. В 1785 году московский губернатор дал заводу право изображать св. Георгия Победоносца (герб Москвы). С 1800-х годов на изделиях появляются оттиснутые в массе надписи GARDNER или ГАРДНЕР.

## XIX век: фаянс, опак, новые марки
В 1829 году заводом владели сыновья основателя — Пётр и Николай Францевичи. В том же году на заводе начали осваивать фаянс, первые результаты получили к 1833 году; с середины 1840-х годов выпускали опак — непрозрачную фаянсовую массу. В 1843 году на заводе работало 350 человек. В 1856 году П. Ф. Гарднер учредил «Компанию гарднеровского фарфоро-фаянсового завода»; в начале 1860-х годов завод перешёл к Павлу Петровичу Гарднеру, после его смерти в 1864 году — к вдове, Елизавете Николаевне, последней владелице из семьи. В 1884 году на фабрике трудились от 700 до 900 человек. Право ставить на марке государственный герб завод получил в середине XIX века (статья О. Новиковой называет 1853 год, популярные обзоры — 1855-й); в 1870–1890-х годах двуглавый орёл входит в печатные марки завода.

## Переход к М. С. Кузнецову
Гарднеровский период завершился продажей завода М. С. Кузнецову. Год продажи в источниках расходится: 1891 — у И. Р. Багдасаровой (Эрмитаж), в статье Н. В. Шариковой (Музеи Московского Кремля), у музея «Кузнецкая крепость» и О. Новиковой; 1892 — в справке «Коллекции онлайн» Музеев Московского Кремля и у Музея Виктории и Альберта. Кузнецов включил завод в «Товарищество производства фарфоровых и фаянсовых изделий М. С. Кузнецова» (Дмитровская фабрика) и отдельно приобрёл право сохранить прежнюю гарднеровскую марку; печатная марка с двуглавым орлом использовалась и при нём.

## После 1917 года
После Октябрьской революции завод национализировали; с 1918 года он носит название Дмитровский фарфоровый завод. Марки советского и более позднего времени в этот раздел справочника не входят.'
where (select id from makers where slug = 'gardner') is not null on conflict (maker_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'основной текст, раздел о выборе завода; примечание 7; вступление', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf' order by created_at, id limit 1), 'с. 172–173', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/648' order by created_at, id limit 1), 'Историческая справка', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu/klejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost.html' order by created_at, id limit 1), 'раздел «Клейма фабрики Гарднера»; раздел о клеймах Товарищества М.С. Кузнецова', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O1263572/teapot-gardner-porcelain-factory' order by created_at, id limit 1), 'Object history', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://antiqueland.ru/articles/1108/' order by created_at, id limit 1), 'раздел о владельцах; раздел о фаянсе и опаке; раздел о 1880-х годах; заключение', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'gardner'), (select id from reference_sources where url = 'https://www.monetnik.ru/obuchenie/antikvariat/verbilki-farfor-istoriya/' order by created_at, id limit 1), 'раздел о Гарднере', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

-- Марка gardner/latinskaya-g-kobaltom-1770-1790

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'latinskaya-g-kobaltom-1770-1790', 'Латинская «G» кобальтом', 'G', 'начальная буква фамилии Gardner (Гарднер)', null, 'underglaze'::mark_type,
  array['cobalt', 'blue']::text[], array['monogram']::text[], 1770, 1790, '1770-е — 1780-е годы', true, 'medium'::confidence_level,
  'На дне изделия, синей краской под глазурью; рядом в массе бывают производственные знаки — числа, кружки, звёздочки.', 'Ранняя заводская марка Гарднера — одна латинская буква G, нанесённая синим кобальтом до глазурования, поэтому краска лежит под слоем глазури и не стирается. Буква означает фамилию владельца. Именно такой маркой снабжены предметы основных составов орденских сервизов конца 1770-х — 1780-х годов. Рядом с буквой встречаются производственные знаки в массе: числа, кружки, шестиконечные звёздочки; это пометы производства, а не отдельные марки. Одиночная G без оттиска фамилии в массе отличает ранний период от марок начала XIX века, где синяя G сочетается с вдавленной надписью GARDNER или ГАРДНЕР. Музейные описания фиксируют и оттенки краски: у одного блюда Хиллвуда буква описана как серая подглазурная.', 'Одиночная синяя подглазурная G без оттиснутой фамилии указывает на 1770-е — 1780-е годы; по И. Р. Багдасаровой — главным образом 1770-е — начало 1780-х. Если рядом в массе вдавлено GARDNER или ГАРДНЕР, предмет относится уже к XIX веку (см. следующую марку).', null, null, 'Годы расходятся: И. Р. Багдасарова (Эрмитаж) — главным образом 1770-е — начало 1780-х годов; справочник «СОВ-АРТ» — 1770–1790. Верхняя граница 1790 взята по вторичному источнику, поэтому годы приблизительные.', 10, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'примечание 7; раздел о технике изготовления орденских сервизов', array['years', 'description', 'placement', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790'), (select id from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera' order by created_at, id limit 1), 'клеймо № 2', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278489/' order by created_at, id limit 1), 'Marks and inscriptions, датировка late 18th century', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790'), (select id from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.444' order by created_at, id limit 1), 'Marks/Inscription', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790'), 'Основания фактов (конвейер контента, план 3):
— Орденские сервизы завода Гарднера, примечание 7 [years, description]: «В 1770-е – начале 1780-х годов маркой завода Гарднера служила главным образом синяя подглазурная латинская буква G или заимствованное клеймо Мейсена в виде кобальтовых скрещённых мечей.»
— Орденские сервизы завода Гарднера, раздел о технике изготовления орденских сервизов [description, placement, dating]: «Изделия основных составов снабжены синими подглазурными марками в виде латинской буквы G («Gardner»), характерными для подмосковного завода Франца Гарднера 1770-х – начала 1780-х годов, а также производственными знаками в массе: числами, кружочками, шестиконечными звёздочками.»
— Завод Гарднера — клейма, клеймо № 2 [years, description]: «Синяя подглазурная латинская "G" 1770-1790гг.»
— Plate, Gardner Porcelain Factory, late 18th century (O278489), Marks and inscriptions, датировка late 18th century [description]: «''G'' in underglaze blue»
— Platter (25.444), Marks/Inscription [description]: «MARK underneath: G in grey underglaze, impressed 24»

Проверка: Независимая проверка годов (2026-12-08): 1770–1790; источники проверяющего: collections.vam.ac.uk, graffantik.ru, sov-art.ru. Расхождения. sovfarfor.com (вторичный) связывает появление «G» с придворными сервизами 1780–1785 годов, то есть начало позже 1770-го. В V&A (O334101) синяя подглазурная «G» стоит и на чашке первой четверти XIX века. sov-art выделяет «G» 1800–1830 годов (с цифрами в тесте) как отдельный вариант.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'latinskaya-g-kobaltom-1770-1790') and note = 'Основания фактов (конвейер контента, план 3):
— Орденские сервизы завода Гарднера, примечание 7 [years, description]: «В 1770-е – начале 1780-х годов маркой завода Гарднера служила главным образом синяя подглазурная латинская буква G или заимствованное клеймо Мейсена в виде кобальтовых скрещённых мечей.»
— Орденские сервизы завода Гарднера, раздел о технике изготовления орденских сервизов [description, placement, dating]: «Изделия основных составов снабжены синими подглазурными марками в виде латинской буквы G («Gardner»), характерными для подмосковного завода Франца Гарднера 1770-х – начала 1780-х годов, а также производственными знаками в массе: числами, кружочками, шестиконечными звёздочками.»
— Завод Гарднера — клейма, клеймо № 2 [years, description]: «Синяя подглазурная латинская "G" 1770-1790гг.»
— Plate, Gardner Porcelain Factory, late 18th century (O278489), Marks and inscriptions, датировка late 18th century [description]: «''G'' in underglaze blue»
— Platter (25.444), Marks/Inscription [description]: «MARK underneath: G in grey underglaze, impressed 24»

Проверка: Независимая проверка годов (2026-12-08): 1770–1790; источники проверяющего: collections.vam.ac.uk, graffantik.ru, sov-art.ru. Расхождения. sovfarfor.com (вторичный) связывает появление «G» с придворными сервизами 1780–1785 годов, то есть начало позже 1770-го. В V&A (O334101) синяя подглазурная «G» стоит и на чашке первой четверти XIX века. sov-art выделяет «G» 1800–1830 годов (с цифрами в тесте) как отдельный вариант.');

-- Марка gardner/skreshchennye-mechi-kobaltom-1770-1785

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'skreshchennye-mechi-kobaltom-1770-1785', 'Скрещённые мечи кобальтом (заимствование у Мейсена)', null, null, null, 'underglaze'::mark_type,
  array['cobalt']::text[], array['crossed_swords']::text[], 1770, 1785, '1770-е — начало 1780-х годов', true, 'medium'::confidence_level,
  'На дне изделия, кобальтом под глазурью.', 'Вторая марка раннего Гарднера — скрещённые мечи синим кобальтом под глазурью, заимствованные у Мейсенской мануфактуры. По технике она такая же, как ранняя буква G: рисунок нанесён кобальтом до глазурования. Надписи у марки нет. Поскольку изображение повторяет знак Мейсена, по одной марке такой предмет легко принять за саксонский. Источники не описывают отличий в рисунке мечей от мейсенского оригинала, поэтому марку можно рассматривать только вместе с самим предметом. В те же годы основной маркой завода оставалась буква G, а на изделиях ставили производственные знаки в массе — числа, кружки, звёздочки.', 'По И. Р. Багдасаровой, заимствованные мейсенские мечи кобальтом применялись на заводе Гарднера в 1770-х — начале 1780-х годов наряду с буквой G.', null, 'Марка повторяет знак Мейсенской мануфактуры (скрещённые мечи кобальтом); по одной марке гарднеровский предмет можно принять за мейсенский.', 'Годы даёт один надёжный источник (И. Р. Багдасарова); популярный обзор Монетника говорит лишь об «имитации торговых марок Мейсена» в течение трёх десятилетий без точных дат. При перепроверке: годы выведены косвенно из вторичных источников (от 1766 года), музейного подтверждения нет.', 20, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'skreshchennye-mechi-kobaltom-1770-1785'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'примечание 7', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'skreshchennye-mechi-kobaltom-1770-1785'), (select id from reference_sources where url = 'https://www.monetnik.ru/obuchenie/antikvariat/verbilki-farfor-istoriya/' order by created_at, id limit 1), 'раздел «Клейма фарфора из Вербилок при Гарднере»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'skreshchennye-mechi-kobaltom-1770-1785'), 'Основания фактов (конвейер контента, план 3):
— Орденские сервизы завода Гарднера, примечание 7 [years, description]: «В 1770-е – начале 1780-х годов маркой завода Гарднера служила главным образом синяя подглазурная латинская буква G или заимствованное клеймо Мейсена в виде кобальтовых скрещённых мечей.»
— Вербилки (история подмосковного русского фарфора), раздел «Клейма фарфора из Вербилок при Гарднере» [description]: «Следующие три десятилетия клеймом служит либо буква «G», либо имитация торговых марок Мейсена и КРМ.»

Проверка: Независимая проверка годов (2026-12-08): 1766–1785; источники проверяющего: en.art.sovfarfor.com, sov-art.ru. Надёжного музейного источника нет: годы косвенные, достоверность низкая. Нижняя граница 1766 — основание фабрики (Метрополитен-музей, sovfarfor). Верхняя ~1785 — появление марки «G» по sovfarfor. Источник sov-art подписан «1770–1780», но его отождествление с мечами я сделал по картинке. Дилерскую страницу 1stdibs, где якобы было сказано про мечи, я открыл — этой фразы там нет.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'skreshchennye-mechi-kobaltom-1770-1785') and note = 'Основания фактов (конвейер контента, план 3):
— Орденские сервизы завода Гарднера, примечание 7 [years, description]: «В 1770-е – начале 1780-х годов маркой завода Гарднера служила главным образом синяя подглазурная латинская буква G или заимствованное клеймо Мейсена в виде кобальтовых скрещённых мечей.»
— Вербилки (история подмосковного русского фарфора), раздел «Клейма фарфора из Вербилок при Гарднере» [description]: «Следующие три десятилетия клеймом служит либо буква «G», либо имитация торговых марок Мейсена и КРМ.»

Проверка: Независимая проверка годов (2026-12-08): 1766–1785; источники проверяющего: en.art.sovfarfor.com, sov-art.ru. Надёжного музейного источника нет: годы косвенные, достоверность низкая. Нижняя граница 1766 — основание фабрики (Метрополитен-музей, sovfarfor). Верхняя ~1785 — появление марки «G» по sovfarfor. Источник sov-art подписан «1770–1780», но его отождествление с мечами я сделал по картинке. Дилерскую страницу 1stdibs, где якобы было сказано про мечи, я открыл — этой фразы там нет.');

-- Марка gardner/g-i-ottisk-gardner-1800-1830

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'g-i-ottisk-gardner-1800-1830', 'Синяя «G» с оттиском GARDNER / ГАРДНЕР', 'G; GARDNER', 'Гарднер', null, 'underglaze'::mark_type,
  array['cobalt', 'blue']::text[], array['monogram']::text[], 1800, 1830, 'первая треть XIX века', true, 'medium'::confidence_level,
  'На дне: синяя буква G под глазурью и рядом вдавленная в массу фамилия, часто с номером (например, «GARDNER 2», «GARDNER 39»).', 'Составная марка начала XIX века. Первая часть — уже знакомая буква G, написанная синим кобальтом под глазурью. Вторая — фамилия, вдавленная в массу: латиницей GARDNER или кириллицей ГАРДНЕР, часто вместе с номером; краски у оттиска нет. Сочетание синей G и оттиснутой фамилии отличает эту марку от ранней одиночной G 1770-х — 1780-х годов. Музейные примеры: чашка из Кузнецкой крепости (G и «GARDNER 2»), чашка из сервиза Хиллвуда около 1820 года (G и «GARDNER 39»), тарелка Музея Виктории и Альберта первой половины XIX века (G и фамилия русскими буквами).', 'Синяя G вместе с вдавленной фамилией GARDNER или ГАРДНЕР указывает на первую треть XIX века: музей «Кузнецкая крепость» датирует такое сочетание 1810-ми — концом 1820-х годов, справочник «СОВ-АРТ» — 1800–1830 годами; по И. Р. Багдасаровой, надписи в массе появляются с 1800-х годов.', null, null, 'Узкая датировка «Кузнецкой крепости» — 1810 — конец 1820-х; «СОВ-АРТ» даёт 1800–1830. Годы в справочнике — общий диапазон. При перепроверке: музей «Кузнецкая крепость» даёт 1810 — конец 1820-х годов, sov-art — 1800–1830.', 30, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu/klejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost.html' order by created_at, id limit 1), 'раздел «Клейма фабрики Гарднера», КП 1450/28', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'примечание 7', array['years', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), (select id from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera' order by created_at, id limit 1), 'клеймо № 3', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.29.13' order by created_at, id limit 1), 'Marks/Inscription, датировка ca. 1820', array['description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278492/' order by created_at, id limit 1), 'Marks and inscriptions, датировка first half of 19th century', array['description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость», раздел «Клейма фабрики Гарднера», КП 1450/28 [years, description, dating]: «Клеймо сочетает синюю подглазурную G и вдавленное в тесте GARDNER 2, датируется 1810 – конец 1820-х гг.»
— Орденские сервизы завода Гарднера, примечание 7 [years, inscription]: «с 1800-х годов на её изделиях появились надписи в массе: GARDNER или ГАРДНЕР»
— Завод Гарднера — клейма, клеймо № 3 [years, description]: «Синяя подглазурная "G". Часто в сочитании с знаками в тесте, цифрами или точками 1800-1830гг.»
— Cup from a tea and coffee service, one of six (25.29.13), Marks/Inscription, датировка ca. 1820 [description, inscription]: «G in blue underglaze, impressed GARDNER 39»
— Plate, Gardner Porcelain Factory, first half of 19th century (O278492), Marks and inscriptions, датировка first half of 19th century [description, inscription]: «''GARDNER'' (in Russian characters)»

Проверка: Независимая проверка годов (2026-12-08): 1810–1830; источники проверяющего: collections.vam.ac.uk, kuzn-krepost.ru, sov-art.ru. sov-art начинает с 1800, музей «Кузнецкая крепость» — с 1810. В V&A (O278488, O278492) «G» вместе с «ГАРДНЕРЪ» датированы «первой половиной XIX в.». ГраффАнтик даёт таблицу «1790–1830».'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'g-i-ottisk-gardner-1800-1830') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость», раздел «Клейма фабрики Гарднера», КП 1450/28 [years, description, dating]: «Клеймо сочетает синюю подглазурную G и вдавленное в тесте GARDNER 2, датируется 1810 – конец 1820-х гг.»
— Орденские сервизы завода Гарднера, примечание 7 [years, inscription]: «с 1800-х годов на её изделиях появились надписи в массе: GARDNER или ГАРДНЕР»
— Завод Гарднера — клейма, клеймо № 3 [years, description]: «Синяя подглазурная "G". Часто в сочитании с знаками в тесте, цифрами или точками 1800-1830гг.»
— Cup from a tea and coffee service, one of six (25.29.13), Marks/Inscription, датировка ca. 1820 [description, inscription]: «G in blue underglaze, impressed GARDNER 39»
— Plate, Gardner Porcelain Factory, first half of 19th century (O278492), Marks and inscriptions, датировка first half of 19th century [description, inscription]: «''GARDNER'' (in Russian characters)»

Проверка: Независимая проверка годов (2026-12-08): 1810–1830; источники проверяющего: collections.vam.ac.uk, kuzn-krepost.ru, sov-art.ru. sov-art начинает с 1800, музей «Кузнецкая крепость» — с 1810. В V&A (O278488, O278492) «G» вместе с «ГАРДНЕРЪ» датированы «первой половиной XIX в.». ГраффАнтик даёт таблицу «1790–1830».');

-- Марка gardner/ottisk-fb-gardner-s-gerbom-moskvy-1825-1850

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850', 'Оттиск «Ф. Б. ГАРДНЕРЪ» с гербом Москвы', 'Ф. Б. ГАРДНЕРЪ', null, 'F. B. GARDNER', 'impressed'::mark_type,
  '{}'::text[], '{}'::text[], 1825, 1850, 'вторая четверть XIX века', true, 'medium'::confidence_level,
  'На дне, вдавлено в массу: изображение всадника с копьём (св. Георгий, герб Москвы) в круге и надпись; рядом бывают номера.', 'Марка без краски, оттиснутая штампом в сырой массе: в круге всадник с копьём — св. Георгий Победоносец, герб Москвы, — и надпись дореформенной орфографией с твёрдым знаком «Ф. Б. ГАРДНЕРЪ» (встречается и «Ф Б ГАРДНЕР» без точек). Рядом часто вдавлены цифры. Герб Москвы появился в марке после того, как в 1785 году завод получил право изображать св. Георгия. От марок первой трети века её отличают кириллическая надпись с инициалами «Ф. Б.» и всадник; синей буквы G здесь нет. Такой оттиск стоит и на фарфоре, и на фаянсе — на тарелках и блюдах из собраний Кусково и Музеев Московского Кремля, на фигурах Хиллвуда и Музея Виктории и Альберта.', 'По клеймовнику А. В. Селиванова (в статье Н. В. Шариковой) оттиск «Ф. Б. Гарднеръ» с гербом Москвы датирует предмет 1825–1850 годами; О. Новикова относит изделия с ним к 1830–1850-м. Оттиск датирует «бельё» — сам белый предмет; роспись и печатную марку могли нанести позже, поэтому при наличии печатной марки датировать нужно по ней.', null, null, 'Нижняя граница расходится: Шарикова (по Селиванову) — 1825, Новикова и «СОВ-АРТ» — 1830. Шарикова описывает и блюдо 1877 года с оттиском «Ф. Б. Гарднеръ», гербом Москвы и восьмиконечной звёздочкой — бельё с таким оттиском могли расписывать и позже. При перепроверке годы подтвердил только один источник (клеймовник Селиванова в публикации Музеев Кремля).', 40, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf' order by created_at, id limit 1), 'описание блюда с видом Красной площади (ил. 5), с. 172–173; примечание 5', array['years', 'inscription', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://antiqueland.ru/articles/1108/' order by created_at, id limit 1), 'описание чайника (илл. 1) и тарелки (илл. 2); описание тарелки (илл. 2); вывод о датировке по маркам', array['description', 'inscription', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera' order by created_at, id limit 1), 'клеймо № 4', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.57' order by created_at, id limit 1), 'Marks/Inscription, датировка 1830–ca. 1850', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O308287/' order by created_at, id limit 1), 'Marks and inscriptions, датировка middle of 19th century', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'примечание 7', array['history']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850'), 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда с видом Красной площади (ил. 5), с. 172–173 [years, inscription, dating]: «Блюдо имеет клеймо в тесте: Ф.Б. Гарднеръ и герб Москвы. Это позволяет уточнить датировку блюда: 1825—1850 гг.»
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, примечание 5 [dating]: «Для новой атрибуции здесь и далее использован клеймовник: Селиванов А.В. Фарфор и фаянс Российской империи.»
— Марки на изделиях завода Гарднера в Вербилках, описание чайника (илл. 1) и тарелки (илл. 2) [description, inscription, years]: «Такая же надпись («Ф Б ГАРДНЕР») и цифра «5» выполнены в тесте. На дне — изображение (в тесте) всадника с копьем (герб Москвы) в круге.»
— Марки на изделиях завода Гарднера в Вербилках, описание тарелки (илл. 2) [years]: «Глубокая фаянсовая тарелка с изображением букета, выполненного кистью, относится к 1830—1850 годам (илл. 2). На дне предмета — аналогичная марка в тесте.»
— Марки на изделиях завода Гарднера в Вербилках, вывод о датировке по маркам [dating]: «При датировке предмета следует быть внимательным и обращать внимание на печатные марки, выполненные во время нанесения декора на изделие. Именно они и являются атрибуционными.»
— Завод Гарднера — клейма, клеймо № 4 [years, description]: «Оттиск подглазурный в тесте в виде герба Москвы и надписи "ГАРДНЕРЪ" 1830-1850гг.»
— Figure group (25.57), Marks/Inscription, датировка 1830–ca. 1850 [description]: «MARK underneath: Gardner impressed in Russian letters; also impressed St. George; 12»
— Figure and cover, Gardner Porcelain Factory, middle of 19th century (O308287), Marks and inscriptions, датировка middle of 19th century [description]: «A representation of St. George, and ''Gardner'' (in Cyrillic script)»
— Орденские сервизы завода Гарднера, примечание 7 [history]: «В 1785 году московский губернатор присвоил предприятию право на изображение св. Георгия Победоносца «в знак признания его Двором»»

Проверка: Независимая проверка годов (2026-12-08): 1825–1850; источники проверяющего: new.kreml.ru. Только один источник: Музеи Московского Кремля (Н.В. Шарикова, по клеймовнику А.В. Селиванова, 2002). В той же статье блюдо, поднесённое в 1877 году, несёт клеймо «Ф.Б. Гарднеръ, герб Москвы и восьмиконечная звёздочка» — вариант со звёздочкой, видимо, жил дольше. Расшифровку «Ф.Б.» ни один источник не даёт.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-fb-gardner-s-gerbom-moskvy-1825-1850') and note = 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда с видом Красной площади (ил. 5), с. 172–173 [years, inscription, dating]: «Блюдо имеет клеймо в тесте: Ф.Б. Гарднеръ и герб Москвы. Это позволяет уточнить датировку блюда: 1825—1850 гг.»
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, примечание 5 [dating]: «Для новой атрибуции здесь и далее использован клеймовник: Селиванов А.В. Фарфор и фаянс Российской империи.»
— Марки на изделиях завода Гарднера в Вербилках, описание чайника (илл. 1) и тарелки (илл. 2) [description, inscription, years]: «Такая же надпись («Ф Б ГАРДНЕР») и цифра «5» выполнены в тесте. На дне — изображение (в тесте) всадника с копьем (герб Москвы) в круге.»
— Марки на изделиях завода Гарднера в Вербилках, описание тарелки (илл. 2) [years]: «Глубокая фаянсовая тарелка с изображением букета, выполненного кистью, относится к 1830—1850 годам (илл. 2). На дне предмета — аналогичная марка в тесте.»
— Марки на изделиях завода Гарднера в Вербилках, вывод о датировке по маркам [dating]: «При датировке предмета следует быть внимательным и обращать внимание на печатные марки, выполненные во время нанесения декора на изделие. Именно они и являются атрибуционными.»
— Завод Гарднера — клейма, клеймо № 4 [years, description]: «Оттиск подглазурный в тесте в виде герба Москвы и надписи "ГАРДНЕРЪ" 1830-1850гг.»
— Figure group (25.57), Marks/Inscription, датировка 1830–ca. 1850 [description]: «MARK underneath: Gardner impressed in Russian letters; also impressed St. George; 12»
— Figure and cover, Gardner Porcelain Factory, middle of 19th century (O308287), Marks and inscriptions, датировка middle of 19th century [description]: «A representation of St. George, and ''Gardner'' (in Cyrillic script)»
— Орденские сервизы завода Гарднера, примечание 7 [history]: «В 1785 году московский губернатор присвоил предприятию право на изображение св. Георгия Победоносца «в знак признания его Двором»»

Проверка: Независимая проверка годов (2026-12-08): 1825–1850; источники проверяющего: new.kreml.ru. Только один источник: Музеи Московского Кремля (Н.В. Шарикова, по клеймовнику А.В. Селиванова, 2002). В той же статье блюдо, поднесённое в 1877 году, несёт клеймо «Ф.Б. Гарднеръ, герб Москвы и восьмиконечная звёздочка» — вариант со звёздочкой, видимо, жил дольше. Расшифровку «Ф.Б.» ни один источник не даёт.');

-- Марка gardner/ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880', 'Оттиск «ГАРДНЕРЪ» с гербом Москвы и звёздочкой', 'ГАРДНЕРЪ', null, 'GARDNER', 'impressed'::mark_type,
  '{}'::text[], array['star']::text[], 1830, 1880, '1830-е — 1880-е годы', true, 'low'::confidence_level,
  'На дне, вдавлено в массу: «ГАРДНЕРЪ», герб Москвы, восьмиконечная звёздочка, иногда номер (например, 33).', 'Оттиск в массе без краски: надпись «ГАРДНЕРЪ» с твёрдым знаком, герб Москвы (св. Георгий) и небольшая восьмиконечная звёздочка; рядом может стоять номер. От оттиска второй четверти века его отличает надпись без инициалов «Ф. Б.» и звёздочка, хотя на блюде, преподнесённом в 1877 году, в Музеях Московского Кремля звёздочка соседствует с полной надписью «Ф. Б. Гарднеръ». Оттиск может сочетаться с печатной маркой, нанесённой при росписи: с гербом Москвы и названием фабрики или позднее с двуглавым орлом. Встречается на фаянсе и опаке, в том числе на подносных блюдах.', 'По Селиванову (в статье Н. В. Шариковой) оттиск «Гарднеръ», герб Москвы и восьмиконечная звёздочка датируют предмет 1830–1880 годами. Если рядом есть печатная марка, дату росписи определяют по ней: оттиск говорит только о времени изготовления белого изделия.', null, null, 'Источники расходятся: Шарикова (по Селиванову) — 1830–1880; «СОВ-АРТ» для оттиска «в бисквите» герба Москвы и «ГАРДНЕРЪ» даёт 1850–1890 и звёздочку не упоминает; у О. Новиковой оттиск «ГАРДНЕРЪ» со звёздочкой стоит вместе с чёрным печатным орлом 1870–1880-х годов.', 50, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880'), (select id from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf' order by created_at, id limit 1), 'описание блюда с цветами (ил. 9), с. 174; описание блюда 1877 года (ил. 8)', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880'), (select id from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera' order by created_at, id limit 1), 'клеймо № 5', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880'), 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда с цветами (ил. 9), с. 174 [years, description, dating]: «На блюде есть клеймо в тесте: Гарднеръ и герб Москвы, а также восьмиконечная звездочка. Это клеймо позволяет датировать блюдо 1830-1880 гг.»
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда 1877 года (ил. 8) [description]: «Клеймо в тесте: Ф.Б. Гарднеръ, герб Москвы и восьмиконечная звездочка.»
— Завод Гарднера — клейма, клеймо № 5 [years, description]: «Оттиск в бисквите герба Москвы инадпись "ГАРДНЕРЪ". Часто в сочитании с цифрами в тесте, обозначающими номер модели. 1850-1890гг.»

Проверка: Независимая проверка годов (2026-12-08): 1830–1880; источники проверяющего: new.kreml.ru, rusmuseumvrm.ru, sov-art.ru. Звёздочку упоминает только Кремль. Русский музей датирует предмет с оттиском «ГАРДНЕРЪ» и гербом 1830–1840-ми. sov-art делит оттиск на два варианта: 1830–1850 и 1850–1890. В V&A предметы с «ГАРДНЕРЪ» и св. Георгием датированы ок. 1840–1850 и серединой XIX века.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'ottisk-gardner-s-gerbom-moskvy-i-zvezdochkoy-1830-1880') and note = 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда с цветами (ил. 9), с. 174 [years, description, dating]: «На блюде есть клеймо в тесте: Гарднеръ и герб Москвы, а также восьмиконечная звездочка. Это клеймо позволяет датировать блюдо 1830-1880 гг.»
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда 1877 года (ил. 8) [description]: «Клеймо в тесте: Ф.Б. Гарднеръ, герб Москвы и восьмиконечная звездочка.»
— Завод Гарднера — клейма, клеймо № 5 [years, description]: «Оттиск в бисквите герба Москвы инадпись "ГАРДНЕРЪ". Часто в сочитании с цифрами в тесте, обозначающими номер модели. 1850-1890гг.»

Проверка: Независимая проверка годов (2026-12-08): 1830–1880; источники проверяющего: new.kreml.ru, rusmuseumvrm.ru, sov-art.ru. Звёздочку упоминает только Кремль. Русский музей датирует предмет с оттиском «ГАРДНЕРЪ» и гербом 1830–1840-ми. sov-art делит оттиск на два варианта: 1830–1850 и 1850–1890. В V&A предметы с «ГАРДНЕРЪ» и св. Георгием датированы ок. 1840–1850 и серединой XIX века.');

-- Марка gardner/pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880', 'Печатный герб Москвы с надписью «Фабрика Гарднеръ в Москвѣ»', 'Фабрика Гарднеръ в Москвѣ', null, 'Fabrika Gardner v Moskve', 'underglaze'::mark_type,
  array['red', 'black', 'blue']::text[], '{}'::text[], 1830, 1880, 'середина XIX века', true, 'low'::confidence_level,
  'На дне: печатный герб Москвы с надписью под ним; обычно вместе с оттиском фамилии в массе.', 'Печатная марка: изображение герба Москвы (св. Георгий) и под ним название фабрики дореформенной орфографией. В Музеях Московского Кремля такая марка красного цвета, под глазурью, на опаковом подносном блюде, преподнесённом в 1857 году, — с пометой материала «опакъ» и оттиском «Гарднеръ», герб Москвы, цифра и звёздочка в массе. О. Новикова по А. Б. Салтыкову описывает вариант чёрного или синего цвета с простыми виньетками по сторонам и оттиском «Ф ГАРДНЕРЪ». В отличие от поздних марок, здесь нет двуглавого орла: герб Москвы стоит отдельно, не в овале под орлом.', 'Сочетание печатного герба Москвы с названием фабрики и оттиска в массе Шарикова (по Селиванову) датирует 1830–1880 годами; чёрный или синий вариант с виньетками Салтыков относит к 1860–1870-м. Появление двуглавого орла над гербом указывает на более позднее время.', null, null, 'Источники описывают разные цветовые варианты с разными датами: красная подглазурная на опаке — 1830–1880 (Шарикова по Селиванову), чёрная или синяя — 1860–1870-е (Новикова по Салтыкову). Написание надписи в источниках различается («Фабрика Гарднеръ в Москвѣ», «Фабрик Гарднеръ в Москве»); в текстовом слое PDF статьи Шариковой буква «ѣ» распознана как «п».', 60, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880'), (select id from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf' order by created_at, id limit 1), 'описание блюда 1857 года (ил. 7), с. 174', array['years', 'description', 'inscription', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880'), (select id from reference_sources where url = 'https://antiqueland.ru/articles/1108/' order by created_at, id limit 1), 'описание марки 1860–1870-х годов по А. Б. Салтыкову', array['years', 'description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880'), 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда 1857 года (ил. 7), с. 174 [years, description, inscription, dating]: «Марка красная подглазурная: Фабрика Гарднеръ в Москвп> и герб Москвы, с обозначением материала: опакъ; в тесте клеймо и знаки: Гарднеръ и герб Москвы, цифра 33 и восьмиконечная звездочка. Такие марки и клейма ставились на продукцию завода Гарднера в 1830-1880 гг.»
— Марки на изделиях завода Гарднера в Вербилках, описание марки 1860–1870-х годов по А. Б. Салтыкову [years, description, inscription]: «По свидетельству А.Б.Салтыкова, в 1860—1870-х годах предприятие выпускало продукцию с маркой: в тесте надпись «Ф ГАРДНЕРЪ » и черное или синее печатное изображение герба Москвы, под ним — подпись «Фабрик Гарднеръ в Москве»»

Проверка: Независимая проверка годов (2026-12-08): 1830–1880; источники проверяющего: new.kreml.ru. Только один музейный источник (Кремль, по Селиванову); блюдо поднесено в 1857 году. По результатам поиска аукцион «Гелос» относит печать «Фабрика Гарднеръ въ Москве» с гербом к 1830–1850 годам, но страница не открылась. Варианты цвета (чёрный, синий) источники отдельно не датируют.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'pechatnyy-gerb-moskvy-fabrika-gardner-v-moskve-1830-1880') and note = 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда 1857 года (ил. 7), с. 174 [years, description, inscription, dating]: «Марка красная подглазурная: Фабрика Гарднеръ в Москвп> и герб Москвы, с обозначением материала: опакъ; в тесте клеймо и знаки: Гарднеръ и герб Москвы, цифра 33 и восьмиконечная звездочка. Такие марки и клейма ставились на продукцию завода Гарднера в 1830-1880 гг.»
— Марки на изделиях завода Гарднера в Вербилках, описание марки 1860–1870-х годов по А. Б. Салтыкову [years, description, inscription]: «По свидетельству А.Б.Салтыкова, в 1860—1870-х годах предприятие выпускало продукцию с маркой: в тесте надпись «Ф ГАРДНЕРЪ » и черное или синее печатное изображение герба Москвы, под ним — подпись «Фабрик Гарднеръ в Москве»»

Проверка: Независимая проверка годов (2026-12-08): 1830–1880; источники проверяющего: new.kreml.ru. Только один музейный источник (Кремль, по Селиванову); блюдо поднесено в 1857 году. По результатам поиска аукцион «Гелос» относит печать «Фабрика Гарднеръ въ Москве» с гербом к 1830–1850 годам, но страница не открылась. Варианты цвета (чёрный, синий) источники отдельно не датируют.');

-- Марка gardner/chernyy-orel-fabriki-gardner-1870-1890

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'chernyy-orel-fabriki-gardner-1870-1890', 'Чёрный печатный двуглавый орёл «Фабрики Гарднеръ въ Москвѣ»', 'Фабрики Гарднеръ въ Москвѣ', null, 'Fabriki Gardner v Moskve', 'overglaze_print'::mark_type,
  array['black']::text[], array['double_eagle', 'star']::text[], 1870, 1890, '1870-е — 1880-е годы', true, 'low'::confidence_level,
  'На дне: чёрный печатный государственный герб с надписью под ним; в массе — оттиск «ГАРДНЕРЪ» и звёздочка.', 'Печатная марка чёрного цвета: государственный герб — двуглавый орёл — и под ним название фабрики в родительном падеже, «Фабрики Гарднеръ въ Москвѣ». Вместе с ней в массе вдавлены «ГАРДНЕРЪ» и звёздочка. О. Новикова описывает такую марку на фаянсовой тарелке с сюжетом басни «Лиса и журавль» и на столовом сервизе, где аналогичные марки синие. От красной марки с орлом её отличают цвет и, по описаниям, отсутствие овала с гербом Москвы под орлом. Право изображать государственный герб на марке давалось как награда на мануфактурных выставках.', 'По А. Б. Салтыкову марка ставилась в 1870–1880 годах, по Н. В. Чёрному — в 1880-х; в справочнике взят общий диапазон 1870–1890.', null, null, 'Обе датировки известны в пересказе одной статьи (О. Новикова, 2008) и расходятся: Салтыков — 1870–1880, Чёрный — 1880-е. В тексте статьи надпись передана как «фабрикиГарднеръ въ Москвiъ» (вероятно, ошибка набора). Техника — надглазурная или подглазурная — в источнике не указана. При перепроверке ни один источник не датирует именно чёрный вариант: годы взяты по печатной марке с орлом вообще, а её описывают оранжевой, красной и тёмно-красной.', 70, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'chernyy-orel-fabriki-gardner-1870-1890'), (select id from reference_sources where url = 'https://antiqueland.ru/articles/1108/' order by created_at, id limit 1), 'описание тарелки с лисой и журавлём (илл. 11); там же; вступление', array['years', 'description', 'inscription', 'history']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'chernyy-orel-fabriki-gardner-1870-1890'), 'Основания фактов (конвейер контента, план 3):
— Марки на изделиях завода Гарднера в Вербилках, описание тарелки с лисой и журавлём (илл. 11) [years, description, inscription]: «На ее дне — марка: в тесте надпись « ГАРДНЕРЪ » и звездочка, черное печатное изображение герба России, под ним — «фабрикиГарднеръ въ Москвiъ». А.Б.Салтыков относит такую марку к 1870—1880 годам.»
— Марки на изделиях завода Гарднера в Вербилках, там же [years]: «Автор замечательной монографии о заводе Н.В.Черный считает, что ее ставили на предметах в 1880-х годах.»
— Марки на изделиях завода Гарднера в Вербилках, вступление [history]: «Высшей наградой стало разрешение изображать на фабричной марке государственный герб (двуглавого орла).»

Проверка: Независимая проверка годов (2026-12-08): 1870–1890; источники проверяющего: new.kreml.ru, sov-art.ru. Ни одного источника, который датировал бы именно ЧЁРНУЮ печатную марку с орлом, я не нашёл. Годы взяты по печатной марке с орлом в целом (sov-art называет только оранжевый, красный и тёмно-красный). Внутреннее противоречие sov-art: 1870–1890, но «после перехода к Кузнецову» (1891–1892). В V&A марки с орлом и св. Георгием встречаются и раньше: ок. 1850–1860 (с «А II»), ок. 1855–1881.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'chernyy-orel-fabriki-gardner-1870-1890') and note = 'Основания фактов (конвейер контента, план 3):
— Марки на изделиях завода Гарднера в Вербилках, описание тарелки с лисой и журавлём (илл. 11) [years, description, inscription]: «На ее дне — марка: в тесте надпись « ГАРДНЕРЪ » и звездочка, черное печатное изображение герба России, под ним — «фабрикиГарднеръ въ Москвiъ». А.Б.Салтыков относит такую марку к 1870—1880 годам.»
— Марки на изделиях завода Гарднера в Вербилках, там же [years]: «Автор замечательной монографии о заводе Н.В.Черный считает, что ее ставили на предметах в 1880-х годах.»
— Марки на изделиях завода Гарднера в Вербилках, вступление [history]: «Высшей наградой стало разрешение изображать на фабричной марке государственный герб (двуглавого орла).»

Проверка: Независимая проверка годов (2026-12-08): 1870–1890; источники проверяющего: new.kreml.ru, sov-art.ru. Ни одного источника, который датировал бы именно ЧЁРНУЮ печатную марку с орлом, я не нашёл. Годы взяты по печатной марке с орлом в целом (sov-art называет только оранжевый, красный и тёмно-красный). Внутреннее противоречие sov-art: 1870–1890, но «после перехода к Кузнецову» (1891–1892). В V&A марки с орлом и св. Георгием встречаются и раньше: ок. 1850–1860 (с «А II»), ок. 1855–1881.');

-- Марка gardner/krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'gardner'), 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917', 'Красный двуглавый орёл над овалом с гербом Москвы', 'Фабрик. Гарднеръ въ Москвѣ', null, 'Fabrik. Gardner v Moskve', 'overglaze_print'::mark_type,
  array['red']::text[], array['double_eagle']::text[], 1870, 1917, '1870-е годы — 1917', true, 'medium'::confidence_level,
  'На дне, печать поверх глазури (иногда по бисквиту); в массе часто оттиск «Гарднеръ» с гербом Москвы и номер.', 'Самая известная поздняя марка Вербилок. Печатная, красного цвета (встречаются оттенки от оранжевого до тёмно-красного): вверху государственный двуглавый орёл, под ним овал, в центре которого св. Георгий, поражающий змия, — герб Москвы, — а по ленте овала надпись с названием фабрики («Фабрик. Гарднеръ въ Москвѣ»; в источниках написание передают по-разному). От более ранней печатной марки с гербом Москвы её отличает орёл над гербом, от чёрной марки 1870–1880-х — цвет и овал с Георгием. Марку сохранили и после покупки завода М. С. Кузнецовым.', 'Красная марка с орлом и гербом Москвы в овале указывает на 1870-е годы и позже. Музеи Московского Кремля и «Кузнецкая крепость» датируют её 1870–1890 годами, но та же марка ставилась и при Кузнецове, поэтому сама по себе она не отличает гарднеровский предмет до 1891–1892 годов от изделия Товарищества; Хиллвуд датирует такие фигуры 1880–1917 годами. Нужны дополнительные признаки — оттиски в массе, стиль росписи.', null, 'Та же марка использовалась после продажи завода М. С. Кузнецову: по ней одной нельзя отличить гарднеровский предмет от изделия кузнецовского времени.', 'Начало — 1870 год — подтверждают Шарикова (по Селиванову), «Кузнецкая крепость», И. Р. Багдасарова (герб России в маркировке в 1870–1890-х) и «СОВ-АРТ»; Салтыков (по Новиковой) относит красный вариант к 1880–1890. Использование после 1891 года подтверждают «Кузнецкая крепость» и «СОВ-АРТ»; конечная граница 1917 — по датировке предметов Хиллвуда (1880–1917) и обзору Монетника («вплоть до Октябрьской революции»), надёжного документального подтверждения последнего года нет. Право на государственный герб: 1853 (Новикова) или 1855 (Монетник).', 80, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://new.kreml.ru/storage/mediafiles/files/researches/26043/naykabiblmatisst13sbor26.pdf' order by created_at, id limit 1), 'описание блюда Вознесенского монастыря (ил. 6), с. 173', array['years', 'description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu/klejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost.html' order by created_at, id limit 1), 'раздел «Клейма фабрики Гарднера», КП 2502, 2503', array['years', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://sammlung.ru/?p=2533' order by created_at, id limit 1), 'примечание 7', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://sov-art.ru/spravochnik-antikvara/klejma/zavod-gardnera' order by created_at, id limit 1), 'клеймо № 6', array['years', 'description', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://antiqueland.ru/articles/1108/' order by created_at, id limit 1), 'описание кашпо (илл. 13)', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.460' order by created_at, id limit 1), 'Marks/Inscription, датировка 1880–1917', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.71' order by created_at, id limit 1), 'Marks/Inscription, датировка 1880–1917', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), (select id from reference_sources where url = 'https://www.monetnik.ru/obuchenie/antikvariat/verbilki-farfor-istoriya/' order by created_at, id limit 1), 'раздел о периоде Кузнецова', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917'), 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда Вознесенского монастыря (ил. 6), с. 173 [years, description, inscription]: «Марка красная надглазурная: Фабрик. Гарднеръ в Москвп и герб Москвы в овале под двуглавым орлом. Такая марка использовалась на заводе Гарднера в 1870-1890 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость», раздел «Клейма фабрики Гарднера», КП 2502, 2503 [years, description, dating]: «Клеймо надглазурное печатное, красного цвета «Фабрик Гарднер в Москве» с изображением двуглавого орла и Георгия Победоносца. Датируется 1870-1890 гг., использовалось также при М.С. Кузнецове, который купил предприятие вместе с маркой.»
— Орденские сервизы завода Гарднера, примечание 7 [years]: «а в 1870 – 1890-е годы в маркировке гарднеровского фарфора использовался герб России.»
— Завод Гарднера — клейма, клеймо № 6 [years, description, inscription]: «Печатная по бисквиту или надглазурная трех цветов: оранжевого, красного, темно-красного, в виде двуглавого орла с надписью "ФАБРИК ГАРДНЕРЪ въ Москве". Ставилась на изделиях после перехода фабрики к М.С. Кузнецову. 1870-1890гг.»
— Марки на изделиях завода Гарднера в Вербилках, описание кашпо (илл. 13) [years, description]: «На дне кашпо — красное изображение герба России, под ним — овал с надписью «ФАБРИК ГАРДНЕРЪ в Москва». А.Б Салтыков относит ее к 1880—1890 годам.»
— Bureaucrat and the Street Cobbler (25.460), Marks/Inscription, датировка 1880–1917 [description, years]: «MARK underneath: red overglaze oval with St. George and the Dragon in center and name on band around it, imperial eagle»
— The Merrymakers (25.71), Marks/Inscription, датировка 1880–1917 [description, placement]: «MARK in red overglaze: stamp of Gardner factory with imperial eagle, impressed: Gardner, St. George and the Dragon, 8»
— Вербилки (история подмосковного русского фарфора), раздел о периоде Кузнецова [years]: «Кузнецов не стал ставить свою торговую марку на изделия Вербилок, а продолжал пользоваться прежним клеймом вплоть до Октябрьской революции.»

Годы вне жизни фабрики: Марку ставили и после покупки фабрики М. С. Кузнецовым (1891–1892): её использование при Товариществе подтверждают «Кузнецкая крепость» и «СОВ-АРТ».

Проверка: Независимая проверка годов (2026-12-08): 1870–1917; источники проверяющего: collections.vam.ac.uk, kuzn-krepost.ru, new.kreml.ru. Музеи (Кремль, «Кузнецкая крепость») дают основной период 1870–1890, но отмечают, что марку ставили и при Кузнецове (с 1891–1892). V&A и ГраффАнтик («Вербилки, марка Гарднера при Кузнецове», 1892–1917) продлевают её до 1917 года. Я взял 1870–1917; если считать только гарднеровский период — 1870–1890.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'gardner') and slug = 'krasnyy-orel-s-gerbom-moskvy-fabrik-gardner-1870-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Русский фарфор частных заводов. Подносные блюда из коллекции Музеев Московского Кремля, описание блюда Вознесенского монастыря (ил. 6), с. 173 [years, description, inscription]: «Марка красная надглазурная: Фабрик. Гарднеръ в Москвп и герб Москвы в овале под двуглавым орлом. Такая марка использовалась на заводе Гарднера в 1870-1890 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость», раздел «Клейма фабрики Гарднера», КП 2502, 2503 [years, description, dating]: «Клеймо надглазурное печатное, красного цвета «Фабрик Гарднер в Москве» с изображением двуглавого орла и Георгия Победоносца. Датируется 1870-1890 гг., использовалось также при М.С. Кузнецове, который купил предприятие вместе с маркой.»
— Орденские сервизы завода Гарднера, примечание 7 [years]: «а в 1870 – 1890-е годы в маркировке гарднеровского фарфора использовался герб России.»
— Завод Гарднера — клейма, клеймо № 6 [years, description, inscription]: «Печатная по бисквиту или надглазурная трех цветов: оранжевого, красного, темно-красного, в виде двуглавого орла с надписью "ФАБРИК ГАРДНЕРЪ въ Москве". Ставилась на изделиях после перехода фабрики к М.С. Кузнецову. 1870-1890гг.»
— Марки на изделиях завода Гарднера в Вербилках, описание кашпо (илл. 13) [years, description]: «На дне кашпо — красное изображение герба России, под ним — овал с надписью «ФАБРИК ГАРДНЕРЪ в Москва». А.Б Салтыков относит ее к 1880—1890 годам.»
— Bureaucrat and the Street Cobbler (25.460), Marks/Inscription, датировка 1880–1917 [description, years]: «MARK underneath: red overglaze oval with St. George and the Dragon in center and name on band around it, imperial eagle»
— The Merrymakers (25.71), Marks/Inscription, датировка 1880–1917 [description, placement]: «MARK in red overglaze: stamp of Gardner factory with imperial eagle, impressed: Gardner, St. George and the Dragon, 8»
— Вербилки (история подмосковного русского фарфора), раздел о периоде Кузнецова [years]: «Кузнецов не стал ставить свою торговую марку на изделия Вербилок, а продолжал пользоваться прежним клеймом вплоть до Октябрьской революции.»

Годы вне жизни фабрики: Марку ставили и после покупки фабрики М. С. Кузнецовым (1891–1892): её использование при Товариществе подтверждают «Кузнецкая крепость» и «СОВ-АРТ».

Проверка: Независимая проверка годов (2026-12-08): 1870–1917; источники проверяющего: collections.vam.ac.uk, kuzn-krepost.ru, new.kreml.ru. Музеи (Кремль, «Кузнецкая крепость») дают основной период 1870–1890, но отмечают, что марку ставили и при Кузнецове (с 1891–1892). V&A и ГраффАнтик («Вербилки, марка Гарднера при Кузнецове», 1892–1917) продлевают её до 1917 года. Я взял 1870–1917; если считать только гарднеровский период — 1870–1890.');

-- ==== marks/ru/kuznetsov.json

-- Фабрика kuznetsov

insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)
values ('kuznetsov', 'Товарищество М. С. Кузнецова', 'factory'::maker_kind, 'Товарищество производства фарфоровых и фаянсовых изделий М. С. Кузнецова', 'RU', 'Москва', 1887, 1918, false)
on conflict (slug) do nothing;

update makers set name_original = coalesce(name_original, 'Товарищество производства фарфоровых и фаянсовых изделий М. С. Кузнецова'), country_code = coalesce(country_code, 'RU'), city = coalesce(city, 'Москва'), active_from = coalesce(active_from, 1887), active_to = coalesce(active_to, 1918) where slug = 'kuznetsov';

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника', 'Гостинщикова И.А.', 2015, 'Кирилло-Белозерский историко-архитектурный и художественный музей-заповедник', 'https://kirmuseum.org/sites/default/files/ebook/2017/1129_file.pdf', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://kirmuseum.org/sites/default/files/ebook/2017/1129_file.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка)', 'Кауфман Ю.Б.', null, 'Музей-заповедник «Кузнецкая крепость» (Новокузнецк)', 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История «Фарфоровой Империи»', null, null, 'Музей-заповедник «Дмитровский кремль» (публикация в VK)', 'https://vk.ru/@dmmuseum-istoriya-farforovoi-imperii', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://vk.ru/@dmmuseum-istoriya-farforovoi-imperii');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Fragment of a fireplace with a sculpture of a peacock from the ceramic decoration of the dining room in the “Russian style”', null, null, 'Государственный исторический музей', 'https://nav.shm.ru/en/exhibits/1456/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://nav.shm.ru/en/exhibits/1456/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Фарфоровый завод Гарднера (страница автора/изготовителя)', null, null, 'Музеи Московского Кремля, коллекция онлайн', 'https://collectiononline.kreml.ru/entity/AVTOR/648', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/648');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Фарфор и мрамор: новые пазлы музейной коллекции', null, null, 'Нижнетагильский музей-заповедник «Горнозаводской Урал»', 'https://museum-nt.ru/content/science/publications/detail.php?ELEMENT_ID=9377', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://museum-nt.ru/content/science/publications/detail.php?ELEMENT_ID=9377');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка фарфоровая (рубрика «Сто лет музею»)', null, null, 'Каменск-Уральский краеведческий музей', 'https://museum-kamensk.ru/articles/sto-let-muzeiu/tarelka-farforovaya', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://museum-kamensk.ru/articles/sto-let-muzeiu/tarelka-farforovaya');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Миска суповая с крышкой, ВКер-393 (запись Госкаталога, рег. № 3494433)', null, null, 'Тобольский историко-архитектурный музей-заповедник; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/17663939/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/17663939/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка столовая глубокая, ВКер-822 (запись Госкаталога, рег. № 8289583)', null, null, 'Тобольский историко-архитектурный музей-заповедник; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/21659213/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/21659213/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Молочник, ВКер-50 (запись Госкаталога, рег. № 3453169)', null, null, 'Тобольский историко-архитектурный музей-заповедник; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/17653099/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/17653099/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Сахарница. Завод Товарищества М. С. Кузнецова в Дулёве (запись Госкаталога, рег. № 10723362)', null, null, 'Волжский музейно-выставочный комплекс; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/826992/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/826992/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685477)', null, null, 'Музей истории г. Балаково — филиал Саратовского областного музея краеведения; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/13328222/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/13328222/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685478)', null, null, 'Музей истории г. Балаково — филиал Саратовского областного музея краеведения; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/13328219/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/13328219/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка мелкая с голубой полосой (запись Госкаталога, рег. № 24657735)', null, null, 'Музей истории г. Балаково — филиал Саратовского областного музея краеведения; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/13328173/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/13328173/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка мелкая с фигурным краем (запись Госкаталога, рег. № 24685468)', null, null, 'Музей истории г. Балаково — филиал Саратовского областного музея краеведения; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/13439905/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/13439905/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Тарелка декорированная. Завод в Будах Харьковской губернии (запись Госкаталога, рег. № 11034360)', null, null, 'Музей краеведения «Земля-Космос» Николаевского района Волгоградской области; текст записи через агрегатор exponat-online.ru', 'https://exponat-online.ru/exhibit/1185798/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://exponat-online.ru/exhibit/1185798/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Блюдо, ХІХ-ХХст. (20726/КС-1015)', null, null, 'Національний заповідник «Хортиця» (museum-digital)', 'https://zaporizhzhia.ua.museum-digital.org/object/52956', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://zaporizhzhia.ua.museum-digital.org/object/52956');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Untertasse von Kuznecov', null, null, 'Museum für russlanddeutsche Kulturgeschichte, Detmold (museum-digital)', 'https://owl.museum-digital.de/object/6463', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://owl.museum-digital.de/object/6463');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tiefer Teller', null, null, 'Museum für russlanddeutsche Kulturgeschichte, Detmold (museum-digital)', 'https://owl.museum-digital.de/object/6374', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://owl.museum-digital.de/object/6374');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bread and Salt Dish, 25.190', null, null, 'Hillwood Estate, Museum & Gardens', 'https://www.hillwoodmuseum.org/collection/item/25.190', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.190');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Saucer, 25.198', null, null, 'Hillwood Estate, Museum & Gardens', 'https://hillwoodmuseum.org/collection/item/25.198', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.198');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Set of three plates with the images of Russian Bogatyrs (Vityaz), 731/ДПИ', null, null, 'Museum Collection (dc.mus-col.com)', 'https://dc.mus-col.com/en/collection/decorative-arts/art-glass/russian-glass-and-ceramics/10447/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dc.mus-col.com/en/collection/decorative-arts/art-glass/russian-glass-and-ceramics/10447/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Kuznetsov marks', null, null, 'TheOldStuff.com', 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция.', null, null, 'Graff Antik (антикварный салон), справочник', 'https://graffantik.ru/spravochnik/kuznetsov-istoriya-kleyma-produktsiya/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://graffantik.ru/spravochnik/kuznetsov-istoriya-kleyma-produktsiya/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Царский фарфор или советское повторение? Читаем марки Кузнецовых', null, null, 'Галерея «Однажды» (Teletype)', 'https://teletype.in/@odnajdy/XhFlXbpTK6Q', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://teletype.in/@odnajdy/XhFlXbpTK6Q');

insert into maker_reference_texts (maker_id, body_ru) select (select id from makers where slug = 'kuznetsov'), '## Название
Полное название — «Товарищество производства фарфоровых и фаянсовых изделий М. С. Кузнецова»: так его приводят Кирилло-Белозерский музей-заповедник, Музеи Московского Кремля и музей-заповедник «Дмитровский кремль». В публикации Нижнетагильского музея-заповедника встречается вариант «…фарфоровых, фаянсовых и майоликовых изделий…». Правление Товарищества находилось в Москве.

## Фабрики Кузнецовых до Товарищества
Дулёвскую фабрику во Владимирской губернии основал в 1832 г. Терентий Яковлевич Кузнецов. Рижскую фабрику основал его сын Сидор Терентьевич; музей «Дмитровский кремль» и Нижнетагильский музей называют 1841 г., музей «Кузнецкая крепость» — 1843 г. В 1864 г. восемнадцатилетний Матвей Сидорович Кузнецов стал единственным владельцем семейных предприятий. В 1870 г. он купил фаянсовый завод А. Я. Ауэрбаха в селе Кузнецово Тверской губернии (ныне Конаково). Марки этого времени называют владельца и место — «въ Дулевѣ», «въ Твери», «в Риге» — и ещё не содержат слова «Товарищество».

## Учреждение Товарищества
Год учреждения в источниках расходится. По музею «Дмитровский кремль», Товарищество зарегистрировано 29 сентября 1887 г. с основным капиталом 5 001 000 руб.; Государственный исторический музей пишет, что оно учреждено в 1887 г. и действует с 1889 г.; Нижнетагильский музей также называет 1887 г. Музей «Кузнецкая крепость» относит учреждение к 29 сентября 1889 г. Марки со словом «Товарищество» музеи датируют начиная с 1889 г.

## Фабрики Товарищества
По музею «Дмитровский кремль», со временем в Товарищество вошли восемь заводов: Дулёвский, Рижский, Будская фабрика в селе Буды Харьковской губернии (фаянс и майолика с 1886 г.; «Кузнецкая крепость» называет 1887 г. основания), бывший завод Ауэрбаха в Тверской губернии, завод Гарднера в Вербилках, фабрика в Славянске (с 1892 г.), фабрика в селе Песочное Ярославской губернии (1894 г.) и фабрика в селе Песочня Калужской губернии (1898 г.). Кирилло-Белозерский музей перечисляет Дулёвский, Рижский, Тверской, Будянский, Дмитровский, Славянский, Рыбинский и Песоченский заводы. Фабрику в Песочном называют Рыбинской: по данным «Кузнецкой крепости», снабжение шло через Рыбинск, а куплена она в 1894 г. у торгового дома «Карякин и Рахманов». Завод Гарднера в Вербилках (Дмитровская фабрика) куплен у Е. Н. Гарднер: Музеи Кремля, «Дмитровский кремль» и Кирилло-Белозерский музей называют 1892 г., «Кузнецкая крепость» и Нижнетагильский музей — 1891 г. Договор оставлял новому владельцу право ставить на изделиях герб и фирменный знак Гарднера.

## Герб и литеры на марках
По данным «Кузнецкой крепости», право ставить на клейме двуглавого орла М. С. Кузнецов получил в 1872 г. Марки Товарищества печатались зелёным, синим, красным и чёрным цветом или вдавливались в массу; на всех есть орёл и слово «Товарищество» в разных написаниях. Фабрику обозначает название места («въ Будахъ», «в Риге») или литеры: Т.Ф. — Тверская, Б.Ф. — Будянская, Д.Ф. — по большинству источников Дмитровская, Р.Ф. — Рижская.

## После 1917 года
Концом периода марок Товарищества принято считать 1917 г. После революции заводы были национализированы: бывший завод Гарднера с 1918 г. называется Дмитровским фарфоровым заводом (Музеи Кремля), Дулёвская фабрика национализирована в 1918 г. (музей в Детмольде), Рыбинская фабрика работала до 1918 г. («Кузнецкая крепость»). Нижнетагильский музей отмечает, что государству отошли все заводы, кроме рижской фабрики.'
where (select id from makers where slug = 'kuznetsov') is not null on conflict (maker_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://kirmuseum.org/sites/default/files/ebook/2017/1129_file.pdf' order by created_at, id limit 1), 'с. 2; с. 3', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://vk.ru/@dmmuseum-istoriya-farforovoi-imperii' order by created_at, id limit 1), 'начало статьи; список заводов; раздел о покупке завода Гарднера; раздел о Тверском заводе', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://nav.shm.ru/en/exhibits/1456/' order by created_at, id limit 1), 'текст к экспонату', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова»; раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика; раздел «Клейма фабрик М.С. Кузнецова», Рыбинская фабрика; раздел «Клейма фабрики Гарднера»', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/648' order by created_at, id limit 1), 'биография изготовителя', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://museum-nt.ru/content/science/publications/detail.php?ELEMENT_ID=9377' order by created_at, id limit 1), 'текст публикации', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'kuznetsov'), (select id from reference_sources where url = 'https://owl.museum-digital.de/object/6374' order by created_at, id limit 1), 'Beschreibung', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

-- Марка kuznetsov/ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 'ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872', '«М.С. Кузнецова в Дулеве» со звездой', 'М.С. Кузнецова в Дулеве', null, 'M.S. Kuznetsova v Duleve', 'overglaze_print'::mark_type,
  array['blue']::text[], array['star']::text[], 1864, 1872, 'ранний период М. С. Кузнецова, до права на герб', true, 'medium'::confidence_level,
  'На дне изделия, снаружи.', 'Синяя (в описании Тобольского музея — голубая) надглазурная печать простого рисунка: шестиконечная звезда и под ней полуовалом надпись «М.С. Кузнецова в Дулеве». Государственного герба на марке нет. По рисунку она продолжает марки отца, С. Т. Кузнецова, у которых на вершине тоже стояла шестиконечная звезда, но инициалы уже «М.С.». Главные признаки — связка «звезда + инициалы М.С.» и отсутствие двуглавого орла: с орлом дулёвская марка Кузнецова выглядит иначе и относится к более позднему времени. Музейные записи передают надпись современной орфографией; на самом предмете возможны дореформенные «въ» и «ѣ».', 'Музей «Кузнецкая крепость» датирует такую марку примерно 1864–1872 гг.: нижняя граница — переход дулёвской фабрики к М. С. Кузнецову в 1864 г., верхняя — 1872 г., когда на его марках появляется двуглавый орёл. Тобольский музей хранит молочник с этой маркой, купленный в 1916 г., — время бытования вещи может быть намного позже времени марки.', null, 'Марки отца, С. Т. Кузнецова в Дулёве, тоже бывают со звездой на вершине, но это зелёные подглазурные марки середины XIX в., до 1864 г. Различать по инициалам (С.Т. / М.С.), цвету и способу нанесения.', 'Годы даёт один музей («Кузнецкая крепость»), и как примерные. Тобольский музей описывает рисунок и надпись, но марку не датирует.', 10, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 1450-124; раздел «Клейма фабрики С.Т. Кузнецова в Дулёве»; вводный текст выставки', array['years', 'description', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/17653099/' order by created_at, id limit 1), 'описание предмета, ВКер-50', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 1450-124 [years, description, dating]: «Синяя надглазурная марка простого оформления восходит к клеймам С.Т. Кузнецова с 6-ти конечной звездой. Она представлена на фарфоровом блюдце, обнаруженном на руинах обер-офицерского дома на крепости (КП 1450-124). Примерная датировка 1864-1872 г. (без герба).»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики С.Т. Кузнецова в Дулёве» [description]: «В коллекции музея встречается две разновидности зелёной подглазурной марки этого производителя. Датируются обе серединой XIX в., до 1864 г., когда скончался С.Т. Кузнецов.»
— Молочник, ВКер-50 (запись Госкаталога, рег. № 3453169), описание предмета, ВКер-50 [inscription, description]: «Клеймо голубое надглазурное: шестиугольная звезда и в полуовале надпись: " М.С. Кузнецова в Дулеве". Куплен в Тобольске в 1916 г.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка дулёвской фабрики М. С. Кузнецова до учреждения Товарищества (1887): фабрика перешла к нему в 1864 году.

Проверка: Независимая проверка годов (2026-12-08): 1864–1872; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. 1864 — М.С. Кузнецов становится владельцем (Кирилло-Белозерский музей). Верхняя граница 1872 выведена из того, что на марке нет герба (право на орла — с 1872 года, музей «Кузнецкая крепость»). Дилерские справочники дают более широкий период ранних дулёвских марок — 1864–1889.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-so-zvezdoy-1864-1872') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 1450-124 [years, description, dating]: «Синяя надглазурная марка простого оформления восходит к клеймам С.Т. Кузнецова с 6-ти конечной звездой. Она представлена на фарфоровом блюдце, обнаруженном на руинах обер-офицерского дома на крепости (КП 1450-124). Примерная датировка 1864-1872 г. (без герба).»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики С.Т. Кузнецова в Дулёве» [description]: «В коллекции музея встречается две разновидности зелёной подглазурной марки этого производителя. Датируются обе серединой XIX в., до 1864 г., когда скончался С.Т. Кузнецов.»
— Молочник, ВКер-50 (запись Госкаталога, рег. № 3453169), описание предмета, ВКер-50 [inscription, description]: «Клеймо голубое надглазурное: шестиугольная звезда и в полуовале надпись: " М.С. Кузнецова в Дулеве". Куплен в Тобольске в 1916 г.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка дулёвской фабрики М. С. Кузнецова до учреждения Товарищества (1887): фабрика перешла к нему в 1864 году.

Проверка: Независимая проверка годов (2026-12-08): 1864–1872; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. 1864 — М.С. Кузнецов становится владельцем (Кирилло-Белозерский музей). Верхняя граница 1872 выведена из того, что на марке нет герба (право на орла — с 1872 года, музей «Кузнецкая крепость»). Дилерские справочники дают более широкий период ранних дулёвских марок — 1864–1889.');

-- Марка kuznetsov/ms-kuznetsova-v-duleve-s-orlom-1872-1889

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 'ms-kuznetsova-v-duleve-s-orlom-1872-1889', '«М.С. Кузнецова въ Дулевѣ» с двуглавым орлом', 'М.С. Кузнецова въ Дулевѣ', null, 'M.S. Kuznetsova v Duleve', 'overglaze_print'::mark_type,
  array['blue', 'red', 'gold']::text[], array['double_eagle']::text[], 1872, 1889, 'М. С. Кузнецов до Товарищества', false, 'medium'::confidence_level,
  'На дне изделия, снаружи.', 'Надглазурная печать: на вершине государственный герб — двуглавый орёл, под ним лента с фамилией «М.С. Кузнецова», а между орлом и лентой — название места «Въ Дулевѣ». Встречается синей и красной печатью; красный вариант «Кузнецкая крепость» описывает с надписями в овале под орлом. На парадном блюде 1891 г. из музея Хиллвуд такая марка нанесена золотом. От ранней дулёвской марки М. С. Кузнецова отличается орлом вместо звезды, от марок Товарищества — отсутствием слова «Т-ва» / «Товарищество» и литеры фабрики. По схеме она совпадает с тверской и рижской марками Кузнецова, поэтому решает название места в центре.', 'Двуглавый орёл на марках М. С. Кузнецова появляется с 1872 г.; марка без слова «Товарищество» относится ко времени до него, то есть до 1889 г. «Кузнецкая крепость» датирует чашку с синей маркой 1872–1889 гг., Волжский музей — «с 1860 по 1889». Блюдо из Хиллвуда с золотой маркой «въ Дулевѣ» под орлом несёт дату 1891 г., так что на заказных вещах марка встречается и после 1889 г.', null, 'Музей Хиллвуд отмечает, что красная дулёвская марка повторяет рисунок тверской («Фабрики М.С. Кузнецова въ Твери») и отличается только словом в центре — «въ Дулевѣ» вместо «въ Твери». Читать нужно название места, а не общий рисунок.', 'Расхождения: Волжский музей даёт 1860–1889 (но фабрика перешла к М. С. Кузнецову в 1864 г., а орёл на марках — с 1872 г. по «Кузнецкой крепости»); TheOldStuff даёт для дулёвских марок 1864–1889 и 1870–1889; Хиллвуд хранит блюдо с этой маркой, датированное 1891 г. Надпись: Волжский музей пишет «Въ Дулевъ» (вероятно, «ѣ» передан как «ъ»), галерея «Однажды» — «М.С. Кузнецова въ Дулевѣ», Хиллвуд — транслитерацией «M.S. Kuznetsov v Dulevo».', 20, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/826992/' order by created_at, id limit 1), 'описание предмета, рег. № 10723362', array['inscription', 'description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 2116; раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 491; вводный текст выставки', array['years', 'description', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://www.hillwoodmuseum.org/collection/item/25.190' order by created_at, id limit 1), 'Signature marks, 25.190; Date made, 25.190', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.198' order by created_at, id limit 1), 'Signature marks, 25.198', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://teletype.in/@odnajdy/XhFlXbpTK6Q' order by created_at, id limit 1), 'раздел «Клейма по годам», вопрос 1', array['inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), (select id from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks' order by created_at, id limit 1), 'Kuznetsov Dulevo factory mark', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889'), 'Основания фактов (конвейер контента, план 3):
— Сахарница. Завод Товарищества М. С. Кузнецова в Дулёве (запись Госкаталога, рег. № 10723362), описание предмета, рег. № 10723362 [inscription, description, years]: «На донышке стоит клеймо: двуглавый орёл, под ним - лента с надписью " М.С. Кузнецова ". Между орлом и лентой»
— Сахарница. Завод Товарищества М. С. Кузнецова в Дулёве (запись Госкаталога, рег. № 10723362), описание предмета, рег. № 10723362 [years, dating]: «посередине надпись "Въ Дулевъ". Такое клеймо ставилось на изделиях Дулёвского завода Матвея Сидоровича Кузне-»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 2116 [years, description, dating]: «Фарфоровая чайная чашка с полихромным цветочным орнаментом и фигурной ручкой (КП 2116) отмечена синим надглазурным клеймом с двуглавым орлом в вершине. Марки с орлом не могут быть ранее 1872 г., таким образом, чашку можно датировать 1872-1889 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 491 [description]: «Фарфоровая «помадная» банка имеет красное надглазурное клеймо с надписями в овале и двуглавым орлом в вершине (КП 491).»
— Bread and Salt Dish, 25.190, Signature marks, 25.190 [description, dating]: «on back:mark in overglaze gold M.S. Kuznetsov v Dulevo in Cyrillic (Matvei Semenovich Kuznetsov in Dulevo)under imperial eagle»
— Bread and Salt Dish, 25.190, Date made, 25.190 [dating]: «Date made: 1891»
— Saucer, 25.198, Signature marks, 25.198 [description]: «overglaze red factory mark resembles #292 p.483 in Saltykov except center marked "v dulev" rather than "v tver"»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 1 [inscription, years]: «Фабрика М.С. Кузнецова в Дулёве, 1864–1889 годы. Из коллекции галереи «Однажды». Клеймо «М.С. Кузнецова въ Дулевѣ» на показанном блюдце.»
— Kuznetsov marks, Kuznetsov Dulevo factory mark [years]: «Kuznetsov Dulevo factory mark 1864 - 1889 period»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка дулёвской фабрики М. С. Кузнецова до учреждения Товарищества (1887): фабрика перешла к нему в 1864 году, орёл на марках — с 1872 года.

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. theoldstuff ставит начало в 1870 год, но это противоречит праву на герб с 1872 года. Верхняя граница — учреждение Товарищества (29.09.1889).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'ms-kuznetsova-v-duleve-s-orlom-1872-1889') and note = 'Основания фактов (конвейер контента, план 3):
— Сахарница. Завод Товарищества М. С. Кузнецова в Дулёве (запись Госкаталога, рег. № 10723362), описание предмета, рег. № 10723362 [inscription, description, years]: «На донышке стоит клеймо: двуглавый орёл, под ним - лента с надписью " М.С. Кузнецова ". Между орлом и лентой»
— Сахарница. Завод Товарищества М. С. Кузнецова в Дулёве (запись Госкаталога, рег. № 10723362), описание предмета, рег. № 10723362 [years, dating]: «посередине надпись "Въ Дулевъ". Такое клеймо ставилось на изделиях Дулёвского завода Матвея Сидоровича Кузне-»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 2116 [years, description, dating]: «Фарфоровая чайная чашка с полихромным цветочным орнаментом и фигурной ручкой (КП 2116) отмечена синим надглазурным клеймом с двуглавым орлом в вершине. Марки с орлом не могут быть ранее 1872 г., таким образом, чашку можно датировать 1872-1889 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Дулёвская фабрика, КП 491 [description]: «Фарфоровая «помадная» банка имеет красное надглазурное клеймо с надписями в овале и двуглавым орлом в вершине (КП 491).»
— Bread and Salt Dish, 25.190, Signature marks, 25.190 [description, dating]: «on back:mark in overglaze gold M.S. Kuznetsov v Dulevo in Cyrillic (Matvei Semenovich Kuznetsov in Dulevo)under imperial eagle»
— Bread and Salt Dish, 25.190, Date made, 25.190 [dating]: «Date made: 1891»
— Saucer, 25.198, Signature marks, 25.198 [description]: «overglaze red factory mark resembles #292 p.483 in Saltykov except center marked "v dulev" rather than "v tver"»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 1 [inscription, years]: «Фабрика М.С. Кузнецова в Дулёве, 1864–1889 годы. Из коллекции галереи «Однажды». Клеймо «М.С. Кузнецова въ Дулевѣ» на показанном блюдце.»
— Kuznetsov marks, Kuznetsov Dulevo factory mark [years]: «Kuznetsov Dulevo factory mark 1864 - 1889 period»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка дулёвской фабрики М. С. Кузнецова до учреждения Товарищества (1887): фабрика перешла к нему в 1864 году, орёл на марках — с 1872 года.

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. theoldstuff ставит начало в 1870 год, но это противоречит праву на герб с 1872 года. Верхняя граница — учреждение Товарищества (29.09.1889).');

-- Марка kuznetsov/byv-auerbakha-1870-1875

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 'byv-auerbakha-1870-1875', 'Оттиск «Быв. Ауэрбаха» (Тверская фабрика)', 'БЫВ. АУЭРБАХА', null, 'BYV. AUERBAKHA', 'impressed'::mark_type,
  '{}'::text[], array['double_eagle']::text[], 1870, 1875, 'первые годы после покупки завода Ауэрбаха', true, 'low'::confidence_level,
  'На дне изделия, оттиском в массе; на тарелке Каменск-Уральского музея — выше печатной марки Кузнецова.', 'Оттиск в массе (тиснение в тесте) с двуглавым орлом и надписью «БЫВ. АУЭРБАХА», то есть «бывший завод Ауэрбаха». Это не самостоятельная марка Кузнецова, а дополнительный знак: в первые годы после покупки тверского завода А. Я. Ауэрбаха (1870) его ставили на часть изделий рядом с кузнецовской печатной маркой. На тарелке Каменск-Уральского музея оттиск стоит выше подглазурной печатной марки с медалями, двуглавым орлом и надписью на ленте «ФАБРИКИ М.С. КУЗНЕЦОВА ВЪ ТВЕРИ». Оттиск не окрашен и ощущается как рельеф.', 'Каменск-Уральский музей пишет, что знак «Быв. Ауэрбах» наносили в первые 3–5 лет после покупки завода в 1870 г., и датирует тарелку с ним 1870–1875 гг. TheOldStuff относит тверскую марку «Former Auerbach» примерно к 1870 г. Вещь с этим оттиском и тверской маркой Кузнецова — ранний кузнецовский фаянс Твери.', null, null, 'Годы — по одному музею (Каменск-Уральский) и вторичному справочнику TheOldStuff («circa 1870»). При перепроверке: тарелка из собрания Исторического музея с этим оттиском датирована 1889–1900-ми годами, так что верхняя граница 1875 года под сомнением.', 30, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'byv-auerbakha-1870-1875'), (select id from reference_sources where url = 'https://museum-kamensk.ru/articles/sto-let-muzeiu/tarelka-farforovaya' order by created_at, id limit 1), 'описание тарелки', array['inscription', 'description', 'placement', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'byv-auerbakha-1870-1875'), (select id from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks' order by created_at, id limit 1), 'Auerbach Kuznetsov mark', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'byv-auerbakha-1870-1875'), (select id from reference_sources where url = 'https://teletype.in/@odnajdy/XhFlXbpTK6Q' order by created_at, id limit 1), 'раздел «Клейма по годам», вопрос 4', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'byv-auerbakha-1870-1875'), 'Основания фактов (конвейер контента, план 3):
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [inscription, description, placement]: «Выше данного клейма клеймо тиснёное в тесте с изображением двуглавого орла, и надписью: БЫВ. АУЭРБАХА.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «В первые годы после приобретения завода Ауэрбаха (первые 3-5 лет) на некоторые изделия, кроме кузнецовского клейма, наносили марку "Быв. Ауэрбах".»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «Изготовлена тарелка на Тверской фабрике Матвея Сидоровича Кузнецова в 1870-1875 гг.»
— Kuznetsov marks, Auerbach Kuznetsov mark [years]: «Circa 1870 ''Former Auerbach'' Kuznetsov Tver factory mark.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 4 [description]: «Клеймо, вдавленное в массу, ощущается как рельеф»

Годы вне жизни фабрики: Тверской завод (бывший Ауэрбаха) М. С. Кузнецов купил в 1870 году — до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1870–н. в.; источники проверяющего: kuzn-krepost.ru, theoldstuff.com, tretyakovgallerymagazine.ru. Большое расхождение. Дилерский справочник датирует марку ок. 1870 года (покупка завода). Но тарелка из ГИМ с этим оттиском (орёл и «быв. Ауэрбаха») датирована 1889–1900-ми, то есть оттиск жил и в период Товарищества. Узкий период вроде 1870–1875 источниками не подтверждается, поэтому year_to = null.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'byv-auerbakha-1870-1875') and note = 'Основания фактов (конвейер контента, план 3):
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [inscription, description, placement]: «Выше данного клейма клеймо тиснёное в тесте с изображением двуглавого орла, и надписью: БЫВ. АУЭРБАХА.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «В первые годы после приобретения завода Ауэрбаха (первые 3-5 лет) на некоторые изделия, кроме кузнецовского клейма, наносили марку "Быв. Ауэрбах".»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «Изготовлена тарелка на Тверской фабрике Матвея Сидоровича Кузнецова в 1870-1875 гг.»
— Kuznetsov marks, Auerbach Kuznetsov mark [years]: «Circa 1870 ''Former Auerbach'' Kuznetsov Tver factory mark.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 4 [description]: «Клеймо, вдавленное в массу, ощущается как рельеф»

Годы вне жизни фабрики: Тверской завод (бывший Ауэрбаха) М. С. Кузнецов купил в 1870 году — до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1870–н. в.; источники проверяющего: kuzn-krepost.ru, theoldstuff.com, tretyakovgallerymagazine.ru. Большое расхождение. Дилерский справочник датирует марку ок. 1870 года (покупка завода). Но тарелка из ГИМ с этим оттиском (орёл и «быв. Ауэрбаха») датирована 1889–1900-ми, то есть оттиск жил и в период Товарищества. Узкий период вроде 1870–1875 источниками не подтверждается, поэтому year_to = null.');

-- Марка kuznetsov/fabriki-ms-kuznetsova-v-tveri-1870-1900

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 'fabriki-ms-kuznetsova-v-tveri-1870-1900', '«Фабрики М.С. Кузнецова въ Твери» с орлом', 'Фабрики М.С. Кузнецова въ Твери', null, 'Fabriki M.S. Kuznetsova v Tveri', 'overglaze_print'::mark_type,
  array['red', 'blue']::text[], array['double_eagle']::text[], 1870, 1900, 'Тверская фабрика М. С. Кузнецова (бывший завод Ауэрбаха)', true, 'low'::confidence_level,
  'На дне изделия, снаружи; часто вместе с оттиском в массе.', 'Печатная марка с государственным гербом — двуглавым орлом — и лентой с надписью «Фабрики М.С. Кузнецова въ Твери». В Тобольском музее — красная надглазурная, с оттиском в массе над ней; в Каменск-Уральском музее — подглазурная, с изображением аверса и реверса медали по сторонам от герба. Музей Балакова хранит фаянсовую вазу с синей маркой «Ф-ка М.С.Кузнецова в Твери». Схема (орёл, лента с фамилией, название места) общая с дулёвской и рижской марками Кузнецова, поэтому решает слово «Твери». Слова «Товарищество» и литеры «Т.Ф.» нет — это отличает её от тверской марки периода Товарищества.', 'Нижняя граница — покупка завода Ауэрбаха М. С. Кузнецовым в 1870 г.; Каменск-Уральский музей датирует тарелку с этой маркой и оттиском «Быв. Ауэрбаха» 1870–1875 гг. Верхняя граница неясна: TheOldStuff даёт для тверской марки 1870–1889, а музей Хиллвуд ссылается на справочник Салтыкова, где у схожей красной марки «въ Твери» годы 1889–1900. Поэтому диапазон взят широким — 1870–1900.', null, 'Красная дулёвская марка Кузнецова того же рисунка отличается только названием места в центре («въ Дулевѣ» вместо «въ Твери»), отмечает музей Хиллвуд.', 'Источники расходятся по верхней границе: TheOldStuff — 1870–1889; Салтыков (по ссылке в записи Хиллвуда 25.198) — 1889–1900 для красной марки «въ Твери»; Каменск-Уральский музей — 1870–1875 для подглазурного варианта с медалями. Подглазурный и надглазурный варианты могут относиться к разным годам — по найденным источникам это не разделить. Способ нанесения указан по тобольскому экземпляру. При перепроверке: вероятнее 1872–1889 годы — с 1872 года у фабрики право на государственный герб, с 1889 года марки ставит уже Товарищество; прямой музейной датировки этой надписи не найдено.', 40, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/21659213/' order by created_at, id limit 1), 'описание предмета, ВКер-822', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), (select id from reference_sources where url = 'https://museum-kamensk.ru/articles/sto-let-muzeiu/tarelka-farforovaya' order by created_at, id limit 1), 'описание тарелки', array['inscription', 'description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.198' order by created_at, id limit 1), 'Signature marks, 25.198', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), (select id from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks' order by created_at, id limit 1), 'Kuznetsov Tver mark', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'вводный текст выставки', array['placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900'), 'Основания фактов (конвейер контента, план 3):
— Тарелка столовая глубокая, ВКер-822 (запись Госкаталога, рег. № 8289583), описание предмета, ВКер-822 [inscription, description]: «Клеймо красное надглазурное: государственный герб Российской империи - двуглавый орел и на ленте надпись: "Фабрики М.С. Кузнецова въ Твери", над ним клеймо в тесте.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [inscription, description, years]: «Первое подглазурное печатное с изображением аверса и реверса медали, герба Российской Империи – двуглавого орла и надписью на ленте: ФАБРИКИ М.С. КУЗНЕЦОВА ВЪ ТВЕРИ.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «Изготовлена тарелка на Тверской фабрике Матвея Сидоровича Кузнецова в 1870-1875 гг.»
— Saucer, 25.198, Signature marks, 25.198 [years]: «Ross attributes them as one and the same but does not use the Saltykov dates of 1889-1900»
— Kuznetsov marks, Kuznetsov Tver mark [years]: «Kuznetsov Tver factory 1870 - 1889 mark.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Тверской завод (бывший Ауэрбаха) М. С. Кузнецов купил в 1870 году — до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: kuzn-krepost.ru, theoldstuff.com. Прямой датировки именно этой надписи («Фабрики М.С. Кузнецова въ Твери») в музейном источнике я не нашёл. Нижняя граница 1872 — из права на орла, верхняя 1889 — из перехода к Товариществу, после которого тверские марки получают «Т.Ф.» (музей «Кузнецкая крепость»). theoldstuff даёт 1870–1889. Блог veryimportantlot пишет, что после 1887 года на тверских изделиях надпись «Т-ва М.С. Кузнецова въ Твери». Продолжение надписи до 1900 года не подтверждено.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-tveri-1870-1900') and note = 'Основания фактов (конвейер контента, план 3):
— Тарелка столовая глубокая, ВКер-822 (запись Госкаталога, рег. № 8289583), описание предмета, ВКер-822 [inscription, description]: «Клеймо красное надглазурное: государственный герб Российской империи - двуглавый орел и на ленте надпись: "Фабрики М.С. Кузнецова въ Твери", над ним клеймо в тесте.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [inscription, description, years]: «Первое подглазурное печатное с изображением аверса и реверса медали, герба Российской Империи – двуглавого орла и надписью на ленте: ФАБРИКИ М.С. КУЗНЕЦОВА ВЪ ТВЕРИ.»
— Тарелка фарфоровая (рубрика «Сто лет музею»), описание тарелки [years, dating]: «Изготовлена тарелка на Тверской фабрике Матвея Сидоровича Кузнецова в 1870-1875 гг.»
— Saucer, 25.198, Signature marks, 25.198 [years]: «Ross attributes them as one and the same but does not use the Saltykov dates of 1889-1900»
— Kuznetsov marks, Kuznetsov Tver mark [years]: «Kuznetsov Tver factory 1870 - 1889 mark.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Тверской завод (бывший Ауэрбаха) М. С. Кузнецов купил в 1870 году — до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: kuzn-krepost.ru, theoldstuff.com. Прямой датировки именно этой надписи («Фабрики М.С. Кузнецова въ Твери») в музейном источнике я не нашёл. Нижняя граница 1872 — из права на орла, верхняя 1889 — из перехода к Товариществу, после которого тверские марки получают «Т.Ф.» (музей «Кузнецкая крепость»). theoldstuff даёт 1870–1889. Блог veryimportantlot пишет, что после 1887 года на тверских изделиях надпись «Т-ва М.С. Кузнецова въ Твери». Продолжение надписи до 1900 года не подтверждено.');

-- Марка kuznetsov/fabriki-ms-kuznetsova-v-rige-1872-1889

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 'fabriki-ms-kuznetsova-v-rige-1872-1889', '«Фабрики М.С. Кузнецова в Риге» под гербом', 'Фабрики М.С. Кузнецова в Риге', null, 'Fabriki M.S. Kuznetsova v Rige', 'overglaze_print'::mark_type,
  array['blue']::text[], array['double_eagle']::text[], 1872, 1889, 'Рижская фабрика М. С. Кузнецова до Товарищества', false, 'medium'::confidence_level,
  'На дне изделия, снаружи.', 'Синяя надглазурная печать: государственный герб — двуглавый орёл — и под ним надпись «Фабрики М.С. Кузнецова в Риге». В записи Тобольского музея (суповая миска ВКер-393) надпись передана современной орфографией; на самом предмете возможно дореформенное написание. От рижской марки периода Товарищества отличается отсутствием слова «Т-ва» / «Товарищество» и литер «Р.Ф.»; от дулёвской и тверской марок Кузнецова — названием города. Рижская фабрика была одним из крупнейших производств М. С. Кузнецова.', 'По «Кузнецкой крепости», право ставить двуглавого орла М. С. Кузнецов получил в 1872 г., и синюю надглазурную марку Рижской фабрики с орлом музей датирует 1872–1889 гг. Верхняя граница — переход к маркам Товарищества.', null, null, 'Годы даёт один музей («Кузнецкая крепость»); надпись этой марки он не приводит, она взята из записи Тобольского музея, где нет датировки. TheOldStuff называет ещё одну рижскую марку Кузнецова 1864–1880 гг. без описания рисунка.', 50, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-rige-1872-1889'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика, КП 1715; раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика; вводный текст выставки', array['years', 'description', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-rige-1872-1889'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/17663939/' order by created_at, id limit 1), 'описание предмета, ВКер-393', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-rige-1872-1889'), (select id from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks' order by created_at, id limit 1), 'Riga Kuznetsov factory mark', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-rige-1872-1889'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика, КП 1715 [years, description, dating]: «Синее надглазурное клеймо Рижской фабрики представлено на фарфоровой тарелке (КП 1715). Право ставить на клейме двуглавого орла М.С. Кузнецов получил в 1872 г. Клеймо датируется 1872-1889 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика [description]: «Рижское предприятие было одним из крупнейших производств М.С. Кузнецова и его наследников.»
— Миска суповая с крышкой, ВКер-393 (запись Госкаталога, рег. № 3494433), описание предмета, ВКер-393 [inscription, description]: «Марка синяя надглазурная: под гербом надпись "Фабрики М.С. Кузнецова в Риге".»
— Kuznetsov marks, Riga Kuznetsov factory mark [years]: «Riga Kuznetsov factory 1864 - 1880 mark.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка рижской фабрики М. С. Кузнецова до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: antonia.lv, kuzn-krepost.ru, theoldstuff.com. Музей и история фабрики сходятся на 1872–1889. theoldstuff даёт для рижской марки 1864–1880, но, похоже, это другой (ранний) вариант без орла.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 'fabriki-ms-kuznetsova-v-rige-1872-1889') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика, КП 1715 [years, description, dating]: «Синее надглазурное клеймо Рижской фабрики представлено на фарфоровой тарелке (КП 1715). Право ставить на клейме двуглавого орла М.С. Кузнецов получил в 1872 г. Клеймо датируется 1872-1889 гг.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрик М.С. Кузнецова», Рижская фабрика [description]: «Рижское предприятие было одним из крупнейших производств М.С. Кузнецова и его наследников.»
— Миска суповая с крышкой, ВКер-393 (запись Госкаталога, рег. № 3494433), описание предмета, ВКер-393 [inscription, description]: «Марка синяя надглазурная: под гербом надпись "Фабрики М.С. Кузнецова в Риге".»
— Kuznetsov marks, Riga Kuznetsov factory mark [years]: «Riga Kuznetsov factory 1864 - 1880 mark.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Годы вне жизни фабрики: Марка рижской фабрики М. С. Кузнецова до учреждения Товарищества (1887).

Проверка: Независимая проверка годов (2026-12-08): 1872–1889; источники проверяющего: antonia.lv, kuzn-krepost.ru, theoldstuff.com. Музей и история фабрики сходятся на 1872–1889. theoldstuff даёт для рижской марки 1864–1880, но, похоже, это другой (ранний) вариант без орла.');

-- Марка kuznetsov/t-va-ms-kuznetsova-s-orlom-1889-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 't-va-ms-kuznetsova-s-orlom-1889-1917', '«Т-ва М.С. Кузнецова» с орлом, без указания фабрики', 'Т-ва М.С. Кузнецова', null, 'T-va M.S. Kuznetsova', 'overglaze_print'::mark_type,
  array['green', 'blue', 'red', 'black']::text[], array['double_eagle']::text[], 1889, 1917, 'Товарищество М. С. Кузнецова', false, 'high'::confidence_level,
  'На дне изделия, снаружи; на фаянсе часто рядом с круглым оттиском в массе.', 'Печатная марка Товарищества: двуглавый орёл и слово «Товарищество» в разных написаниях — «Т-ва», «Т-во» или полностью — с фамилией «М.С. Кузнецова», без названия фабрики. «Кузнецкая крепость» описывает такие марки красными на фарфоре и фаянсе и зелёными на столовом фаянсе; марки Товарищества вообще печатались зелёным, синим, красным и чёрным. На фаянсе печатную марку часто сопровождает вдавленный в массу круглый знак с двуглавым орлом и фамилией «М.С. Кузнецова» (Балаково, «Хортица»); на соуснике Кирилло-Белозерского музея в оттиске читается только коронованный орёл. От марок до Товарищества отличается словом «Т-ва» / «Товарищество», от марок отдельных фабрик — отсутствием названия места и литер.', 'Слово «Товарищество» датирует предмет временем Товарищества М. С. Кузнецова: Кирилло-Белозерский музей датирует чашку с маркой Товарищества 1889–1917 гг., «Кузнецкая крепость» считает концом периода марок Товарищества 1917 г. Сама по себе марка без литеры фабрики точнее не датирует.', 'Галерея «Однажды» предупреждает, что дореформенная орфография на марке — повод проверить дореволюционную датировку, но не доказательство: изготовители поздних повторений тоже воспроизводят старое написание. Надпись сверяют с материалом, формой и декором.', 'Не путать с марками И. Е. Кузнецова (Волхов, Бронницы, Грузино): Кирилло-Белозерский музей подчёркивает, что у И. Е. Кузнецова не было права на герб, как у М. С. Кузнецова.', 'Год начала: марки Товарищества музеи датируют с 1889 г., но само Товарищество по данным «Дмитровского кремля», ГИМ и Нижнетагильского музея учреждено в 1887 г. (ГИМ: действует с 1889 г.); «Кузнецкая крепость» относит учреждение к 1889 г. Музей в Детмольде датирует вещь Товарищества 1887–1917.', 60, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова»; раздел «Клейма Товарищества М.С. Кузнецова», КП 2391, КП 1450-127; вводный текст выставки', array['description', 'placement', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://kirmuseum.org/sites/default/files/ebook/2017/1129_file.pdf' order by created_at, id limit 1), 'с. 3, подпись к иллюстрации; с. 5', array['years', 'dating', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/13328173/' order by created_at, id limit 1), 'описание предмета, рег. № 24657735', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://zaporizhzhia.ua.museum-digital.org/object/52956' order by created_at, id limit 1), 'опис предмета, 20726/КС-1015', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://teletype.in/@odnajdy/XhFlXbpTK6Q' order by created_at, id limit 1), 'раздел «Клейма по годам», вопрос 3', array['fakes']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), (select id from reference_sources where url = 'https://owl.museum-digital.de/object/6463' order by created_at, id limit 1), 'Ereignisse: Hergestellt', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [description]: «Клейма «Товарищества» представлены печатными в зелёном, синем, красном и чёрном цветах, а также вдавленными в тесто. Могут быть как с указанием фабрики, так и без. На всех клеймах присутствует двуглавый орёл и слово «товарищество» в разных вариантах написания.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 2391, КП 1450-127 [description]: «Марки Товарищества с двуглавым орлом без указания фабрики представлены в красном цвете на фарфоровом чайнике (КП 2391) и на фаянсовой чашке с деколью»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [description, placement]: «Зелёные печатные марки Товарищества без указания фабрики, иногда в сочетании с вдавленным клеймом с двуглавым орлом представлены на неполных столовых фаянсовых сервизах.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years, dating]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 3, подпись к иллюстрации [years, dating]: «Чашка. Товарищество М.С. Кузнецова. 1889 –»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «клейме-марке      не       читается     название
завода-изготовителя,              но       четко
просматривается изображение коронованного орла.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «Фарфоровая империя Кузнецовых
имела звание Поставщика Двора Его Императорского Величества, о чем свидетельствует
присутствие на фирменном клейме знака в виде герба Российской империи.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «В отличие от М.С. Кузнецова, его двоюродный брат И.Е. Кузнецов, тоже
владевший несколькими фарфоровыми фабриками в конце XIX — начале XX веков, не
имел таких привилегий.»
— Тарелка мелкая с голубой полосой (запись Госкаталога, рег. № 24657735), описание предмета, рег. № 24657735 [inscription, description]: «Клеймо зеленого цвета: Т-ва М.С.Кузнецова; тиснение клейма М.С. Кузнецова»
— Блюдо, ХІХ-ХХст. (20726/КС-1015), опис предмета, 20726/КС-1015 [description]: «Відтиск печаті, із зображенням двоголового орла, під ним фамілія "М.С. Кузнецова", кін. ХІХ - поч. ХХст.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 3 [fakes]: «Это повод проверить дореволюционную датировку, но не доказательство само по себе: изготовители поздних повторений тоже способны воспроизвести орфографию.»
— Untertasse von Kuznecov, Ereignisse: Hergestellt [years]: «Tovariščestvo M. C. Kuznecova wann 1887-1917»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1889–1917; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. theoldstuff начинает с 1891, музей и ГраффАнтик — с 1889 (учреждение Товарищества).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-s-orlom-1889-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [description]: «Клейма «Товарищества» представлены печатными в зелёном, синем, красном и чёрном цветах, а также вдавленными в тесто. Могут быть как с указанием фабрики, так и без. На всех клеймах присутствует двуглавый орёл и слово «товарищество» в разных вариантах написания.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 2391, КП 1450-127 [description]: «Марки Товарищества с двуглавым орлом без указания фабрики представлены в красном цвете на фарфоровом чайнике (КП 2391) и на фаянсовой чашке с деколью»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [description, placement]: «Зелёные печатные марки Товарищества без указания фабрики, иногда в сочетании с вдавленным клеймом с двуглавым орлом представлены на неполных столовых фаянсовых сервизах.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years, dating]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 3, подпись к иллюстрации [years, dating]: «Чашка. Товарищество М.С. Кузнецова. 1889 –»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «клейме-марке      не       читается     название
завода-изготовителя,              но       четко
просматривается изображение коронованного орла.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «Фарфоровая империя Кузнецовых
имела звание Поставщика Двора Его Императорского Величества, о чем свидетельствует
присутствие на фирменном клейме знака в виде герба Российской империи.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5 [description]: «В отличие от М.С. Кузнецова, его двоюродный брат И.Е. Кузнецов, тоже
владевший несколькими фарфоровыми фабриками в конце XIX — начале XX веков, не
имел таких привилегий.»
— Тарелка мелкая с голубой полосой (запись Госкаталога, рег. № 24657735), описание предмета, рег. № 24657735 [inscription, description]: «Клеймо зеленого цвета: Т-ва М.С.Кузнецова; тиснение клейма М.С. Кузнецова»
— Блюдо, ХІХ-ХХст. (20726/КС-1015), опис предмета, 20726/КС-1015 [description]: «Відтиск печаті, із зображенням двоголового орла, під ним фамілія "М.С. Кузнецова", кін. ХІХ - поч. ХХст.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 3 [fakes]: «Это повод проверить дореволюционную датировку, но не доказательство само по себе: изготовители поздних повторений тоже способны воспроизвести орфографию.»
— Untertasse von Kuznecov, Ereignisse: Hergestellt [years]: «Tovariščestvo M. C. Kuznecova wann 1887-1917»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1889–1917; источники проверяющего: graffantik.ru, kuzn-krepost.ru, theoldstuff.com. theoldstuff начинает с 1891, музей и ГраффАнтик — с 1889 (учреждение Товарищества).');

-- Марка kuznetsov/t-va-ms-kuznetsova-v-budakh-1894-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 't-va-ms-kuznetsova-v-budakh-1894-1917', '«Т-ва М.С. Кузнецова въ Будахъ»', 'Т-ва М.С. Кузнецова въ Будахъ', null, 'T-va M.S. Kuznetsova v Budakh', 'overglaze_print'::mark_type,
  array['blue', 'black']::text[], array['double_eagle']::text[], 1894, 1917, 'Будянская фаянсовая фабрика Товарищества (Харьковская губерния)', false, 'high'::confidence_level,
  'На дне изделия, снаружи; на фаянсе рядом с круглым оттиском в массе.', 'Печатная марка Будянской фаянсовой фабрики Товарищества: двуглавый орёл и надпись «Т-ва М.С. Кузнецова въ Будахъ»; встречается и вариант с полным словом «Товарищество», иногда с номером («…в Будах 131» в музее Николаевского района). Цвет — синий или чёрный. На фаянсе рядом обычно стоит вдавленный в массу круглый знак с двуглавым орлом и фамилией «М.С. Кузнецова». «Кузнецкая крепость» описывает и вариант марки Товарищества с литерами «Б.Ф.» — Будянская фабрика. От общей марки Товарищества отличается названием места; изделия — в основном столовый фаянс: тарелки, блюда, селёдочницы, супницы.', '«Кузнецкая крепость» датирует марку «в Будах» 1894–1917 гг.; Кирилло-Белозерский музей датирует тарелку завода Товарищества в Будах так же — 1894–1917 гг. Предметы с маркой — продукция Товарищества, не позднее 1917 г.', null, null, 'Расхождения: в подписи к иллюстрации Кирилло-Белозерского музея марки завода в Будах датированы 1871–1917 гг.; музей Николаевского района пишет, что завод в Будах куплен Кузнецовым в 1871 г., «Дмитровский кремль» — что фабрика производила фаянс с 1886 г., «Кузнецкая крепость» — что Будянский завод основан в 1887 г. Способ нанесения в источниках разный: Балаково — надглазурная печать, Николаевский музей — синяя подглазурная.', 70, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова», КП 165, 396, 157, 868, 869, 258, 158; раздел «Клейма Товарищества М.С. Кузнецова», КП 79-22; вводный текст выставки', array['years', 'description', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), (select id from reference_sources where url = 'https://kirmuseum.org/sites/default/files/ebook/2017/1129_file.pdf' order by created_at, id limit 1), 'с. 2, подпись к иллюстрации; с. 5, подпись к иллюстрации', array['years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), (select id from reference_sources where url = 'https://zaporizhzhia.ua.museum-digital.org/object/52956' order by created_at, id limit 1), 'опис предмета, 20726/КС-1015', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/13439905/' order by created_at, id limit 1), 'описание предмета, рег. № 24685468', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/1185798/' order by created_at, id limit 1), 'описание предмета, И4', array['description', 'history']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 165, 396, 157, 868, 869, 258, 158 [years, description, dating]: «Клейма Товарищества «в Будах» представлены в синем и чёрном цвете на неполных фаянсовых столовых сервизах. Датируется такая марка 1894-1917 гг. На фаянсе данное клеймо сочетается с вдавленным кружком с изображением двуглавого орла»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 79-22 [description]: «Марка Товарищества с добавлением «Б.Ф.» – Будянская фабрика – представлена на блюдце»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 2, подпись к иллюстрации [years, dating]: «Тарелка. Завод Товарищества М.С. Кузнецова в
 Будах. 1894 – 1917 годы.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5, подпись к иллюстрации [years]: «Клейма-марки завода Товарищества М.С. Кузнецова
           в Будах. 1871 – 1917 годы»
— Блюдо, ХІХ-ХХст. (20726/КС-1015), опис предмета, 20726/КС-1015 [inscription, description]: «На зворотній стороні клеймо фабрики "Т-ва М.С. Кузнецова въ Будахъ". Відтиск печаті, із зображенням двоголового орла, під ним фамілія "М.С. Кузнецова"»
— Тарелка мелкая с фигурным краем (запись Госкаталога, рег. № 24685468), описание предмета, рег. № 24685468 [description]: «надглазурная печать, Клеймо синего цвета: «Т-ва М.С.Кузнецова в Будах»»
— Тарелка декорированная. Завод в Будах Харьковской губернии (запись Госкаталога, рег. № 11034360), описание предмета, И4 [description]: «клеймо завода производителя (синее подглазурное) - Российский герб двухглавый орел, ниже надпись "Товарищество М.С. Кузнецова в Будах 131"»
— Тарелка декорированная. Завод в Будах Харьковской губернии (запись Госкаталога, рег. № 11034360), описание предмета, И4 [history]: «Завод в Будах Харьковской губернии был приобретен Кузнецовым в 1871г.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1894–1917; источники проверяющего: kirmuseum.org, kuzn-krepost.ru, theoldstuff.com. Внутри каталога Кирилло-Белозерского музея есть расхождение: на одной подписи «Клейма-марки завода Товарищества М.С. Кузнецова в Будах. 1871 – 1917 годы». Это, вероятно, опечатка: фабрика в Будах открыта в 1887 году (блог галереи «Однажды»). theoldstuff даёт 1890–1917.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-budakh-1894-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 165, 396, 157, 868, 869, 258, 158 [years, description, dating]: «Клейма Товарищества «в Будах» представлены в синем и чёрном цвете на неполных фаянсовых столовых сервизах. Датируется такая марка 1894-1917 гг. На фаянсе данное клеймо сочетается с вдавленным кружком с изображением двуглавого орла»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 79-22 [description]: «Марка Товарищества с добавлением «Б.Ф.» – Будянская фабрика – представлена на блюдце»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 2, подпись к иллюстрации [years, dating]: «Тарелка. Завод Товарищества М.С. Кузнецова в
 Будах. 1894 – 1917 годы.»
— Фарфоровая и фаянсовая посуда заводов Кузнецовых в собрании Кирилло-Белозерского музея-заповедника, с. 5, подпись к иллюстрации [years]: «Клейма-марки завода Товарищества М.С. Кузнецова
           в Будах. 1871 – 1917 годы»
— Блюдо, ХІХ-ХХст. (20726/КС-1015), опис предмета, 20726/КС-1015 [inscription, description]: «На зворотній стороні клеймо фабрики "Т-ва М.С. Кузнецова въ Будахъ". Відтиск печаті, із зображенням двоголового орла, під ним фамілія "М.С. Кузнецова"»
— Тарелка мелкая с фигурным краем (запись Госкаталога, рег. № 24685468), описание предмета, рег. № 24685468 [description]: «надглазурная печать, Клеймо синего цвета: «Т-ва М.С.Кузнецова в Будах»»
— Тарелка декорированная. Завод в Будах Харьковской губернии (запись Госкаталога, рег. № 11034360), описание предмета, И4 [description]: «клеймо завода производителя (синее подглазурное) - Российский герб двухглавый орел, ниже надпись "Товарищество М.С. Кузнецова в Будах 131"»
— Тарелка декорированная. Завод в Будах Харьковской губернии (запись Госкаталога, рег. № 11034360), описание предмета, И4 [history]: «Завод в Будах Харьковской губернии был приобретен Кузнецовым в 1871г.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1894–1917; источники проверяющего: kirmuseum.org, kuzn-krepost.ru, theoldstuff.com. Внутри каталога Кирилло-Белозерского музея есть расхождение: на одной подписи «Клейма-марки завода Товарищества М.С. Кузнецова в Будах. 1871 – 1917 годы». Это, вероятно, опечатка: фабрика в Будах открыта в 1887 году (блог галереи «Однажды»). theoldstuff даёт 1890–1917.');

-- Марка kuznetsov/t-va-ms-kuznetsova-tf-1889-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 't-va-ms-kuznetsova-tf-1889-1917', '«Т-ва М.С. Кузнецова Т.Ф.» (Тверская фабрика)', 'Т-ва М.С. Кузнецова Т.Ф.', null, 'T-va M.S. Kuznetsova T.F.', 'stamp'::mark_type,
  array['green']::text[], array['double_eagle']::text[], 1889, 1917, 'Тверская фабрика Товарищества (Кузнецово, ныне Конаково)', false, 'medium'::confidence_level,
  'На дне изделия, снаружи; вместе с оттиском в массе.', 'Зелёная печатная марка Товарищества с двуглавым орлом и литерами «Т.Ф.» внизу — Тверская фабрика (бывший завод Ауэрбаха в селе Кузнецово). На посуде этого периода она сочетается с клеймом, вдавленным в массу; в музее Балакова — с тиснением «М.С. Кузнецова». Встречается на фаянсе: тарелки, сырные доски, блюда. Вариант — зелёная печатная марка с сокращением «Твер.фабр.». От тверской марки до Товарищества («Фабрики М.С. Кузнецова въ Твери») отличается словом «Т-ва» и литерами вместо названия города; от других марок Товарищества — именно литерами «Т.Ф.».', 'Литеры фабрики при слове «Товарищество» относят предмет к периоду Товарищества; «Кузнецкая крепость» описывает эту марку среди марок Товарищества и считает концом их периода 1917 г.', null, null, 'Годы прямо по этой марке даёт только «Кузнецкая крепость» (через общую датировку марок Товарищества); вторичный справочник Graff Antik также относит литеры Т.Ф. к Тверской фабрике и марки Товарищества — к 1889–1917. Надглазурная или подглазурная печать — в источниках не уточнено, поэтому тип «штамп».', 80, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-tf-1889-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова», КП 380, 112, 2574; раздел «Клейма Товарищества М.С. Кузнецова», КП 2138, 2306, 257; раздел «Клейма Товарищества М.С. Кузнецова»; вводный текст выставки', array['description', 'years', 'dating', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-tf-1889-1917'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/13328219/' order by created_at, id limit 1), 'описание предмета, рег. № 24685478', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-tf-1889-1917'), (select id from reference_sources where url = 'https://graffantik.ru/spravochnik/kuznetsov-istoriya-kleyma-produktsiya/' order by created_at, id limit 1), 'раздел «Клейма Товарищества 1889–1917»', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-tf-1889-1917'), 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 380, 112, 2574 [description, years]: «Посуда периода Товарищества, изготовленная на Тверской фабрике, имеет обычные печатные клейма зелёного цвета с орлом с обозначением «Т.Ф.» внизу в сочетании с вдавленным в тесто клеймом.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 2138, 2306, 257 [description]: «Другой вариант (на фаянсовой посуде) «Твер.фабр.» в печатном клейме зелёного цвета»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years, dating]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685478), описание предмета, рег. № 24685478 [inscription, description]: «Клеймо зеленого цвета: Т-ва М.С.Кузнецова ТФ; тиснение клейма М.С. Кузнецова»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Клейма Товарищества 1889–1917» [description, years]: «Т. Ф.
— Тверская (будущее Конаково);»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1889–1917; источники проверяющего: graffantik.ru, kuzn-krepost.ru. Ни в одном источнике нет годов именно для «Т.Ф.»: годы — это рамки Товарищества (1889–1917). Тверской завод национализирован в 1918 году (theoldstuff, раздел Konakovo).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-tf-1889-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 380, 112, 2574 [description, years]: «Посуда периода Товарищества, изготовленная на Тверской фабрике, имеет обычные печатные клейма зелёного цвета с орлом с обозначением «Т.Ф.» внизу в сочетании с вдавленным в тесто клеймом.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», КП 2138, 2306, 257 [description]: «Другой вариант (на фаянсовой посуде) «Твер.фабр.» в печатном клейме зелёного цвета»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years, dating]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685478), описание предмета, рег. № 24685478 [inscription, description]: «Клеймо зеленого цвета: Т-ва М.С.Кузнецова ТФ; тиснение клейма М.С. Кузнецова»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Клейма Товарищества 1889–1917» [description, years]: «Т. Ф.
— Тверская (будущее Конаково);»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1889–1917; источники проверяющего: graffantik.ru, kuzn-krepost.ru. Ни в одном источнике нет годов именно для «Т.Ф.»: годы — это рамки Товарищества (1889–1917). Тверской завод национализирован в 1918 году (theoldstuff, раздел Konakovo).');

-- Марка kuznetsov/t-va-ms-kuznetsova-v-rige-1889-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 't-va-ms-kuznetsova-v-rige-1889-1917', '«Т-ва М.С. Кузнецова в Риге» / «Р.Ф.»', 'Т-ва М.С. Кузнецова в Риге', null, 'T-va M.S. Kuznetsova v Rige', 'overglaze_print'::mark_type,
  array['blue']::text[], array['double_eagle']::text[], 1889, 1917, 'Рижская фабрика Товарищества', true, 'low'::confidence_level,
  'На дне изделия, снаружи.', 'Синяя печатная марка Рижской фабрики периода Товарищества: двуглавый орёл и надпись «Т-ва М.С. Кузнецова в Риге» (так в записи музея Балакова, современной орфографией). Встречается вариант с литерами «Р.Ф.» вместо названия города: музей в Детмольде прямо пишет, что надпись R.F. означает рижский филиал. TheOldStuff описывает рижскую марку как синий надглазурный двуглавый орёл. От рижской марки до Товарищества («Фабрики М.С. Кузнецова в Риге») отличается словом «Т-ва»; от прочих марок Товарищества — названием Риги или литерами «Р.Ф.».', 'Слово «Товарищество» относит предмет к периоду Товарищества (марки Товарищества музеи датируют 1889–1917 гг.). Рижская фабрика, в отличие от остальных, в 1918 г. государству не отошла (Нижнетагильский музей) и работала в Латвии и после 1917 г., поэтому верхняя граница 1917 г. для Риги условна.', null, null, 'Даты расходятся: музей в Детмольде датирует блюдце с «R.F.» 1887–1917, TheOldStuff даёт для синей рижской марки с орлом 1891–1917, общая датировка марок Товарищества («Кузнецкая крепость», Кирилло-Белозерский музей) — 1889–1917. Запись Балакова марку не датирует. Как выглядят рижские марки после 1917 г., найденные источники не описывают. При перепроверке: Оружейная палата (клеймовник Селиванова) даёт 1890–1910-е годы, справочник theoldstuff — 1891–1917.', 90, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://exponat-online.ru/exhibit/13328222/' order by created_at, id limit 1), 'описание предмета, рег. № 24685477', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://owl.museum-digital.de/object/6463' order by created_at, id limit 1), 'Beschreibung; Ereignisse: Hergestellt', array['description', 'inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://www.theoldstuff.com/en/porcelain-marks/category/69-kuznetsov-marks' order by created_at, id limit 1), 'Kuznetsov 1891 - 1917 mark', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://graffantik.ru/spravochnik/kuznetsov-istoriya-kleyma-produktsiya/' order by created_at, id limit 1), 'раздел «Клейма Товарищества 1889–1917»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://museum-nt.ru/content/science/publications/detail.php?ELEMENT_ID=9377' order by created_at, id limit 1), 'текст публикации', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова»; вводный текст выставки', array['years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917'), 'Основания фактов (конвейер контента, план 3):
— Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685477), описание предмета, рег. № 24685477 [inscription, description]: «Тарелка мелкая по краю борта синяя полоса. Клеймо синего цвета: Т-ва М.С.Кузнецова в Риге»
— Untertasse von Kuznecov, Beschreibung [description, inscription]: «Die Inschrift R.F. bedeutet Filiale in Riga»
— Untertasse von Kuznecov, Ereignisse: Hergestellt [years]: «wann 1887-1917»
— Kuznetsov marks, Kuznetsov 1891 - 1917 mark [years, description]: «Blue overglaze double-headed eagle Riga factory Kuznetsov mark.
Used in the 1891 - 1917 period.»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Клейма Товарищества 1889–1917» [description]: «Р. Ф.
— Рижская;»
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации [dating]: «Все заводы М.С. Кузнецова, кроме фабрики в Риге, отошли государству.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1890–1917; источники проверяющего: graffantik.ru, new.kreml.ru, theoldstuff.com. Музеи Московского Кремля (Н.В. Шарикова, по клеймовнику Селиванова) дают 1890–1910-е, theoldstuff — 1891–1917, ГраффАнтик — 1889–1917. Оборудование рижской фабрики эвакуировали в 1915 году (antonia.lv), поэтому фактический конец мог быть раньше 1917-го.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-v-rige-1889-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Тарелка мелкая с синей полосой (запись Госкаталога, рег. № 24685477), описание предмета, рег. № 24685477 [inscription, description]: «Тарелка мелкая по краю борта синяя полоса. Клеймо синего цвета: Т-ва М.С.Кузнецова в Риге»
— Untertasse von Kuznecov, Beschreibung [description, inscription]: «Die Inschrift R.F. bedeutet Filiale in Riga»
— Untertasse von Kuznecov, Ereignisse: Hergestellt [years]: «wann 1887-1917»
— Kuznetsov marks, Kuznetsov 1891 - 1917 mark [years, description]: «Blue overglaze double-headed eagle Riga factory Kuznetsov mark.
Used in the 1891 - 1917 period.»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Клейма Товарищества 1889–1917» [description]: «Р. Ф.
— Рижская;»
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации [dating]: «Все заводы М.С. Кузнецова, кроме фабрики в Риге, отошли государству.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова» [years]: «Окончанием периода существования марок Товарищества принято считать 1917 год.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1890–1917; источники проверяющего: graffantik.ru, new.kreml.ru, theoldstuff.com. Музеи Московского Кремля (Н.В. Шарикова, по клеймовнику Селиванова) дают 1890–1910-е, theoldstuff — 1891–1917, ГраффАнтик — 1889–1917. Оборудование рижской фабрики эвакуировали в 1915 году (antonia.lv), поэтому фактический конец мог быть раньше 1917-го.');

-- Марка kuznetsov/t-va-ms-kuznetsova-df-1889-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'kuznetsov'), 't-va-ms-kuznetsova-df-1889-1917', '«Т-ва М.С. Кузнецова Д.Ф.»', 'Т-ва М.С. Кузнецова Д.Ф.', null, 'T-va M.S. Kuznetsova D.F.', 'overglaze_print'::mark_type,
  array['blue']::text[], array['double_eagle', 'scepter']::text[], 1889, 1917, 'Товарищество М. С. Кузнецова; по большинству источников — Дмитровская фабрика (Вербилки)', true, 'low'::confidence_level,
  'На дне изделия, снаружи.', 'Синяя надглазурная печать: двуглавый орёл под императорской короной со скипетром и державой в лапах, под ним «Т-ва М.С. Кузнецова» и аббревиатура «Д.Ф.». Нижнетагильский музей и «Кузнецкая крепость» читают «Д.Ф.» как «Дмитровская фабрика» — бывший завод Гарднера в Вербилках; «Кузнецкая крепость» отмечает два варианта этой синей марки на многочисленной фарфоровой продукции фабрики. От дулёвских марок «въ Дулевѣ» отличается аббревиатурой вместо названия места и словом «Т-ва»; от общей марки Товарищества — литерами «Д.Ф.».', 'Слово «Товарищество» относит предмет к 1889–1917 гг. Если «Д.Ф.» — Дмитровская фабрика, нижняя граница — покупка завода Гарднера (1891 г. по «Кузнецкой крепости» и Нижнетагильскому музею, 1892 г. по Музеям Кремля и «Дмитровскому кремлю»). Тарелки с такой маркой в собрании «Museum Collection» датированы 1914–1916 гг.', null, 'Расшифровку «Д.Ф.» путают: «Museum Collection» относит тарелки с этой маркой к Дулёву, справочник Graff Antik прямо называет это частой путаницей и читает «Д.Ф.» как Дмитровскую фабрику. Кроме того, на Дмитровской фабрике при Кузнецове продолжали ставить марку Гарднера: «Кузнецкая крепость» датирует красную марку «Фабрик Гарднер в Москве» 1870–1890 гг. и пишет, что ею пользовались и при М. С. Кузнецове.', 'Главное расхождение — атрибуция фабрики: Дмитровская (Нижнетагильский музей, «Кузнецкая крепость», Graff Antik, галерея «Однажды») или Дулёвская («Museum Collection», тарелки 1914–1916 гг. с местом «Russia, Dulyovo»). Отсюда и нижняя граница: 1889 (Дулёво, Graff Antik даёт для марки 1889–1917) или 1891/1892 (Вербилки). При перепроверке: буквы «Д.Ф.» читают по-разному. Челябинский музей — как Дулёвскую фабрику (1889–1900), музей «Кузнецкая крепость» и ГраффАнтик — как Дмитровскую, бывшую Гарднера; во втором случае марка не старше 1891–1892 годов.', 100, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://museum-nt.ru/content/science/publications/detail.php?ELEMENT_ID=9377' order by created_at, id limit 1), 'текст публикации, чайные пары Салтановой', array['inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://kuzn-krepost.ru/collections/virtualnye-vystavki-menu.html?view=article&id=956%3Aklejma-na-farforovoj-i-fayansovoj-posude-xix-nachala-xx-vv-iz-sobraniya-muzeya-zapovednika-kuznetskaya-krepost&catid=15%3Avirt-vistavka' order by created_at, id limit 1), 'раздел «Клейма Товарищества М.С. Кузнецова», Дмитровская фабрика; раздел «Клейма фабрики Гарднера», КП 2502, 2503; раздел «Клейма фабрики Гарднера»; вводный текст выставки', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/648' order by created_at, id limit 1), 'биография изготовителя', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://dc.mus-col.com/en/collection/decorative-arts/art-glass/russian-glass-and-ceramics/10447/' order by created_at, id limit 1), 'Mark, 731/ДПИ; Place / dating, 731/ДПИ', array['inscription', 'description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://graffantik.ru/spravochnik/kuznetsov-istoriya-kleyma-produktsiya/' order by created_at, id limit 1), 'раздел «Товарищество 1889 года. Покупка Гарднера»; каталог клейм, подпись к таблице', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), (select id from reference_sources where url = 'https://teletype.in/@odnajdy/XhFlXbpTK6Q' order by created_at, id limit 1), 'раздел «Клейма по годам», вопрос 2', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917'), 'Основания фактов (конвейер контента, план 3):
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации, чайные пары Салтановой [inscription, description]: «На донце чашки и блюдца – синего цвета надглазурное клеймо Дмитровской фабрики XIX–XX вв. Оно содержит название фабрики, инициалы и фамилию владельца – «Т-во (Товарищество) М.С. Кузнецова», под ними – аббревиатура «Д.Ф.», что означает «Дмитровская фабрика»»
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации, чайные пары Салтановой [description]: «изображение двуглавого орла, увенчанного императорской короной, в лапах которого императорские регалии: скипетр и держава.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», Дмитровская фабрика [description]: «Многочисленная фарфоровая продукция Дмитровской фабрики в коллекции музея отмечена двумя вариантами синей печатной марки Товарищества с обозначением «Д.Ф.»»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики Гарднера», КП 2502, 2503 [description]: «Клеймо надглазурное печатное, красного цвета «Фабрик Гарднер в Москве» с изображением двуглавого орла и Георгия Победоносца. Датируется 1870-1890 гг., использовалось также при М.С. Кузнецове, который купил предприятие вместе с маркой.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики Гарднера» [years]: «В 1891 г. находившееся в кризисе предприятие купил М.С.Кузнецов.»
— Фарфоровый завод Гарднера (страница автора/изготовителя), биография изготовителя [years]: «Последняя владелица – Елизавета Николаевна Гарднер продала в 1892 году завод М.С. Кузнецову»
— Set of three plates with the images of Russian Bogatyrs (Vityaz), 731/ДПИ, Mark, 731/ДПИ [inscription, description, dating]: «Mark: overglaze, blue, print: double-headed eagle, the signature below: "T-va /M.S. KUZNETSOVA /D.F."»
— Set of three plates with the images of Russian Bogatyrs (Vityaz), 731/ДПИ, Place / dating, 731/ДПИ [dating]: «Russia, Dulyovo»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Товарищество 1889 года. Покупка Гарднера» [description]: «на марке Товарищества — Дмитровская фабрика (Вербилки), а не «Дулёвская»: дулёвские вещи чаще несут «въ Дулевѣ» или овал фабрики без этой литеры.»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., каталог клейм, подпись к таблице [years]: «1889–1917
Т-ва М. С. Кузнецова Д. Ф.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 2 [description]: «под «Д.Ф.» подразумевается Дмитровская фабрика в Вербилках.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1892–1917; источники проверяющего: chelmuseum.ru, graffantik.ru, kuzn-krepost.ru. Главное расхождение — какую фабрику означает «Д.Ф.». Челябинский музей (ГИМ ЮУ) считает её Дулёвской и датирует 1889–1900. Музей «Кузнецкая крепость» и ГраффАнтик считают её Дмитровской (бывший Гарднер). Если «Д.Ф.» — Дмитровская, марка не может быть старше покупки Вербилок: 1891 год у «Кузнецкой крепости» и Кремля, 1892 у ГраффАнтик и Кирилло-Белозерского музея. Кирилло-Белозерский музей датирует пару «по клейму» Дмитровской фабрики 1892–1917. Я взял 1892–1917.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'kuznetsov') and slug = 't-va-ms-kuznetsova-df-1889-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации, чайные пары Салтановой [inscription, description]: «На донце чашки и блюдца – синего цвета надглазурное клеймо Дмитровской фабрики XIX–XX вв. Оно содержит название фабрики, инициалы и фамилию владельца – «Т-во (Товарищество) М.С. Кузнецова», под ними – аббревиатура «Д.Ф.», что означает «Дмитровская фабрика»»
— Фарфор и мрамор: новые пазлы музейной коллекции, текст публикации, чайные пары Салтановой [description]: «изображение двуглавого орла, увенчанного императорской короной, в лапах которого императорские регалии: скипетр и держава.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма Товарищества М.С. Кузнецова», Дмитровская фабрика [description]: «Многочисленная фарфоровая продукция Дмитровской фабрики в коллекции музея отмечена двумя вариантами синей печатной марки Товарищества с обозначением «Д.Ф.»»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики Гарднера», КП 2502, 2503 [description]: «Клеймо надглазурное печатное, красного цвета «Фабрик Гарднер в Москве» с изображением двуглавого орла и Георгия Победоносца. Датируется 1870-1890 гг., использовалось также при М.С. Кузнецове, который купил предприятие вместе с маркой.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), раздел «Клейма фабрики Гарднера» [years]: «В 1891 г. находившееся в кризисе предприятие купил М.С.Кузнецов.»
— Фарфоровый завод Гарднера (страница автора/изготовителя), биография изготовителя [years]: «Последняя владелица – Елизавета Николаевна Гарднер продала в 1892 году завод М.С. Кузнецову»
— Set of three plates with the images of Russian Bogatyrs (Vityaz), 731/ДПИ, Mark, 731/ДПИ [inscription, description, dating]: «Mark: overglaze, blue, print: double-headed eagle, the signature below: "T-va /M.S. KUZNETSOVA /D.F."»
— Set of three plates with the images of Russian Bogatyrs (Vityaz), 731/ДПИ, Place / dating, 731/ДПИ [dating]: «Russia, Dulyovo»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., раздел «Товарищество 1889 года. Покупка Гарднера» [description]: «на марке Товарищества — Дмитровская фабрика (Вербилки), а не «Дулёвская»: дулёвские вещи чаще несут «въ Дулевѣ» или овал фабрики без этой литеры.»
— Фарфор Кузнецова (Товарищество М. С. Кузнецова) с 1832: История. Клейма. Продукция., каталог клейм, подпись к таблице [years]: «1889–1917
Т-ва М. С. Кузнецова Д. Ф.»
— Царский фарфор или советское повторение? Читаем марки Кузнецовых, раздел «Клейма по годам», вопрос 2 [description]: «под «Д.Ф.» подразумевается Дмитровская фабрика в Вербилках.»
— Клейма на фарфоровой и фаянсовой посуде XIX – начала XX вв. из собрания музея-заповедника «Кузнецкая крепость» (виртуальная выставка), вводный текст выставки [placement]: «Заводские клейма на фарфоре и фаянсе располагаются на дне изделия снаружи. Встречаются как надглазурные марки, так и подглазурные, а также выдавленные в тесте по сырой глине.»

Проверка: Независимая проверка годов (2026-12-08): 1892–1917; источники проверяющего: chelmuseum.ru, graffantik.ru, kuzn-krepost.ru. Главное расхождение — какую фабрику означает «Д.Ф.». Челябинский музей (ГИМ ЮУ) считает её Дулёвской и датирует 1889–1900. Музей «Кузнецкая крепость» и ГраффАнтик считают её Дмитровской (бывший Гарднер). Если «Д.Ф.» — Дмитровская, марка не может быть старше покупки Вербилок: 1891 год у «Кузнецкой крепости» и Кремля, 1892 у ГраффАнтик и Кирилло-Белозерского музея. Кирилло-Белозерский музей датирует пару «по клейму» Дмитровской фабрики 1892–1917. Я взял 1892–1917.');

-- ==== marks/ru/lfz.json

-- Фабрика lfz

insert into makers (slug, name_ru, kind, name_original, country_code, city, active_from, active_to, show_in_store)
values ('lfz', 'Императорский фарфоровый завод', 'factory'::maker_kind, 'Невская порцелиновая мануфактура', 'RU', 'Санкт-Петербург', 1744, null, false)
on conflict (slug) do nothing;

update makers set name_original = coalesce(name_original, 'Невская порцелиновая мануфактура'), country_code = coalesce(country_code, 'RU'), city = coalesce(city, 'Санкт-Петербург'), active_from = coalesce(active_from, 1744) where slug = 'lfz';

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История завода', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/istoriya_zavoda', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Музей завода', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/muzey', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/muzey');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Клейма русского фарфора: от императорской мануфактуры до Гжели', null, null, 'Императорский фарфоровый завод (раздел «Статьи о фарфоре»)', 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Императорский фарфоровый завод — историческая справка в коллекции онлайн', null, null, 'Музеи Московского Кремля', 'https://collectiononline.kreml.ru/entity/AVTOR/645', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/645');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dmitry Vinogradov: The Man who Invented Russian Porcelain (выставка 5.12.2020–4.04.2021)', null, 2020, 'Государственный Эрмитаж (Google Arts & Culture)', 'https://artsandculture.google.com/event/g11n0wkm2j6', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://artsandculture.google.com/event/g11n0wkm2j6');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup — Part of Alexandra Pavlovna''s table set, inv. 24152, 1796–1800', null, null, 'Музей прикладного искусства (Iparművészeti Múzeum), Будапешт', 'https://collections.imm.hu/pdfexport/12671-cup', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.imm.hu/pdfexport/12671-cup');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate from the Russian Imperial yacht ''Standart'', ZBA0810', null, null, 'Royal Museums Greenwich (National Maritime Museum)', 'https://www.rmg.co.uk/collections/objects/rmgc-object-204656', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.rmg.co.uk/collections/objects/rmgc-object-204656');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate from the Russian Imperial yacht ''Standart'', ZBA0809', null, null, 'Royal Museums Greenwich (National Maritime Museum)', 'https://www.rmg.co.uk/collections/objects/rmgc-object-204655', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.rmg.co.uk/collections/objects/rmgc-object-204655');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Фарфор ЛФЗ (ИФЗ, ГФЗ) с 1744: История. Клейма. Продукция.', null, null, 'Graff Antik (антикварная галерея)', 'https://graffantik.ru/spravochnik/lfz-istoriya-kleyma-produktsiya/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://graffantik.ru/spravochnik/lfz-istoriya-kleyma-produktsiya/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Red LFZ made in USSR (Lomonosov marks)', null, null, 'theoldstuff.com', 'https://theoldstuff.com/en/porcelain-marks/123-porcelain-and-pottery-marks/4-lomonosov-marks/4-red-lfz-made-in-ussr', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/123-porcelain-and-pottery-marks/4-lomonosov-marks/4-red-lfz-made-in-ussr');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Oval platter from Her Majesty''s Own Service (25.222), 1741-1761', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.222', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.222');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Soup plate from Her Majesty''s Own Service (25.224), ca. 1759', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.224', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.224');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Dessert plate with chinoiserie (25.229), 1760-1762', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.229', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.229');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Cup (25.230.1), ca. 1750-1760', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.230.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.230.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate from the Orlov Service (25.231.1), 1762-1765', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.231.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.231.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Bread and salt dish (25.252), 1787', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.252', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.252');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Oval dish from the Dowry Service for Grand Duchess Maria Pavlovna (25.243), c. 1796', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.243', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.243');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Monteith from the Cabinet Service (25.273), 1796-99', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.273', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.273');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Saucer (25.259), 1796-1801', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.259', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.259');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Platter from the Dowry Service for Grand Duchess Maria Pavlovna (25.270.1), 1799-1804', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.270.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.270.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Monteith from the Dowry Service for Grand Duchess Maria Pavlovna (25.278), c. 1801', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.278', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.278');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Tray from a tea and coffee service (25.283.1), 1801-1815', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.283.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.283.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Cup (25.279.1), 1801-1825', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.279.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.279.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Seated huntsman (25.337), 1825-1855', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.337', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.337');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate from the Kremlin Service (25.313), 1837-1855', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.313', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.313');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Military plate (25.327), 1834', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.327', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.327');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Vase with pigeons (25.322.1), c. 1835', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.322.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.322.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Urn shaped vase (25.323.1), 1825-1855', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.323.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.323.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate from the Derzhava Service (25.342), 1871-1873', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.342', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.342');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Soup plate (25.357.1), 1855-1881', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.357.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.357.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Soup plate (25.376.1), mid 19th c.', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.376.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.376.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate from the Grand Duke Alexander Nikolaevich banquet and dessert service (25.298), 1889', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.298', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.298');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate (25.377.1), 1889', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.377.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.377.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Oyster dish from the Farm Palace Service (25.347.1), 1892', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.347.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.347.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Dinner plate from the Raphael Service (25.378.1), 1891', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.378.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.378.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Cup from the Raphael Service (25.379.1), 1894', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.379.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.379.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Soup plate from the service for the Imperial yacht Alexandria (25.293.1), 1898', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.293.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.293.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate from the service for the Imperial yacht Alexandria (25.292.1), 1907', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.292.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.292.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Yakut (Sakha) woman (25.399), 1911', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.399', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.399');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Yakut woman (25.400), 1907-1917', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.400', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.400');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Plate with The Accordion Player (25.405), 1891-1925', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.405', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.405');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Vase (25.408), 1957-1965', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.408', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.408');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Cup (25.414.1), 1968-1971', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.414.1', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.414.1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Hillwood Estate, Museum & Gardens: Portrait of Mikhail Lomonosov (25.409), 1969', null, null, 'Hillwood Estate, Museum & Gardens (Washington, D.C.)', 'https://hillwoodmuseum.org/collection/item/25.409', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.409');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate, C.394-1926, ca. 1770', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O278491/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278491/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Teapot and cover, 1780-1790', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O334112/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O334112/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate, C.1623-1919, 1816-1820', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O278490/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278490/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Cup, cover and saucer, C.51 to B-1933, 1801-1825', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O308288/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O308288/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Dinner plate, Kremlin service, C.9-2009, 1837-1847', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O251534/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O251534/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Cup and saucer, 3536&A-1853, 1825-1855', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O334109/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O334109/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Figure of a Russian woman, C.598-1920, 1894-1914', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O341239/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O341239/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate ''The Bellringer'', C.250-1991, 1920-1921', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O278751/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278751/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate, C.96-1987, ca. 1921', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O143463/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O143463/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate, C.97-1987, ca. 1920', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O143703/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O143703/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Plate ''The City of Moscow'', C.58-1978, ca. 1917', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O142745/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O142745/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Figure ''Yakut girl with a fish'', C.303-1993, 1950-60', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O333389/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O333389/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Figure ''Yakut girl with a flower'', C.304-1993, 1950-60', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O333387/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O333387/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Victoria and Albert Museum: Teapot and cover, C.28:1, 2-2001, 2001', null, null, 'Victoria and Albert Museum (London)', 'https://collections.vam.ac.uk/item/O60681/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O60681/');

insert into maker_reference_texts (maker_id, body_ru) select (select id from makers where slug = 'lfz'), '## Основание
Фарфоровое производство в России начато в 1744 году: русский посланник Николай Корф заключил договор с Христофором Конрадом Гунгером о создании мануфактуры в Петербурге. Мануфактура, основанная императрицей Елизаветой Петровной, называлась Невской порцелиновой мануфактурой. Изобретателем русского фарфора сайт завода называет Дмитрия Ивановича Виноградова, родившегося в 1720 году в Суздале. Знаком фарфора елизаветинского времени, по данным Эрмитажа, стал двуглавый орёл — герб империи (см. марку «Двуглавый орёл (елизаветинское время)»).

## Императорский завод
С 1765 года мануфактура стала называться Императорским фарфоровым заводом. С царствования Екатерины II изделия маркировали вензелем правящего монарха; в музейных собраниях такие вензели прослеживаются вплоть до Николая II, и смена вензеля вместе с царём — главный ориентир при датировке дореволюционного фарфора завода. В 1844 году, к столетию завода, по распоряжению Николая I был основан заводской музей.

## Советский период
После революции завод перешёл в ведение государства: Музеи Московского Кремля указывают для 1917–1925 годов название «Государственный фарфоровый завод», а сайт самого завода датирует национализацию 1918 годом. В 1925–1936 годах предприятие называлось Государственным фарфоровым заводом имени Ломоносова, в 1936–1992 годах — Ленинградским фарфоровым заводом имени Ломоносова (ЛФЗ). В начале 1920-х годов художники расписывали новыми, в том числе агитационными, сюжетами белые изделия, оставшиеся от императорского времени: на обороте таких предметов рядом с советской маркой видна подглазурная марка царствования, иногда закрашенная.

## После 1991 года
В 2005 году по решению акционеров заводу вернули историческое название — Императорский фарфоровый завод. Нынешняя марка завода воспроизводит двуглавого орла елизаветинского времени. Историческое собрание заводского музея с февраля 2001 года находится в управлении Государственного Эрмитажа.'
where (select id from makers where slug = 'lfz') is not null on conflict (maker_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda' order by created_at, id limit 1), 'разделы «1744 - 1762», «1762-1801», «1920-1940»', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/645' order by created_at, id limit 1), 'историческая справка', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://artsandculture.google.com/event/g11n0wkm2j6' order by created_at, id limit 1), 'текст выставки', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/muzey' order by created_at, id limit 1), 'страница музея', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278751/' order by created_at, id limit 1), 'Brief description', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

insert into maker_sources (maker_id, source_id, locator, supports)
select (select id from makers where slug = 'lfz'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.405' order by created_at, id limit 1), 'Signature marks', array['history']::text[]
on conflict (maker_id, source_id) do nothing;

-- Марка lfz/dvuglavyy-orel-1750-1765

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'dvuglavyy-orel-1750-1765', 'Двуглавый орёл (елизаветинское время)', null, null, null, 'handwritten'::mark_type,
  array['black', 'gold']::text[], array['double_eagle']::text[], 1750, 1765, 'царствование Елизаветы Петровны и первые годы Екатерины II', true, 'medium'::confidence_level,
  'На дне или обороте предмета. В описаниях Хилвуда — орёл чёрной надглазурной краской, иногда с золотом, золотом надглазурно или оттиском в массе; рядом бывают номера и оттиснутый знак «кружок со стрелкой».', 'Изображение двуглавого орла — государственного герба — без букв и вензеля. Эрмитаж называет его знаком, выбранным для фарфора елизаветинского времени. На предметах из собрания Хилвуда орёл встречается в нескольких исполнениях: написан чёрной краской поверх глазури (Собственный Её Величества сервиз), чёрным с золотом (Орловский сервиз), золотом поверх глазури (тарелка с шинуазри 1760–1762) или вдавлен в массу (чашка около 1750–1760). Главное отличие от последующих марок завода — отсутствие монограммы и короны над буквой: вензель правящего монарха появился позже. На дореволюционных предметах из дворцовых собраний рядом с маркой встречаются красные инвентарные пометки — это не заводской знак.', 'Орёл без вензеля указывает на ранний период завода. Самые поздние примеры в найденных музейных описаниях — предметы Орловского сервиза, датированные Хилвудом 1762–1765 годами, то есть орёл ещё ставился в первые годы Екатерины II. Точнее этой марки предмет не датировать: нужны форма, живопись и история предмета.', null, 'По данным Эрмитажа, нынешняя марка Императорского фарфорового завода воспроизводит елизаветинского двуглавого орла (см. марку «Двуглавый орёл ИФЗ»). Сам по себе орёл не доказывает XVIII век — сверяйте исполнение, сопровождающие надписи и предмет.', 'Границы 1750–1765 взяты по датировкам предметов в описаниях Хилвуда (самый ранний — около 1750–1760, самый поздний — 1762–1765); Эрмитаж связывает марку с фарфором Елизаветы без точных лет. Сайт завода (статья «Клейма русского фарфора») приписывает елизаветинскому времени вензель «ЕП» и буквы «С.П.Б.» синим или красным под глазурью; музейного подтверждения этому не найдено. При перепроверке: сайт завода связывает орла с Екатериной II, а для Елизаветы называет вензель «ЕП»; предметы Хилвуда около 1750–1765 годов при этом несут орла.', 10, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://artsandculture.google.com/event/g11n0wkm2j6' order by created_at, id limit 1), 'текст выставки', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.222' order by created_at, id limit 1), 'Signature marks; Date made 1741-1761', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.224' order by created_at, id limit 1), 'Signature marks; Date made ca. 1759', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.229' order by created_at, id limit 1), 'Signature marks; Date made 1760-1762', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.230.1' order by created_at, id limit 1), 'Signature marks; Date made ca. 1750-1760', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.231.1' order by created_at, id limit 1), 'Signature marks; Date made 1762-1765', array['years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765'), 'Основания фактов (конвейер контента, план 3):
— Dmitry Vinogradov: The Man who Invented Russian Porcelain (выставка 5.12.2020–4.04.2021), текст выставки [description, years]: «The mark selected for Elizabeth''s porcelain was the double-headed eagle, emblem of the Russian Empire»
— Hillwood Estate, Museum & Gardens: Oval platter from Her Majesty''s Own Service (25.222), 1741-1761, Signature marks; Date made 1741-1761 [description, years, placement]: «MARK   black double headed eagle and, in red: 2.4. 23ii. standing for Gofmarshalskaya Chasti, pre-Revolutionary Hermitage marks.»
— Hillwood Estate, Museum & Gardens: Soup plate from Her Majesty''s Own Service (25.224), ca. 1759, Signature marks; Date made ca. 1759 [description, placement]: «On the bottom with the double-headed eagle and the number 10 both in black overglaze.  Also with the circle and arrow impressed.»
— Hillwood Estate, Museum & Gardens: Dessert plate with chinoiserie (25.229), 1760-1762, Signature marks; Date made 1760-1762 [description]: «Underneath with the double-headed imperial Russian eagle in gold overglaze.  Circle and arrow impressed.»
— Hillwood Estate, Museum & Gardens: Cup (25.230.1), ca. 1750-1760, Signature marks; Date made ca. 1750-1760 [description, years]: «marked with the impressed double-headed Russian imperial eagle as used under Elizabeth Iand  the number "1:" in gold.»
— Hillwood Estate, Museum & Gardens: Plate from the Orlov Service (25.231.1), 1762-1765, Signature marks; Date made 1762-1765 [years, dating]: «marked with the double-headed eagle in black and gold.»

Проверка: Независимая проверка годов (2026-12-08): 1750–1765; источники проверяющего: hillwoodmuseum.org. Датировка только по музейным предметам Hillwood, сводной таблицы с годами орла не нашёл. Чёрно-золотой орёл стоит на предметах 1760 и 1762–1765 годов, то есть его ставили и в первые годы Екатерины II. ipm.ru («Клейма русского фарфора») пишет иначе: при Елизавете клеймили вензелем «ЕП», а орла относит к Екатерине II. ГраффАнтик говорит о личных знаках Виноградова. Нижняя граница (1750) — приблизительная, «ок. 1750–1760».'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-1750-1765') and note = 'Основания фактов (конвейер контента, план 3):
— Dmitry Vinogradov: The Man who Invented Russian Porcelain (выставка 5.12.2020–4.04.2021), текст выставки [description, years]: «The mark selected for Elizabeth''s porcelain was the double-headed eagle, emblem of the Russian Empire»
— Hillwood Estate, Museum & Gardens: Oval platter from Her Majesty''s Own Service (25.222), 1741-1761, Signature marks; Date made 1741-1761 [description, years, placement]: «MARK   black double headed eagle and, in red: 2.4. 23ii. standing for Gofmarshalskaya Chasti, pre-Revolutionary Hermitage marks.»
— Hillwood Estate, Museum & Gardens: Soup plate from Her Majesty''s Own Service (25.224), ca. 1759, Signature marks; Date made ca. 1759 [description, placement]: «On the bottom with the double-headed eagle and the number 10 both in black overglaze.  Also with the circle and arrow impressed.»
— Hillwood Estate, Museum & Gardens: Dessert plate with chinoiserie (25.229), 1760-1762, Signature marks; Date made 1760-1762 [description]: «Underneath with the double-headed imperial Russian eagle in gold overglaze.  Circle and arrow impressed.»
— Hillwood Estate, Museum & Gardens: Cup (25.230.1), ca. 1750-1760, Signature marks; Date made ca. 1750-1760 [description, years]: «marked with the impressed double-headed Russian imperial eagle as used under Elizabeth Iand  the number "1:" in gold.»
— Hillwood Estate, Museum & Gardens: Plate from the Orlov Service (25.231.1), 1762-1765, Signature marks; Date made 1762-1765 [years, dating]: «marked with the double-headed eagle in black and gold.»

Проверка: Независимая проверка годов (2026-12-08): 1750–1765; источники проверяющего: hillwoodmuseum.org. Датировка только по музейным предметам Hillwood, сводной таблицы с годами орла не нашёл. Чёрно-золотой орёл стоит на предметах 1760 и 1762–1765 годов, то есть его ставили и в первые годы Екатерины II. ipm.ru («Клейма русского фарфора») пишет иначе: при Елизавете клеймили вензелем «ЕП», а орла относит к Екатерине II. ГраффАнтик говорит о личных знаках Виноградова. Нижняя граница (1750) — приблизительная, «ок. 1750–1760».');

-- Марка lfz/venzel-ekateriny-ii-1762-1796

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-ekateriny-ii-1762-1796', 'Вензель Екатерины II «Е II»', 'Е II', null, 'E II', 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram']::text[], 1762, 1796, 'царствование Екатерины II', false, 'medium'::confidence_level,
  'На дне или обороте предмета, синим под глазурью. Рядом могут быть оттиснутые в массе цифры и буквы, золотая звезда, точка или красные надглазурные пометки.', 'Кириллическая буква «Е» с римской цифрой II — вензель Екатерины II, нанесённый синим кобальтом под глазурь. V&A и Хилвуд описывают его на предметах 1770–1790-х годов: на тарелке повседневного императорского сервиза, на блюде для хлеба-соли с гербом Тулы (1787, с точкой), на чайнике с золотой звездой. По V&A, золотая звезда рядом с вензелем встречается на престижных заказах. В описаниях обоих музеев над вензелем Екатерины корона не упоминается, тогда как у вензеля Павла I корона указывается постоянно — это удобное отличие двух соседних марок. Цветные надглазурные буквы рядом с вензелем к заводской марке не относятся.', 'Вензель «Е II» указывает на изготовление в царствование Екатерины II (1762–1796). Сервизы, которые делались на стыке царствований, могут нести разные вензели: в Хилвуде одно блюдо приданого сервиза великой княжны Марии Павловны (около 1796) помечено вензелем Екатерины, другие предметы того же сервиза — вензелями Павла I и Александра I.', null, null, 'Статья на сайте завода («Клейма русского фарфора») добавляет к марке этого времени двуглавого орла и надпись «Императорский фарфоровый завод», а антикварный справочник graffantik.ru — корону над вензелем и золотой надглазурный вариант; музейные описания V&A и Хилвуда этого не подтверждают. По Хилвуду, предметы Орловского сервиза 1762–1765 годов ещё помечены орлом, так что в первые годы царствования марки пересекаются. При перепроверке: сайт завода относит начало маркировки вензелем к 1765 году, а предметы Хилвуда 1762–1765 годов несут ещё орла — вероятнее, вензель ставили с 1765 года.', 20, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278491/' order by created_at, id limit 1), 'Marks and inscriptions; dated ca. 1770 (1765–1774)', array['years', 'inscription', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O334112/' order by created_at, id limit 1), 'Marks and inscriptions; Marks and inscriptions, примечание к марке', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.252' order by created_at, id limit 1), 'Signature marks; Date made 1787', array['description', 'placement', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.243' order by created_at, id limit 1), 'Signature marks; Date made c. 1796', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), (select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda' order by created_at, id limit 1), 'раздел «1762-1801»', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796'), 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.394-1926, ca. 1770, Marks and inscriptions; dated ca. 1770 (1765–1774) [years, inscription, description]: «In underglaze blue. E II is for Catherine the Great of Russia (1762-96).»
— Victoria and Albert Museum: Teapot and cover, 1780-1790, Marks and inscriptions; Marks and inscriptions, примечание к марке [description, years]: «''E II'' [in underglaze blue] and a star [in gold] … Period of Catherine the Great of Russia (1762-96). The star is found on prestige orders.»
— Hillwood Estate, Museum & Gardens: Bread and salt dish (25.252), 1787, Signature marks; Date made 1787 [description, placement, years]: «back: E II for Catherine II with a dot in underglaze blue (for the Imperial Porcelain Factory); impressed 4 and I near foot»
— Hillwood Estate, Museum & Gardens: Oval dish from the Dowry Service for Grand Duchess Maria Pavlovna (25.243), c. 1796, Signature marks; Date made c. 1796 [dating]: «MARK:  Cipher of Catherine II  [Underside]»
— История завода, раздел «1762-1801» [dating]: «С этого момента все изделия завода маркировались вензелем правящего монарха.»

Проверка: Независимая проверка годов (2026-12-08): 1765–1796; источники проверяющего: collections.vam.ac.uk, hillwoodmuseum.org, ipm.ru. Царствование — 1762–1796, но завод (ipm.ru) относит начало маркировки вензелем к 1765 году. Музейные предметы Hillwood 1762–1765 годов несут ещё орла, а не «Е II». Поэтому нижняя граница 1765, а не 1762. Верхняя граница — смерть Екатерины II (1796).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-ekateriny-ii-1762-1796') and note = 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.394-1926, ca. 1770, Marks and inscriptions; dated ca. 1770 (1765–1774) [years, inscription, description]: «In underglaze blue. E II is for Catherine the Great of Russia (1762-96).»
— Victoria and Albert Museum: Teapot and cover, 1780-1790, Marks and inscriptions; Marks and inscriptions, примечание к марке [description, years]: «''E II'' [in underglaze blue] and a star [in gold] … Period of Catherine the Great of Russia (1762-96). The star is found on prestige orders.»
— Hillwood Estate, Museum & Gardens: Bread and salt dish (25.252), 1787, Signature marks; Date made 1787 [description, placement, years]: «back: E II for Catherine II with a dot in underglaze blue (for the Imperial Porcelain Factory); impressed 4 and I near foot»
— Hillwood Estate, Museum & Gardens: Oval dish from the Dowry Service for Grand Duchess Maria Pavlovna (25.243), c. 1796, Signature marks; Date made c. 1796 [dating]: «MARK:  Cipher of Catherine II  [Underside]»
— История завода, раздел «1762-1801» [dating]: «С этого момента все изделия завода маркировались вензелем правящего монарха.»

Проверка: Независимая проверка годов (2026-12-08): 1765–1796; источники проверяющего: collections.vam.ac.uk, hillwoodmuseum.org, ipm.ru. Царствование — 1762–1796, но завод (ipm.ru) относит начало маркировки вензелем к 1765 году. Музейные предметы Hillwood 1762–1765 годов несут ещё орла, а не «Е II». Поэтому нижняя граница 1765, а не 1762. Верхняя граница — смерть Екатерины II (1796).');

-- Марка lfz/venzel-pavla-i-1796-1801

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-pavla-i-1796-1801', 'Вензель Павла I «П» под короной', 'П', null, 'P', 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram', 'crown']::text[], 1796, 1801, 'царствование Павла I', false, 'high'::confidence_level,
  'В центре дна или оборота, синим под глазурью; рядом встречаются цифры и подписи видов (на кабинетных и приданых сервизах — названия пейзажей по-французски чёрной краской).', 'Кириллическая буква «П» под императорской короной, написанная синим под глазурью. Будапештский музей прикладного искусства описывает её как коронованную марку петербургского завода, образующую инициал Павла I; Хилвуд — как вензель Павла I под императорской короной на предметах Кабинетного сервиза и сервиза приданого великой княжны Марии Павловны. От вензеля Екатерины II марку отличает другая буква и корона над ней, от вензеля Александра I — буква «А». Хилвуд встречает её и на сервизах, выполнявшихся на стыке царствований.', 'Вензель «П» под короной относит изготовление к 1796–1801 годам. Хилвуд датирует часть сервизов с этой маркой шире (например, 1799–1804 для приданого сервиза): заказ мог выполняться и после смены царствования, но вензель указывает время изготовления белья или росписи при Павле.', null, null, 'Хилвуд описывает тарелку Яхтенного сервиза 1794–1801 с вензелем Павла как возможную замену, сделанную при Павле I.', 30, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801'), (select id from reference_sources where url = 'https://collections.imm.hu/pdfexport/12671-cup' order by created_at, id limit 1), 'описание предмета, инв. 24152; Date of production 1796-1800', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.273' order by created_at, id limit 1), 'Signature marks; Date made 1796-99', array['description', 'placement', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.259' order by created_at, id limit 1), 'Signature marks; Date made 1796-1801', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.270.1' order by created_at, id limit 1), 'Signature marks; Date made 1799-1804', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801'), 'Основания фактов (конвейер контента, план 3):
— Cup — Part of Alexandra Pavlovna''s table set, inv. 24152, 1796–1800, описание предмета, инв. 24152; Date of production 1796-1800 [description, years, placement]: «Marked on the bottom, in blue under the glaze, with the crowned marking of the Petersburg factory, forming the initials of Czar Paul I.»
— Hillwood Estate, Museum & Gardens: Monteith from the Cabinet Service (25.273), 1796-99, Signature marks; Date made 1796-99 [description, placement, years]: «[cipher of Paul I]   Painted on center of underside in blue underglaze.»
— Hillwood Estate, Museum & Gardens: Saucer (25.259), 1796-1801, Signature marks; Date made 1796-1801 [description, years]: «Monogram of Paul I surmounted by the Imperial crown  [Underneath]»
— Hillwood Estate, Museum & Gardens: Platter from the Dowry Service for Grand Duchess Maria Pavlovna (25.270.1), 1799-1804, Signature marks; Date made 1799-1804 [dating]: «Crowned cipher of Paul I  [Underside]»

Проверка: Независимая проверка годов (2026-12-08): 1796–1801; источники проверяющего: graffantik.ru, hillwoodmuseum.org. Годы — по царствованию. В музейной записи цвет марки не указан, а подглазурную синюю марку «П» под короной описывают только аукционы (Christie''s) — их я не открывал.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-pavla-i-1796-1801') and note = 'Основания фактов (конвейер контента, план 3):
— Cup — Part of Alexandra Pavlovna''s table set, inv. 24152, 1796–1800, описание предмета, инв. 24152; Date of production 1796-1800 [description, years, placement]: «Marked on the bottom, in blue under the glaze, with the crowned marking of the Petersburg factory, forming the initials of Czar Paul I.»
— Hillwood Estate, Museum & Gardens: Monteith from the Cabinet Service (25.273), 1796-99, Signature marks; Date made 1796-99 [description, placement, years]: «[cipher of Paul I]   Painted on center of underside in blue underglaze.»
— Hillwood Estate, Museum & Gardens: Saucer (25.259), 1796-1801, Signature marks; Date made 1796-1801 [description, years]: «Monogram of Paul I surmounted by the Imperial crown  [Underneath]»
— Hillwood Estate, Museum & Gardens: Platter from the Dowry Service for Grand Duchess Maria Pavlovna (25.270.1), 1799-1804, Signature marks; Date made 1799-1804 [dating]: «Crowned cipher of Paul I  [Underside]»

Проверка: Независимая проверка годов (2026-12-08): 1796–1801; источники проверяющего: graffantik.ru, hillwoodmuseum.org. Годы — по царствованию. В музейной записи цвет марки не указан, а подглазурную синюю марку «П» под короной описывают только аукционы (Christie''s) — их я не открывал.');

-- Марка lfz/venzel-aleksandra-i-1801-1825

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-aleksandra-i-1801-1825', 'Вензель Александра I «А» под короной', 'А', null, 'A', 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram', 'crown']::text[], 1801, 1825, 'царствование Александра I', false, 'high'::confidence_level,
  'На дне или обороте, синим под глазурью; рядом бывают оттиснутые в массе цифры и буквы и надписи видов чёрной краской.', 'Кириллическая буква «А» под императорской короной, синим под глазурью. В описаниях V&A встречаются оба варианта — одна буква «А» под короной (тарелка 1816–1820 из сервиза, подаренного Александром I сестре Екатерине, королеве Вюртембергской) и «А» с римской I под короной (чашка с крышкой 1801–1825); Хилвуд описывает «A I» синим под глазурью на подносе 1801–1815 и «А» под короной на чашке. В отличие от вензелей Александра II и Александра III, которые в музейных описаниях зелёные и с цифрой II или III, вензель Александра I синий.', 'Синяя подглазурная «А» под короной — 1801–1825 годы. Если рядом с буквой нет цифры, сверяйте цвет: синий указывает на Александра I, зелёный — на более поздние царствования.', null, 'Буква «А» под короной есть и в вензелях Александра II и Александра III; по музейным описаниям их отличают цифра (II, III) и зелёный цвет.', null, 40, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278490/' order by created_at, id limit 1), 'Marks and inscriptions: «''A'' under a crown», примечание; dated 1816-1820', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O308288/' order by created_at, id limit 1), 'Marks and inscriptions: «''A / I'' surmounted by a crown», примечание; dated 1801-1825', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.283.1' order by created_at, id limit 1), 'Signature marks; Date made 1801-1815', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.279.1' order by created_at, id limit 1), 'Signature marks; Date made 1801-1825', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.278' order by created_at, id limit 1), 'Signature marks; Date made c. 1801', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825'), 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.1623-1919, 1816-1820, Marks and inscriptions: «''A'' under a crown», примечание; dated 1816-1820 [description, years]: «In underglaze blue, for Emperor Alexander I of Russia»
— Victoria and Albert Museum: Cup, cover and saucer, C.51 to B-1933, 1801-1825, Marks and inscriptions: «''A / I'' surmounted by a crown», примечание; dated 1801-1825 [description, years]: «Mark for Alexander I (1801-25)»
— Hillwood Estate, Museum & Gardens: Tray from a tea and coffee service (25.283.1), 1801-1815, Signature marks; Date made 1801-1815 [description, placement]: «A I in underglaze blue, 1, Co, and x impressed»
— Hillwood Estate, Museum & Gardens: Cup (25.279.1), 1801-1825, Signature marks; Date made 1801-1825 [description, years]: «under: A surmounted by Imperial crown»
— Hillwood Estate, Museum & Gardens: Monteith from the Dowry Service for Grand Duchess Maria Pavlovna (25.278), c. 1801, Signature marks; Date made c. 1801 [dating]: «MARK   cipher of Alexander I»

Проверка: Независимая проверка годов (2026-12-08): 1801–1825; источники проверяющего: collections.vam.ac.uk, hillwoodmuseum.org. Расхождений нет. ГраффАнтик даёт те же 1801–1825.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-i-1801-1825') and note = 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.1623-1919, 1816-1820, Marks and inscriptions: «''A'' under a crown», примечание; dated 1816-1820 [description, years]: «In underglaze blue, for Emperor Alexander I of Russia»
— Victoria and Albert Museum: Cup, cover and saucer, C.51 to B-1933, 1801-1825, Marks and inscriptions: «''A / I'' surmounted by a crown», примечание; dated 1801-1825 [description, years]: «Mark for Alexander I (1801-25)»
— Hillwood Estate, Museum & Gardens: Tray from a tea and coffee service (25.283.1), 1801-1815, Signature marks; Date made 1801-1815 [description, placement]: «A I in underglaze blue, 1, Co, and x impressed»
— Hillwood Estate, Museum & Gardens: Cup (25.279.1), 1801-1825, Signature marks; Date made 1801-1825 [description, years]: «under: A surmounted by Imperial crown»
— Hillwood Estate, Museum & Gardens: Monteith from the Dowry Service for Grand Duchess Maria Pavlovna (25.278), c. 1801, Signature marks; Date made c. 1801 [dating]: «MARK   cipher of Alexander I»

Проверка: Независимая проверка годов (2026-12-08): 1801–1825; источники проверяющего: collections.vam.ac.uk, hillwoodmuseum.org. Расхождений нет. ГраффАнтик даёт те же 1801–1825.');

-- Марка lfz/venzel-nikolaya-i-1825-1855

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-nikolaya-i-1825-1855', 'Вензель Николая I «Н I» под короной', 'Н I', null, 'N I', 'underglaze'::mark_type,
  array['cobalt']::text[], array['monogram', 'crown']::text[], 1825, 1855, 'царствование Николая I', false, 'high'::confidence_level,
  'На дне или обороте; у ваз — внутри, у края горла. По Хилвуду, на фигуре марка высотой около 1,5 см.', 'Кириллическая «Н» с римской I под императорской короной, синим под глазурью. V&A уточняет, что на тарелках Кремлёвского сервиза (1837–1847) марка напечатана под глазурью; в английских описаниях её передают как «HI» или «N». Хилвуд описывает ту же марку на фигурах, тарелках военных и орденских сервизов и вазах, у ваз — внутри, под краем. На одной вазе около 1835 года Хилвуд отмечает необычный тёмно-серый подглазурный цвет. От вензеля Николая II марку отличают цифра I и синий цвет (у Николая II — зелёный и, как правило, год под вензелем).', 'Вензель «Н I» под короной — 1825–1855 годы. Он датирует изготовление предмета, а не год заказа сервиза: дополнительно смотрите подписи живописцев и даты в росписи (на военных тарелках встречаются годы в надписях).', null, 'Кириллическую «Н» в иностранных описаниях пишут как латинскую H или N; «HI», «N I» и «NI» — один и тот же вензель Николая I. Не путайте с вензелем Николая II («Н II»), который зелёный.', null, 50, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O251534/' order by created_at, id limit 1), 'Marks and inscriptions: «HI under a crown» (перевод: Cyrilic NI for Tsar Nicholas I), примечание; dated 1837-1847', array['description', 'years', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O334109/' order by created_at, id limit 1), 'Marks and inscriptions: «''N'' [under a crown]», примечание; dated 1825-1855', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.337' order by created_at, id limit 1), 'Signature marks', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.313' order by created_at, id limit 1), 'Signature marks; Kremlin Service', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.327' order by created_at, id limit 1), 'Signature marks; Military plate, Date made 1834', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.322.1' order by created_at, id limit 1), 'Signature marks; Date made c. 1835', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.323.1' order by created_at, id limit 1), 'Signature marks', array['placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855'), 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Dinner plate, Kremlin service, C.9-2009, 1837-1847, Marks and inscriptions: «HI under a crown» (перевод: Cyrilic NI for Tsar Nicholas I), примечание; dated 1837-1847 [description, years, inscription]: «printed in underglaze blue»
— Victoria and Albert Museum: Cup and saucer, 3536&A-1853, 1825-1855, Marks and inscriptions: «''N'' [under a crown]», примечание; dated 1825-1855 [description, years]: «In blue in the Russian character, for Nicholas I»
— Hillwood Estate, Museum & Gardens: Seated huntsman (25.337), 1825-1855, Signature marks [description, years, placement]: «NI [Cyrillic, under a crown]   In blue underglaze on underside of figure.   Mark of Nicholas I (1825-1855).  Mark is 1.5cm H.»
— Hillwood Estate, Museum & Gardens: Plate from the Kremlin Service (25.313), 1837-1855, Signature marks; Kremlin Service [description]: «N I in underglaze blue  [Underside]»
— Hillwood Estate, Museum & Gardens: Military plate (25.327), 1834, Signature marks; Military plate, Date made 1834 [dating]: «back: cipher of Nicholas I; Imperial crown; Soldat du Rt. de la Garde des Hussards de Grodno; 1834; N. Iakovlev; X 1»
— Hillwood Estate, Museum & Gardens: Vase with pigeons (25.322.1), c. 1835, Signature marks; Date made c. 1835 [description, placement]: «Cipher of Nicholas I; Imperial crown [in underglaze dark gray, inside below rim]»
— Hillwood Estate, Museum & Gardens: Urn shaped vase (25.323.1), 1825-1855, Signature marks [placement]: «inside: blue cipher of Nicholas I; Imperial crown»

Проверка: Независимая проверка годов (2026-12-08): 1825–1855; источники проверяющего: collections.vam.ac.uk, graffantik.ru, hillwoodmuseum.org. Расхождений нет. Годы — по царствованию.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-i-1825-1855') and note = 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Dinner plate, Kremlin service, C.9-2009, 1837-1847, Marks and inscriptions: «HI under a crown» (перевод: Cyrilic NI for Tsar Nicholas I), примечание; dated 1837-1847 [description, years, inscription]: «printed in underglaze blue»
— Victoria and Albert Museum: Cup and saucer, 3536&A-1853, 1825-1855, Marks and inscriptions: «''N'' [under a crown]», примечание; dated 1825-1855 [description, years]: «In blue in the Russian character, for Nicholas I»
— Hillwood Estate, Museum & Gardens: Seated huntsman (25.337), 1825-1855, Signature marks [description, years, placement]: «NI [Cyrillic, under a crown]   In blue underglaze on underside of figure.   Mark of Nicholas I (1825-1855).  Mark is 1.5cm H.»
— Hillwood Estate, Museum & Gardens: Plate from the Kremlin Service (25.313), 1837-1855, Signature marks; Kremlin Service [description]: «N I in underglaze blue  [Underside]»
— Hillwood Estate, Museum & Gardens: Military plate (25.327), 1834, Signature marks; Military plate, Date made 1834 [dating]: «back: cipher of Nicholas I; Imperial crown; Soldat du Rt. de la Garde des Hussards de Grodno; 1834; N. Iakovlev; X 1»
— Hillwood Estate, Museum & Gardens: Vase with pigeons (25.322.1), c. 1835, Signature marks; Date made c. 1835 [description, placement]: «Cipher of Nicholas I; Imperial crown [in underglaze dark gray, inside below rim]»
— Hillwood Estate, Museum & Gardens: Urn shaped vase (25.323.1), 1825-1855, Signature marks [placement]: «inside: blue cipher of Nicholas I; Imperial crown»

Проверка: Независимая проверка годов (2026-12-08): 1825–1855; источники проверяющего: collections.vam.ac.uk, graffantik.ru, hillwoodmuseum.org. Расхождений нет. Годы — по царствованию.');

-- Марка lfz/venzel-aleksandra-ii-1855-1881

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-aleksandra-ii-1855-1881', 'Вензель Александра II «А II» под короной', 'А II', null, 'A II', 'underglaze'::mark_type,
  array['green']::text[], array['monogram', 'crown']::text[], 1855, 1881, 'царствование Александра II', false, 'medium'::confidence_level,
  'На дне или обороте, зелёным под глазурью; под вензелем иногда три или четыре зелёные точки, рядом — красные или синие надглазурные пометки.', 'Кириллическая «А» с римской II под императорской короной, зелёным под глазурью. Хилвуд описывает её на тарелках Державного сервиза (1871–1873), суповых тарелках и чашках 1855–1881 годов; на части предметов под вензелем стоят три или четыре зелёные точки, рядом бывают надглазурные буквы другим цветом. В музейных описаниях вензеля предшественников — синие, поэтому зелёный цвет вместе с цифрой II отличает эту марку от вензеля Александра I, а цифра — от вензеля Александра III, тоже зелёного.', 'Зелёный подглазурный вензель «А II» под короной — 1855–1881 годы. Если цифру под буквой не разобрать, учитывайте, что у вензеля Александра III в описаниях Хилвуда рядом стоят две цифры года (89, 90, 92).', null, 'Вензель или монограмма Александра II на лицевой стороне (например, в росписи борта) — знак принадлежности сервиза, а не заводская марка. На тарелке яхты «Штандарт» из Национального морского музея (Гринвич) на борту золотая монограмма Александра II, а на дне — марка Николая II с годом 1911: дату изготовления даёт марка на дне.', 'Подтверждено одним музейным собранием (Хилвуд, несколько предметов); второго независимого музейного описания цвета марки не найдено. Синий вариант вензеля Александра II в найденных источниках не встречен.', 60, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.342' order by created_at, id limit 1), 'Signature marks; Date made 1871-1873', array['description', 'years', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.357.1' order by created_at, id limit 1), 'Signature marks; Date made 1855-1881', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.376.1' order by created_at, id limit 1), 'Signature marks', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881'), (select id from reference_sources where url = 'https://www.rmg.co.uk/collections/objects/rmgc-object-204655' order by created_at, id limit 1), 'описание предмета; Date made 1911', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881'), 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Plate from the Derzhava Service (25.342), 1871-1873, Signature marks; Date made 1871-1873 [description, years, inscription]: «Crowned cypher of Alexander II [A II]   [underside, in underglaze-green]»
— Hillwood Estate, Museum & Gardens: Soup plate (25.357.1), 1855-1881, Signature marks; Date made 1855-1881 [description, years, placement]: «cipher of Alexander II under the Imperial crown in underglaze green; some have 4 dots arrange . . . under the cipher, in green»
— Hillwood Estate, Museum & Gardens: Soup plate (25.376.1), mid 19th c., Signature marks [description, placement]: «cipher of Alexander II; Imperial crown in underglaze green, three dots underglaze green, "K.." overglaze blue»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0809, описание предмета; Date made 1911 [dating]: «a gold monogram ''A II'' below a painted, coloured crown - the royal monogram of Alexander II (1818-1881) Emperor of Russia. On the base, the crowned initial and date ''N II 1911'' referring to Nicholas II (1868-1918).»

Проверка: Независимая проверка годов (2026-12-08): 1855–1881; источники проверяющего: graffantik.ru, hillwoodmuseum.org. Зелёный подглазурный цвет подтверждён музейной записью Hillwood. Годы — по царствованию.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-ii-1855-1881') and note = 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Plate from the Derzhava Service (25.342), 1871-1873, Signature marks; Date made 1871-1873 [description, years, inscription]: «Crowned cypher of Alexander II [A II]   [underside, in underglaze-green]»
— Hillwood Estate, Museum & Gardens: Soup plate (25.357.1), 1855-1881, Signature marks; Date made 1855-1881 [description, years, placement]: «cipher of Alexander II under the Imperial crown in underglaze green; some have 4 dots arrange . . . under the cipher, in green»
— Hillwood Estate, Museum & Gardens: Soup plate (25.376.1), mid 19th c., Signature marks [description, placement]: «cipher of Alexander II; Imperial crown in underglaze green, three dots underglaze green, "K.." overglaze blue»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0809, описание предмета; Date made 1911 [dating]: «a gold monogram ''A II'' below a painted, coloured crown - the royal monogram of Alexander II (1818-1881) Emperor of Russia. On the base, the crowned initial and date ''N II 1911'' referring to Nicholas II (1868-1918).»

Проверка: Независимая проверка годов (2026-12-08): 1855–1881; источники проверяющего: graffantik.ru, hillwoodmuseum.org. Зелёный подглазурный цвет подтверждён музейной записью Hillwood. Годы — по царствованию.');

-- Марка lfz/venzel-aleksandra-iii-1881-1894

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-aleksandra-iii-1881-1894', 'Вензель Александра III «А III» под короной', 'А III', null, 'A III', 'underglaze'::mark_type,
  array['green', 'gold']::text[], array['monogram', 'crown']::text[], 1881, 1894, 'царствование Александра III', false, 'medium'::confidence_level,
  'На дне или обороте: зелёным под глазурью, с двумя цифрами года рядом; на парадных сервизах — золотом, с полным годом.', 'Кириллическая «А» с римской III под императорской короной. В описаниях Хилвуда основной вариант — зелёный, под глазурью, с последними двумя цифрами года изготовления (89, 90, 92); рядом бывают зелёная точка и красная надглазурная пометка. На Рафаэлевском сервизе Хилвуд описывает другой вариант — крупный вензель золотом с полным годом (1891, 1894). Год рядом с вензелем — главное отличие от вензеля Александра II, где цифр года в найденных описаниях нет; от вензеля Николая II марку отличают буква и цифра III.', 'Вензель Александра III относит изготовление к 1881–1894 годам, а цифры рядом с ним дают год: «89» — 1889, «92» — 1892. Это год изготовления белья; расписать его могли позже (см. марку «Двойная марка: императорское бельё с советской росписью»).', null, 'На тарелке Фермерского сервиза (1892) в Хилвуде в центре — монограмма под короной, а на дне — заводская марка Александра III с «92»: декоративная монограмма на лицевой стороне не заменяет марку на дне.', 'Подтверждено одним музейным собранием (Хилвуд, несколько датированных предметов). Статья на сайте завода (вторичный источник) называет для конца XIX века золотую, зелёную и чёрную маркировку.', 70, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.298' order by created_at, id limit 1), 'Signature marks; Date made 1889', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.377.1' order by created_at, id limit 1), 'Signature marks; Date made 1889', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.347.1' order by created_at, id limit 1), 'Signature marks; Date made 1892', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.378.1' order by created_at, id limit 1), 'Signature marks; Raphael Service, 1891', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.379.1' order by created_at, id limit 1), 'Signature marks; Raphael Service, 1894', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894'), 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Plate from the Grand Duke Alexander Nikolaevich banquet and dessert service (25.298), 1889, Signature marks; Date made 1889 [description, years, dating]: «Marked in green with the cipher of Alexander III, the Imperial Crown, and 89  [Underneath]»
— Hillwood Estate, Museum & Gardens: Plate (25.377.1), 1889, Signature marks; Date made 1889 [description, placement]: «bottom: cipher Alexander III, Imperial crown with 89 underglaze green, dot underglaze green, additional mark overglaze red»
— Hillwood Estate, Museum & Gardens: Oyster dish from the Farm Palace Service (25.347.1), 1892, Signature marks; Date made 1892 [description, dating]: «Green monogram of Alexander III surmounted by Imperial crown and 92  [Underneath] MONOGRAM  AII under crown»
— Hillwood Estate, Museum & Gardens: Dinner plate from the Raphael Service (25.378.1), 1891, Signature marks; Raphael Service, 1891 [description]: «in gold with large cipher of Alexander III, dated 1891»
— Hillwood Estate, Museum & Gardens: Cup from the Raphael Service (25.379.1), 1894, Signature marks; Raphael Service, 1894 [description, years]: «Cipher of Alexander III surmounted by the Imperial crown and 1894, in gold [under]»

Проверка: Независимая проверка годов (2026-12-08): 1881–1894; источники проверяющего: graffantik.ru, hillwoodmuseum.org. В записи Hillwood цвет марки не указан. Дилерское описание (proantic, сам не открывал) называет вариант «А III» с годом 81 разновидностью 1881–1883 годов.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-aleksandra-iii-1881-1894') and note = 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Plate from the Grand Duke Alexander Nikolaevich banquet and dessert service (25.298), 1889, Signature marks; Date made 1889 [description, years, dating]: «Marked in green with the cipher of Alexander III, the Imperial Crown, and 89  [Underneath]»
— Hillwood Estate, Museum & Gardens: Plate (25.377.1), 1889, Signature marks; Date made 1889 [description, placement]: «bottom: cipher Alexander III, Imperial crown with 89 underglaze green, dot underglaze green, additional mark overglaze red»
— Hillwood Estate, Museum & Gardens: Oyster dish from the Farm Palace Service (25.347.1), 1892, Signature marks; Date made 1892 [description, dating]: «Green monogram of Alexander III surmounted by Imperial crown and 92  [Underneath] MONOGRAM  AII under crown»
— Hillwood Estate, Museum & Gardens: Dinner plate from the Raphael Service (25.378.1), 1891, Signature marks; Raphael Service, 1891 [description]: «in gold with large cipher of Alexander III, dated 1891»
— Hillwood Estate, Museum & Gardens: Cup from the Raphael Service (25.379.1), 1894, Signature marks; Raphael Service, 1894 [description, years]: «Cipher of Alexander III surmounted by the Imperial crown and 1894, in gold [under]»

Проверка: Независимая проверка годов (2026-12-08): 1881–1894; источники проверяющего: graffantik.ru, hillwoodmuseum.org. В записи Hillwood цвет марки не указан. Дилерское описание (proantic, сам не открывал) называет вариант «А III» с годом 81 разновидностью 1881–1883 годов.');

-- Марка lfz/venzel-nikolaya-ii-1894-1917

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'venzel-nikolaya-ii-1894-1917', 'Вензель Николая II «Н II» под короной с годом', 'Н II', null, 'N II', 'underglaze'::mark_type,
  array['green']::text[], array['monogram', 'crown']::text[], 1894, 1917, 'царствование Николая II', false, 'high'::confidence_level,
  'На дне или обороте, зелёным под глазурью; полный год — под вензелем. На фигурах рядом бывают процарапанное название модели и инициалы модельера.', 'Кириллическая «Н» с римской II под императорской короной, обычно зелёным под глазурью, с полным годом под вензелем (1898, 1907, 1908, 1910, 1911 в описаниях Хилвуда). Национальный морской музей в Гринвиче описывает на тарелках яхты «Штандарт» коронованный инициал с датой («N 1908», «N II 1911»). Встречаются и отклонения: Хилвуд описывает фигуру с вензелем без даты, V&A — фигуру 1894–1914 годов с маркой под короной чёрного цвета. От вензеля Николая I марку отличают цифра II, зелёный цвет и полный год; от вензеля Александра III — буква «Н».', 'Год под вензелем — год изготовления белого изделия. Предметы, расписанные после 1917 года на старом белье, несут эту марку рядом с советской (см. «Двойная марка»): по V&A, тарелку «Звонарь» расписали в 1921 году на белье с маркой 1911 года.', null, 'Монограмма на лицевой стороне (в росписи) — знак владельца сервиза: на тарелках яхты «Штандарт» в Гринвиче на борту монограмма Александра II, а марка на дне — Николая II с годом. Кириллическую «Н» в иностранных описаниях передают как H или N.', 'V&A описывает одну фигуру (C.598-1920) с маркой чёрного цвета; остальные найденные музейные описания говорят о зелёной марке.', 80, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.293.1' order by created_at, id limit 1), 'Signature marks; Date made 1898', array['description', 'years', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.292.1' order by created_at, id limit 1), 'Signature marks; Date made 1907', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.399' order by created_at, id limit 1), 'Signature marks; Date made 1911', array['inscription', 'description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.400' order by created_at, id limit 1), 'Signature marks; Date made 1907-1917', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://www.rmg.co.uk/collections/objects/rmgc-object-204656' order by created_at, id limit 1), 'описание предмета; Date made 1911', array['description', 'dating', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://www.rmg.co.uk/collections/objects/rmgc-object-204655' order by created_at, id limit 1), 'описание предмета; Date made 1911', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O341239/' order by created_at, id limit 1), 'Marks and inscriptions (примечание: In black); dated 1894-1914', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278751/' order by created_at, id limit 1), 'Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''», примечание', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917'), 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Soup plate from the service for the Imperial yacht Alexandria (25.293.1), 1898, Signature marks; Date made 1898 [description, years, placement]: «[Cipher of Nicholas II beneath the imperial crown]  1898   Stamped in green underglaze on underside near foot.»
— Hillwood Estate, Museum & Gardens: Plate from the service for the Imperial yacht Alexandria (25.292.1), 1907, Signature marks; Date made 1907 [description, dating]: «[Cipher of Nicholas II beneath Imperial crown]  1907   Stamped in underglaze green on underside of plate.»
— Hillwood Estate, Museum & Gardens: Yakut (Sakha) woman (25.399), 1911, Signature marks; Date made 1911 [inscription, description, placement]: «MARK:  H II   [on underside, in green underglaze]»
— Hillwood Estate, Museum & Gardens: Yakut woman (25.400), 1907-1917, Signature marks; Date made 1907-1917 [description]: «green Imperial crown; cipher of Nicholas II, no date  [underside]»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0810, описание предмета; Date made 1911 [description, dating, years]: «On the base is the crowned date and initial ''N 1908'' refering to Nicholas II (1868-1918).»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0809, описание предмета; Date made 1911 [description, dating]: «On the base, the crowned initial and date ''N II 1911'' referring to Nicholas II (1868-1918).»
— Victoria and Albert Museum: Figure of a Russian woman, C.598-1920, 1894-1914, Marks and inscriptions (примечание: In black); dated 1894-1914 [description]: «''N(in mirror image) 2'' under a crown»
— Victoria and Albert Museum: Plate ''The Bellringer'', C.250-1991, 1920-1921, Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''», примечание [dating]: «In underglaze green»

Проверка: Независимая проверка годов (2026-12-08): 1894–1917; источники проверяющего: graffantik.ru, hillwoodmuseum.org. В V&A (O341239) предмет с маркой «Н 2» под короной датирован 1894–1914. Верхняя граница 1917 — по концу империи. После 1917 года бельё с этим вензелем расписывали уже на ГФЗ (см. двойную марку).'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'venzel-nikolaya-ii-1894-1917') and note = 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Soup plate from the service for the Imperial yacht Alexandria (25.293.1), 1898, Signature marks; Date made 1898 [description, years, placement]: «[Cipher of Nicholas II beneath the imperial crown]  1898   Stamped in green underglaze on underside near foot.»
— Hillwood Estate, Museum & Gardens: Plate from the service for the Imperial yacht Alexandria (25.292.1), 1907, Signature marks; Date made 1907 [description, dating]: «[Cipher of Nicholas II beneath Imperial crown]  1907   Stamped in underglaze green on underside of plate.»
— Hillwood Estate, Museum & Gardens: Yakut (Sakha) woman (25.399), 1911, Signature marks; Date made 1911 [inscription, description, placement]: «MARK:  H II   [on underside, in green underglaze]»
— Hillwood Estate, Museum & Gardens: Yakut woman (25.400), 1907-1917, Signature marks; Date made 1907-1917 [description]: «green Imperial crown; cipher of Nicholas II, no date  [underside]»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0810, описание предмета; Date made 1911 [description, dating, years]: «On the base is the crowned date and initial ''N 1908'' refering to Nicholas II (1868-1918).»
— Plate from the Russian Imperial yacht ''Standart'', ZBA0809, описание предмета; Date made 1911 [description, dating]: «On the base, the crowned initial and date ''N II 1911'' referring to Nicholas II (1868-1918).»
— Victoria and Albert Museum: Figure of a Russian woman, C.598-1920, 1894-1914, Marks and inscriptions (примечание: In black); dated 1894-1914 [description]: «''N(in mirror image) 2'' under a crown»
— Victoria and Albert Museum: Plate ''The Bellringer'', C.250-1991, 1920-1921, Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''», примечание [dating]: «In underglaze green»

Проверка: Независимая проверка годов (2026-12-08): 1894–1917; источники проверяющего: graffantik.ru, hillwoodmuseum.org. В V&A (O341239) предмет с маркой «Н 2» под короной датирован 1894–1914. Верхняя граница 1917 — по концу империи. После 1917 года бельё с этим вензелем расписывали уже на ГФЗ (см. двойную марку).');

-- Марка lfz/serp-i-molot-gfz-1920-1925

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'serp-i-molot-gfz-1920-1925', 'Серп и молот в шестерне с датой (Государственный фарфоровый завод)', null, null, null, 'handwritten'::mark_type,
  array['blue']::text[], array['hammer_sickle']::text[], 1920, 1925, 'Государственный фарфоровый завод, первая половина 1920-х', true, 'medium'::confidence_level,
  'На обороте, синей краской поверх глазури; на старом императорском белье — рядом с зелёной подглазурной маркой царствования или поверх её закраски.', 'Серп и молот на фоне шестерни (зубчатого колеса) с годом росписи, написанные от руки синей надглазурной краской. V&A описывает такую марку с датами 1920 и 1921 на агитационных тарелках, расписанных на Государственном фарфоровом заводе, Хилвуд — серп и молот синим поверх глазури с датой 1925 на тарелке «Гармонист». Год в марке — год росписи. В отличие от императорских марок, марка не подглазурная: её ставили при росписи, поэтому она лежит поверх глазури и не связана с годом изготовления белого изделия.', 'Год в марке — год росписи (в найденных музейных примерах 1920, 1921, 1925). Если рядом видна подглазурная императорская марка, бельё сделано раньше — см. «Двойная марка».', null, null, 'Границы по датам на музейных предметах (V&A — 1920, 1921; Хилвуд — 1925). Статья на сайте завода (вторичный источник) относит марку с серпом и молотом и надписью «Гос.фарфор.завод» к 1918–1925 годам; национализация, по сайту завода, — 1918 год. Употребление марки после 1925 года не проверялось. При перепроверке: по выставке Музея керамики в Кускове марка ставилась с 1918 года, а антикварный справочник встречает её и после 1925 года, до монограммы ЛФЗ; конечный год источники не называют.', 90, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O143463/' order by created_at, id limit 1), 'Marks and inscriptions; dated 1921', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O143703/' order by created_at, id limit 1), 'Marks and inscriptions; dated ca. 1920', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O142745/' order by created_at, id limit 1), 'Marks and inscriptions: «a hammer, sickle and 1920», примечание', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.405' order by created_at, id limit 1), 'Signature marks; Date made 1891-1925', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), (select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/' order by created_at, id limit 1), 'раздел о советском фарфоре (ЛФЗ)', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925'), 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.96-1987, ca. 1921, Marks and inscriptions; dated 1921 [description, years]: «Hammer, sickle, cog and the date 1921 in blue enamel»
— Victoria and Albert Museum: Plate, C.97-1987, ca. 1920, Marks and inscriptions; dated ca. 1920 [description, years]: «A hammer, sickle, cog and the date 1920»
— Victoria and Albert Museum: Plate ''The City of Moscow'', C.58-1978, ca. 1917, Marks and inscriptions: «a hammer, sickle and 1920», примечание [description, placement]: «painted in blue overglaze and an oval of green enamel probably cancelling the original pre- revolution manufacturers mark.»
— Hillwood Estate, Museum & Gardens: Plate with The Accordion Player (25.405), 1891-1925, Signature marks; Date made 1891-1925 [description, years, dating]: «hammer and sickle [painted overglaze in blue, mark of the Lomonosov State Porcelain Factory; 1891 [This was the date that the whiteware was fired]; 1925 [date that the plate was painted]»
— Клейма русского фарфора: от императорской мануфактуры до Гжели, раздел о советском фарфоре (ЛФЗ) [years]: «В период 1918-1925 гг. использовались буквосочетания «ГФЗ», надписи «Гос.фарфор.завод», которые дополнялись»

Проверка: Независимая проверка годов (2026-12-08): 1918–н. в.; источники проверяющего: collections.vam.ac.uk, mos.ru. Начало — 1918 (mos.ru, выставка Музея керамики в Кускове). Год окончания ни один открытый источник не называет, поэтому year_to = null. ГраффАнтик ставит раздел «ГФЗ» в 1918–1925 годы и пишет, что серп и молот встречаются и после 1925-го — до монограммы ЛФЗ 1936 года. В поиске попадались предметы Cooper Hewitt с марками 1919 и 1924 годов, но сайт недоступен, я их не открыл.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'serp-i-molot-gfz-1920-1925') and note = 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate, C.96-1987, ca. 1921, Marks and inscriptions; dated 1921 [description, years]: «Hammer, sickle, cog and the date 1921 in blue enamel»
— Victoria and Albert Museum: Plate, C.97-1987, ca. 1920, Marks and inscriptions; dated ca. 1920 [description, years]: «A hammer, sickle, cog and the date 1920»
— Victoria and Albert Museum: Plate ''The City of Moscow'', C.58-1978, ca. 1917, Marks and inscriptions: «a hammer, sickle and 1920», примечание [description, placement]: «painted in blue overglaze and an oval of green enamel probably cancelling the original pre- revolution manufacturers mark.»
— Hillwood Estate, Museum & Gardens: Plate with The Accordion Player (25.405), 1891-1925, Signature marks; Date made 1891-1925 [description, years, dating]: «hammer and sickle [painted overglaze in blue, mark of the Lomonosov State Porcelain Factory; 1891 [This was the date that the whiteware was fired]; 1925 [date that the plate was painted]»
— Клейма русского фарфора: от императорской мануфактуры до Гжели, раздел о советском фарфоре (ЛФЗ) [years]: «В период 1918-1925 гг. использовались буквосочетания «ГФЗ», надписи «Гос.фарфор.завод», которые дополнялись»

Проверка: Независимая проверка годов (2026-12-08): 1918–н. в.; источники проверяющего: collections.vam.ac.uk, mos.ru. Начало — 1918 (mos.ru, выставка Музея керамики в Кускове). Год окончания ни один открытый источник не называет, поэтому year_to = null. ГраффАнтик ставит раздел «ГФЗ» в 1918–1925 годы и пишет, что серп и молот встречаются и после 1925-го — до монограммы ЛФЗ 1936 года. В поиске попадались предметы Cooper Hewitt с марками 1919 и 1924 годов, но сайт недоступен, я их не открыл.');

-- Марка lfz/dvoynaya-marka-gfz-1920-1925

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'dvoynaya-marka-gfz-1920-1925', 'Двойная марка: императорское бельё с советской росписью', null, null, null, 'handwritten'::mark_type,
  array['green', 'blue']::text[], array['monogram', 'crown', 'hammer_sickle']::text[], 1920, 1925, 'роспись начала 1920-х на белье императорского времени', true, 'medium'::confidence_level,
  'На обороте: зелёная подглазурная марка царствования с годом и синяя надглазурная советская марка рядом; императорская марка иногда закрыта овалом зелёной эмали.', 'Сочетание двух марок на одном предмете. Под глазурью — зелёный вензель Николая II или Александра III с годом изготовления белья, поверх глазури — синие серп и молот с годом росписи. V&A описывает тарелку «Звонарь»: марка императорского завода с годом 1911 зелёным под глазурью и марка Государственного фарфорового завода с годом 1921 синим. Хилвуд — тарелку «Гармонист» с вензелем Александра III на белье 1891 года и серпом и молотом 1925 года. Иногда императорскую марку закрывали: на двух тарелках V&A она замазана овалом зелёной эмали, так что под ним виден лишь контур.', 'Подглазурная марка с годом даёт год изготовления белого изделия, надглазурная советская — год росписи; между ними может пройти больше тридцати лет (1891 и 1925 у Хилвуда). Предмет датируют по росписи, а императорская марка говорит только о белье.', null, 'Императорская марка на таком предмете не означает, что роспись дореволюционная; зелёный овал на обороте — закраска старой марки, а не отдельный заводской знак.', 'Границы — по датам росписи в музейных примерах (1920–1925); сколько продолжалась роспись старого белья, по найденным источникам не установлено. При перепроверке: по выставке Музея керамики в Кускове такие марки появляются с 1918 года; конечный год источники не называют.', 100, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278751/' order by created_at, id limit 1), 'Brief description; Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''» (In underglaze green), «State Porcelain Factory mark and ''1921''» (Painted in blue)', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O143703/' order by created_at, id limit 1), 'Marks and inscriptions', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O142745/' order by created_at, id limit 1), 'Marks and inscriptions', array['description', 'placement']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.405' order by created_at, id limit 1), 'Signature marks; Date made 1891-1925', array['description', 'years', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925'), 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate ''The Bellringer'', C.250-1991, 1920-1921, Brief description; Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''» (In underglaze green), «State Porcelain Factory mark and ''1921''» (Painted in blue) [description, years, dating]: «decorated at the State Porcelain Factory, using a blank made by the Imperial Porcelain Factory. Designed 1920; decorated 1921 using a blank made 1911.»
— Victoria and Albert Museum: Plate, C.97-1987, ca. 1920, Marks and inscriptions [description, placement]: «Imperial porcelain mark obliterated with green enamel»
— Victoria and Albert Museum: Plate ''The City of Moscow'', C.58-1978, ca. 1917, Marks and inscriptions [description, placement]: «painted in blue overglaze and an oval of green enamel probably cancelling the original pre- revolution manufacturers mark.»
— Hillwood Estate, Museum & Gardens: Plate with The Accordion Player (25.405), 1891-1925, Signature marks; Date made 1891-1925 [description, years, dating]: «cipher of Alexander III, Imperial crown and 74; hammer and sickle [painted overglaze in blue, mark of the Lomonosov State Porcelain Factory; 1891 [This was the date that the whiteware was fired]; 1925 [date that the plate was painted]»

Проверка: Независимая проверка годов (2026-12-08): 1918–н. в.; источники проверяющего: apollo-magazine.com, collections.vam.ac.uk, mos.ru. Это не отдельная марка, а сочетание: императорский вензель на белье и марка ГФЗ с датой росписи. Возможно с 1918 года (с появления марки ГФЗ), датированные примеры — 1920–1921. Когда кончились запасы императорского белья, источники не говорят, поэтому year_to = null.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvoynaya-marka-gfz-1920-1925') and note = 'Основания фактов (конвейер контента, план 3):
— Victoria and Albert Museum: Plate ''The Bellringer'', C.250-1991, 1920-1921, Brief description; Marks and inscriptions: «Imperial Porcelain Factory mark with ''1911''» (In underglaze green), «State Porcelain Factory mark and ''1921''» (Painted in blue) [description, years, dating]: «decorated at the State Porcelain Factory, using a blank made by the Imperial Porcelain Factory. Designed 1920; decorated 1921 using a blank made 1911.»
— Victoria and Albert Museum: Plate, C.97-1987, ca. 1920, Marks and inscriptions [description, placement]: «Imperial porcelain mark obliterated with green enamel»
— Victoria and Albert Museum: Plate ''The City of Moscow'', C.58-1978, ca. 1917, Marks and inscriptions [description, placement]: «painted in blue overglaze and an oval of green enamel probably cancelling the original pre- revolution manufacturers mark.»
— Hillwood Estate, Museum & Gardens: Plate with The Accordion Player (25.405), 1891-1925, Signature marks; Date made 1891-1925 [description, years, dating]: «cipher of Alexander III, Imperial crown and 74; hammer and sickle [painted overglaze in blue, mark of the Lomonosov State Porcelain Factory; 1891 [This was the date that the whiteware was fired]; 1925 [date that the plate was painted]»

Проверка: Независимая проверка годов (2026-12-08): 1918–н. в.; источники проверяющего: apollo-magazine.com, collections.vam.ac.uk, mos.ru. Это не отдельная марка, а сочетание: императорский вензель на белье и марка ГФЗ с датой росписи. Возможно с 1918 года (с появления марки ГФЗ), датированные примеры — 1920–1921. Когда кончились запасы императорского белья, источники не говорят, поэтому year_to = null.');

-- Марка lfz/monogramma-lfz-1936-2005

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'monogramma-lfz-1936-2005', 'Монограмма «ЛФЗ»', 'ЛФЗ', null, 'LFZ', 'overglaze_print'::mark_type,
  array['red', 'blue']::text[], array['monogram']::text[], 1936, 2005, 'Ленинградский (с 1993 — Ломоносовский) фарфоровый завод', true, 'medium'::confidence_level,
  'На дне, печатью поверх глазури (в музейных описаниях — красной, синей, оранжевой); на бисквитных пластах — рельефом. Рядом — «MADE IN USSR» или «MADE IN RUSSIA», отметки сорта, номера.', 'Стилизованная монограмма из кириллических букв «Л», «Ф», «З». Хилвуд описывает её оранжевой на вазе 1957–1965, красной надглазурной на чашках 1968–1971 и рельефной на бисквитном пласте 1969 года; V&A — напечатанной синей или красной на фигурах 1950–1960-х с надписью «MADE IN USSR» красным и отметкой сорта (в описании V&A — «B/CORP», высший сорт). По theoldstuff.com, логотип в виде стилизованных букв ЛФЗ использовался в 1936–1992 годах, автор — А. А. Яцкевич, а красный цвет означает первый сорт. Отличие от предшествующей марки — буквы вместо серпа и молота, от нынешней — отсутствие орла.', 'Сопроводительная надпись сужает время: «MADE IN USSR» — до распада СССР, «MADE IN RUSSIA» — после; V&A описывает чайники 2001 года с монограммой и «MADE IN RUSSIA». Цвет марки, по вторичным источникам, связан с сортом, а не с годом.', null, null, 'Год начала (1936) — по вторичным источникам (theoldstuff.com, graffantik.ru); он совпадает с годом, когда завод, по данным Музеев Кремля, стал Ленинградским. theoldstuff.com указывает конец в 1992 году, но V&A описывает монограмму с «MADE IN RUSSIA» на предметах 2001 года; конец периода условно взят по переименованию 2005 года. graffantik.ru и статья на сайте завода пишут о варианте с изображением ордена Ленина с 1944 года — музейного подтверждения не найдено. Хилвуд расшифровывает буквы как «Ломоносовский фарфоровый завод».', 110, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.408' order by created_at, id limit 1), 'Signature marks; Date made 1957-1965', array['description', 'inscription', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.414.1' order by created_at, id limit 1), 'Signature marks; Date made 1968-1971', array['description', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://hillwoodmuseum.org/collection/item/25.409' order by created_at, id limit 1), 'Signature marks; Date made 1969', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333389/' order by created_at, id limit 1), 'Marks and inscriptions: «Lomonosov factory mark»; «"MADE IN USSR"», примечание: printed in red; dated 1950-60', array['description', 'dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333387/' order by created_at, id limit 1), 'Marks and inscriptions: «"B/CORP" (best quality)», printed in red; примечание к марке завода; dated 1950-60', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O60681/' order by created_at, id limit 1), 'Marks and inscriptions; dated 2001', array['dating', 'years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://theoldstuff.com/en/porcelain-marks/123-porcelain-and-pottery-marks/4-lomonosov-marks/4-red-lfz-made-in-ussr' order by created_at, id limit 1), 'описание марки', array['years', 'description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://graffantik.ru/spravochnik/lfz-istoriya-kleyma-produktsiya/' order by created_at, id limit 1), 'раздел о ЛФЗ', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/645' order by created_at, id limit 1), 'историческая справка', array['years']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_dating_clues (mark_id, clue_id)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), c.id from dating_clues c where c.slug = 'made-in-ussr'
on conflict (mark_id, clue_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005'), 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Vase (25.408), 1957-1965, Signature marks; Date made 1957-1965 [description, inscription, years]: «[Cyrillic LFZ]   in orange on base   Mark is based on the initials of the Lomonosov Porcelain Factory (Lomonosovskii farforovyi zavod)»
— Hillwood Estate, Museum & Gardens: Cup (25.414.1), 1968-1971, Signature marks; Date made 1968-1971 [description, years]: «each piece: red overglaze Cyrillic LFZ for Lomonosov Porcelain Factory»
— Hillwood Estate, Museum & Gardens: Portrait of Mikhail Lomonosov (25.409), 1969, Signature marks; Date made 1969 [description]: «back in relief: mark of Lomonosov Porcelain Factory Cyrillic initials LFZ»
— Victoria and Albert Museum: Figure ''Yakut girl with a fish'', C.303-1993, 1950-60, Marks and inscriptions: «Lomonosov factory mark»; «"MADE IN USSR"», примечание: printed in red; dated 1950-60 [description, dating]: «"MADE IN USSR"»
— Victoria and Albert Museum: Figure ''Yakut girl with a flower'', C.304-1993, 1950-60, Marks and inscriptions: «"B/CORP" (best quality)», printed in red; примечание к марке завода; dated 1950-60 [description]: «Lomonosov factory mark printed in blue»
— Victoria and Albert Museum: Teapot and cover, C.28:1, 2-2001, 2001, Marks and inscriptions; dated 2001 [dating, years]: «A monogram incorporating ''L'', ''MADE IN RUSSIA'' and ''53''(?)»
— Red LFZ made in USSR (Lomonosov marks), описание марки [years, description]: «The factory used stylized Russian LFZ letters as ist logo in the 1936-1992 period. … Author of this logotype was A.A. Yazkevitch. … Red colour means first quality.»
— Фарфор ЛФЗ (ИФЗ, ГФЗ) с 1744: История. Клейма. Продукция., раздел о ЛФЗ [years]: «В 1925 году заводу дают имя Ломоносова, но привычная монограмма «ЛФЗ» появится только в 1936-м.»
— Императорский фарфоровый завод — историческая справка в коллекции онлайн, историческая справка [years]: «С 1936 по 1992 год – Ленинградский фарфоровый завод им. Ломоносова.»

Проверка: Независимая проверка годов (2026-12-08): 1936–2005; источники проверяющего: collections.vam.ac.uk, graffantik.ru, theoldstuff.com. Начало (1936) совпадает у всех. Конец расходится. theoldstuff: 1992. Предмет V&A 2001 года ещё с монограммой. ГраффАнтик: латинская LFZ держится до 2006 года, марка «hand decorated ЛФЗ 1744» — 2002–2006. Историческое имя ИФЗ вернули в 2005 году. Ставлю 2005 как границу переименования; по ГраффАнтик монограмму могли ставить и до 2006.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'monogramma-lfz-1936-2005') and note = 'Основания фактов (конвейер контента, план 3):
— Hillwood Estate, Museum & Gardens: Vase (25.408), 1957-1965, Signature marks; Date made 1957-1965 [description, inscription, years]: «[Cyrillic LFZ]   in orange on base   Mark is based on the initials of the Lomonosov Porcelain Factory (Lomonosovskii farforovyi zavod)»
— Hillwood Estate, Museum & Gardens: Cup (25.414.1), 1968-1971, Signature marks; Date made 1968-1971 [description, years]: «each piece: red overglaze Cyrillic LFZ for Lomonosov Porcelain Factory»
— Hillwood Estate, Museum & Gardens: Portrait of Mikhail Lomonosov (25.409), 1969, Signature marks; Date made 1969 [description]: «back in relief: mark of Lomonosov Porcelain Factory Cyrillic initials LFZ»
— Victoria and Albert Museum: Figure ''Yakut girl with a fish'', C.303-1993, 1950-60, Marks and inscriptions: «Lomonosov factory mark»; «"MADE IN USSR"», примечание: printed in red; dated 1950-60 [description, dating]: «"MADE IN USSR"»
— Victoria and Albert Museum: Figure ''Yakut girl with a flower'', C.304-1993, 1950-60, Marks and inscriptions: «"B/CORP" (best quality)», printed in red; примечание к марке завода; dated 1950-60 [description]: «Lomonosov factory mark printed in blue»
— Victoria and Albert Museum: Teapot and cover, C.28:1, 2-2001, 2001, Marks and inscriptions; dated 2001 [dating, years]: «A monogram incorporating ''L'', ''MADE IN RUSSIA'' and ''53''(?)»
— Red LFZ made in USSR (Lomonosov marks), описание марки [years, description]: «The factory used stylized Russian LFZ letters as ist logo in the 1936-1992 period. … Author of this logotype was A.A. Yazkevitch. … Red colour means first quality.»
— Фарфор ЛФЗ (ИФЗ, ГФЗ) с 1744: История. Клейма. Продукция., раздел о ЛФЗ [years]: «В 1925 году заводу дают имя Ломоносова, но привычная монограмма «ЛФЗ» появится только в 1936-м.»
— Императорский фарфоровый завод — историческая справка в коллекции онлайн, историческая справка [years]: «С 1936 по 1992 год – Ленинградский фарфоровый завод им. Ломоносова.»

Проверка: Независимая проверка годов (2026-12-08): 1936–2005; источники проверяющего: collections.vam.ac.uk, graffantik.ru, theoldstuff.com. Начало (1936) совпадает у всех. Конец расходится. theoldstuff: 1992. Предмет V&A 2001 года ещё с монограммой. ГраффАнтик: латинская LFZ держится до 2006 года, марка «hand decorated ЛФЗ 1744» — 2002–2006. Историческое имя ИФЗ вернули в 2005 году. Ставлю 2005 как границу переименования; по ГраффАнтик монограмму могли ставить и до 2006.');

-- Марка lfz/dvuglavyy-orel-ifz-2006

insert into marks (maker_id, slug, name_ru, inscription_text, inscription_translation_ru, inscription_translit, mark_type,
  colors, motifs, year_from, year_to, period_text, is_approximate, confidence, placement_ru, description_ru, dating_ru,
  fakes_ru, confusions_ru, notes_ru, sort_order, status)
select (select id from makers where slug = 'lfz'), 'dvuglavyy-orel-ifz-2006', 'Двуглавый орёл ИФЗ (современная марка)', null, null, null, null,
  '{}'::text[], array['double_eagle']::text[], 2006, null, 'Императорский фарфоровый завод после возвращения названия', true, 'low'::confidence_level,
  null, 'Современная марка Императорского фарфорового завода. По данным Эрмитажа, она воспроизводит двуглавого орла елизаветинского времени: так она описана на скульптуре «Дмитрий Виноградов», расписанной к 300-летию Виноградова (2020) в рамках совместного проекта Эрмитажа и завода. Антикварный справочник graffantik.ru описывает марку как орла с надписью «Imperial Porcelain 1744 St. Petersburg». Название завода возвращено в 2005 году по решению акционеров (Музеи Кремля); ещё в 2001 году, по V&A, завод ставил монограмму с «MADE IN RUSSIA», а не орла.', 'Орёл с латинской надписью и годом 1744 указывает на продукцию завода после возвращения исторического названия (середина 2000-х и позже). Год 1744 в надписи — год основания завода, а не изготовления предмета.', null, 'Орёл повторяет мотив елизаветинской марки середины XVIII века (см. «Двуглавый орёл (елизаветинское время)»); год 1744 в надписи не означает, что предмет старинный.', 'Год начала — только по вторичному источнику: graffantik.ru называет 2006 год («С 2006 года — Imperial Porcelain 1744 St. Petersburg и орёл»), хотя в том же тексте возвращение имени отнесено к 2005 году. Способ нанесения и цвет в найденных надёжных источниках не описаны. Нужна проверка по официальным материалам завода.', 120, 'review'::reference_status
on conflict (maker_id, slug) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006'), (select id from reference_sources where url = 'https://artsandculture.google.com/event/g11n0wkm2j6' order by created_at, id limit 1), 'текст выставки, о скульптуре «Дмитрий Виноградов»', array['description']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006'), (select id from reference_sources where url = 'https://graffantik.ru/spravochnik/lfz-istoriya-kleyma-produktsiya/' order by created_at, id limit 1), 'раздел о 1990–2000-х', array['years', 'inscription']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006'), (select id from reference_sources where url = 'https://collectiononline.kreml.ru/entity/AVTOR/645' order by created_at, id limit 1), 'историческая справка', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_sources (mark_id, source_id, locator, supports)
select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006'), (select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O60681/' order by created_at, id limit 1), 'Marks and inscriptions; dated 2001', array['dating']::text[]
on conflict (mark_id, source_id) do nothing;

insert into mark_private_notes (mark_id, note) select (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006'), 'Основания фактов (конвейер контента, план 3):
— Dmitry Vinogradov: The Man who Invented Russian Porcelain (выставка 5.12.2020–4.04.2021), текст выставки, о скульптуре «Дмитрий Виноградов» [description]: «Next to the mark of the present-day factory, which reproduces Elizabeth''s double-headed eagle,»
— Фарфор ЛФЗ (ИФЗ, ГФЗ) с 1744: История. Клейма. Продукция., раздел о 1990–2000-х [years, inscription]: «С 2006 года — Imperial Porcelain 1744 St. Petersburg и орёл»
— Императорский фарфоровый завод — историческая справка в коллекции онлайн, историческая справка [dating]: «В 2005 году по решению акционеров был вновь переименован в «Императорский фарфоровый завод».»
— Victoria and Albert Museum: Teapot and cover, C.28:1, 2-2001, 2001, Marks and inscriptions; dated 2001 [dating]: «A monogram incorporating ''L'', ''MADE IN RUSSIA'' and ''53''(?)»

Проверка: Независимая проверка годов (2026-12-08): 2006–н. в.; источники проверяющего: antique-marks.com, graffantik.ru, theoldstuff.com. Марка используется до сих пор. antique-marks даёт начало 2005, theoldstuff и ГраффАнтик — 2006. Сайт завода (ipm.ru) год смены марки не называет.'
where not exists (select 1 from mark_private_notes where mark_id = (select id from marks where maker_id = (select id from makers where slug = 'lfz') and slug = 'dvuglavyy-orel-ifz-2006') and note = 'Основания фактов (конвейер контента, план 3):
— Dmitry Vinogradov: The Man who Invented Russian Porcelain (выставка 5.12.2020–4.04.2021), текст выставки, о скульптуре «Дмитрий Виноградов» [description]: «Next to the mark of the present-day factory, which reproduces Elizabeth''s double-headed eagle,»
— Фарфор ЛФЗ (ИФЗ, ГФЗ) с 1744: История. Клейма. Продукция., раздел о 1990–2000-х [years, inscription]: «С 2006 года — Imperial Porcelain 1744 St. Petersburg и орёл»
— Императорский фарфоровый завод — историческая справка в коллекции онлайн, историческая справка [dating]: «В 2005 году по решению акционеров был вновь переименован в «Императорский фарфоровый завод».»
— Victoria and Albert Museum: Teapot and cover, C.28:1, 2-2001, 2001, Marks and inscriptions; dated 2001 [dating]: «A monogram incorporating ''L'', ''MADE IN RUSSIA'' and ''53''(?)»

Проверка: Независимая проверка годов (2026-12-08): 2006–н. в.; источники проверяющего: antique-marks.com, graffantik.ru, theoldstuff.com. Марка используется до сих пор. antique-marks даёт начало 2005, theoldstuff и ГраффАнтик — 2006. Сайт завода (ipm.ru) год смены марки не называет.');

commit;
