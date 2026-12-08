-- Сгенерировано scripts/build-reference-content.mjs — не править руками.
begin;

set local lock_timeout = '5s';

-- Словарь

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Фарфор» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', 'И. А. Булавин, В. Д. Синюков', null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Бисквит» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', null, null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/157703/%D0%91%D0%B8%D1%81%D0%BA%D0%B2%D0%B8%D1%82', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/157703/%D0%91%D0%B8%D1%81%D0%BA%D0%B2%D0%B8%D1%82');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Глазурь» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', 'Н. Я. Госин', null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Керамика» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', 'И. А. Булавин, Н. В. Воронов, М. Г. Рабинович', null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/94957/%D0%9A%D0%B5%D1%80%D0%B0%D0%BC%D0%B8%D0%BA%D0%B0', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/94957/%D0%9A%D0%B5%D1%80%D0%B0%D0%BC%D0%B8%D0%BA%D0%B0');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Фаянс» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', 'И. А. Булавин и др.', null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/172005/%D0%A4%D0%B0%D1%8F%D0%BD%D1%81', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/172005/%D0%A4%D0%B0%D1%8F%D0%BD%D1%81');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Майолика» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', null, null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/105741/%D0%9C%D0%B0%D0%B9%D0%BE%D0%BB%D0%B8%D0%BA%D0%B0', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/105741/%D0%9C%D0%B0%D0%B9%D0%BE%D0%BB%D0%B8%D0%BA%D0%B0');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Каменная масса» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', null, null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/92709/%D0%9A%D0%B0%D0%BC%D0%B5%D0%BD%D0%BD%D0%B0%D1%8F', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/92709/%D0%9A%D0%B0%D0%BC%D0%B5%D0%BD%D0%BD%D0%B0%D1%8F');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Ангобы» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', null, null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/63843/%D0%90%D0%BD%D0%B3%D0%BE%D0%B1%D1%8B', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/63843/%D0%90%D0%BD%D0%B3%D0%BE%D0%B1%D1%8B');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Каолин» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', null, null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/93163/%D0%9A%D0%B0%D0%BE%D0%BB%D0%B8%D0%BD', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/93163/%D0%9A%D0%B0%D0%BE%D0%BB%D0%B8%D0%BD');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Полевые шпаты» // Большая советская энциклопедия. 3-е изд. — М.: Советская энциклопедия, 1969–1978', 'А. С. Марфунин', null, 'Советская энциклопедия (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/bse/121914/%D0%9F%D0%BE%D0%BB%D0%B5%D0%B2%D1%8B%D0%B5', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/121914/%D0%9F%D0%BE%D0%BB%D0%B5%D0%B2%D1%8B%D0%B5');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Фарфор» // Энциклопедический словарь Брокгауза и Ефрона (1890–1907)', 'А. К. Крупский; раздел о живописи — А. С—в', null, 'Ф. А. Брокгауз — И. А. Ефрон (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Фритта» // Энциклопедический словарь Брокгауза и Ефрона (1890–1907)', null, null, 'Ф. А. Брокгауз — И. А. Ефрон (электронная версия — dic.academic.ru)', 'https://dic.academic.ru/dic.nsf/brokgauz_efron/109119/%D0%A4%D1%80%D0%B8%D1%82%D1%82%D0%B0', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/109119/%D0%A4%D1%80%D0%B8%D1%82%D1%82%D0%B0');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '«Сервиз» // Толковый словарь живого великорусского языка В. И. Даля', 'В. И. Даль', null, 'электронная версия — dic.academic.ru', 'https://dic.academic.ru/dic.nsf/enc2p/352958', 'book'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dic.academic.ru/dic.nsf/enc2p/352958');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A–Z of ceramics', null, null, 'Victoria and Albert Museum', 'https://www.vam.ac.uk/articles/a-z-of-ceramics', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Chinese blue-and-white ceramics', null, 2024, 'Victoria and Albert Museum', 'https://www.vam.ac.uk/articles/chinese-blue-and-white-ceramics', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.vam.ac.uk/articles/chinese-blue-and-white-ceramics');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bust of Prince Albert, Parian, Minton & Co., 1862 (museum no. 7888-1862)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O77724', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O77724');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Chelsea porcelain factory', null, null, 'Victoria and Albert Museum', 'https://www.vam.ac.uk/articles/the-chelsea-porcelain-factory', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.vam.ac.uk/articles/the-chelsea-porcelain-factory');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase, Rozenburg, 1904 (museum no. C.41-1972)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O87867/vase-kok-j-juriaan', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O87867/vase-kok-j-juriaan');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Stemcup, Zhejiang, 14th century (museum no. FE.18-1970)', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O181929/stemcup-unknown/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O181929/stemcup-unknown/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Mallet Vase, Longquan, Southern Song dynasty, about 1250–1279 (museum no. C.103-1967)', null, null, 'Victoria and Albert Museum', 'http://collections.vam.ac.uk/item/O152675/mallet-vase-vase-unknown/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'http://collections.vam.ac.uk/item/O152675/mallet-vase-vase-unknown/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'A look towards the East', null, null, 'The Wallace Collection', 'https://www.wallacecollection.org/art/collection/a-look-towards-the-east', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.wallacecollection.org/art/collection/a-look-towards-the-east');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Diagnostic Artifacts in Maryland: Historic Ceramics Glossary', null, null, 'Maryland Archaeological Conservation Laboratory (Jefferson Patterson Park & Museum)', 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx', 'archive'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Diagnostic Artifacts in Maryland: Bone China', null, null, 'Maryland Archaeological Conservation Laboratory (Jefferson Patterson Park & Museum)', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx', 'archive'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Diagnostic Artifacts in Maryland: Soft-Paste Porcelain', null, null, 'Maryland Archaeological Conservation Laboratory (Jefferson Patterson Park & Museum)', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/SoftPastePorcelain.aspx', 'archive'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/SoftPastePorcelain.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Diagnostic Artifacts in Maryland: Chinese Hard-Paste Porcelain', null, null, 'Maryland Archaeological Conservation Laboratory (Jefferson Patterson Park & Museum)', 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/ChineseHardPastePorcelain.aspx', 'archive'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/ChineseHardPastePorcelain.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Как создаются фарфоровые изделия: этапы производства', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Производство', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/proizvodstvo/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Что такое фарфор', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/chto-takoe-farfor/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-farfor/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Времен связующая нить: подглазурная роспись на Императорском фарфоровом заводе', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/gallery/podglazurnaya-rospis/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/gallery/podglazurnaya-rospis/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Чем отличается фарфоровая посуда от фаянсовой?', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/chem-otlichaetsya-farforovaya-posuda-ot-fayansovoy/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chem-otlichaetsya-farforovaya-posuda-ot-fayansovoy/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'MEISSEN Porcelain: Recognize originals', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/en/meissen-originals', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/meissen-originals');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'FAQ: porcelain information', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/en/faq-porcelain-information', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/faq-porcelain-information');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'ГОСТ 28389-89. Изделия фарфоровые и фаянсовые. Маркировка, упаковка, транспортирование и хранение', null, 1989, 'Госстандарт СССР (текст — meganorm.ru)', 'https://meganorm.ru/mega_doc/norm_update_01022025/gost_gosudarstvennyj-standart/0/gost_28389-89_mezhgosudarstvennyy_standart_izdeliya.html', 'archive'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://meganorm.ru/mega_doc/norm_update_01022025/gost_gosudarstvennyj-standart/0/gost_28389-89_mezhgosudarstvennyy_standart_izdeliya.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'ГОСТ 13996-93. Плитки керамические фасадные и ковры из них (Приложение Б: термины дефектов)', null, 1993, 'Межгосударственный стандарт (текст — dnaop.com)', 'https://dnaop.com/html/63067_3.html', 'archive'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://dnaop.com/html/63067_3.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Дефекты при изготовлении печных пластинчатых изразцов второй половины XVI–XVIII в. с территории Могилевского Поднепровья', 'Н. П. Шуткова', null, 'Могилёвский государственный университет имени А. А. Кулешова (репозиторий)', 'https://libr.msu.by/bitstream/123456789/15695/1/6655n.pdf', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://libr.msu.by/bitstream/123456789/15695/1/6655n.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Statues of the People: Minton''s Parian Ware Figures', 'Johanna Roethe', 2018, 'The Minton Archive', 'https://www.themintonarchive.org.uk/in-depth-the-statues-of-the-people/', 'archive'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.themintonarchive.org.uk/in-depth-the-statues-of-the-people/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'К вопросу о фарфоровом белье для мастерской Юсупова // Архангельское. Материалы и исследования. Ч. II. К 190-летию фарфорового завода в Архангельском', 'Н. Л. Бережная', 2010, 'ГМУ «Архангельское»', 'https://arhangelskoe.su/upload/iblock/13d/f58e6ubr4a1kwoa7zqb0gwcx7byyr1sc.pdf', 'book'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://arhangelskoe.su/upload/iblock/13d/f58e6ubr4a1kwoa7zqb0gwcx7byyr1sc.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Imperial Porcelain Factory. Objects from the Guriev Service', null, null, 'Государственный Русский музей (Виртуальный Русский музей)', 'https://rusmuseumvrm.ru/data/collections/arts_and_crafts/gurevskiy_serviz/index.php?lang=en', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://rusmuseumvrm.ru/data/collections/arts_and_crafts/gurevskiy_serviz/index.php?lang=en');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Eggshell porcelain', null, null, 'Princessehof National Museum of Ceramics', 'https://princessehof.nl/en/collection/artnouveauartdeco/eggshell-porcelain', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://princessehof.nl/en/collection/artnouveauartdeco/eggshell-porcelain');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Celadon Glaze (Digitalfire Reference Library)', 'Tony Hansen', null, 'Digitalfire', 'https://digitalfire.com/glossary/celadon+glaze', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://digitalfire.com/glossary/celadon+glaze');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История завода: 1950–2000-е годы', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1950-2000e-gody', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1950-2000e-gody');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'L''Heure du Berger (figure group), Vincennes porcelain factory', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O87380/lheure-du-berger-figure-group-vincennes-porcelain-factory', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O87380/lheure-du-berger-figure-group-vincennes-porcelain-factory');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Rhenish Stoneware', null, null, 'Maryland Archaeological Conservation Laboratory', 'https://apps.jefpat.maryland.gov/diagnostic/Stoneware/RhenishStoneware.aspx', 'archive'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Stoneware/RhenishStoneware.aspx');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Mezhyhiria Faience Factory', null, null, 'Internet Encyclopedia of Ukraine', 'https://www.encyclopediaofukraine.com/pages%5CM%5CE%5CMezhyhiriaFaienceFactory.htm', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.encyclopediaofukraine.com/pages%5CM%5CE%5CMezhyhiriaFaienceFactory.htm');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'overglaze (material) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300252619', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300252619');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'transfer printing — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300053922', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053922');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'decalcomania (technique) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300053426', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053426');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'decalcomania paper — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300264053', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300264053');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'lusterware — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300233431', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300233431');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'grisaille — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300053386', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053386');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'camaieu (painting technique) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300411597', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300411597');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'gilding (technique) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300053789', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053789');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Imari ware — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300387164', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300387164');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Chinoiserie — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300021167', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300021167');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'restoration (process) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300053742', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053742');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'pastiche copies — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300404073', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300404073');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'reproductions (derivative objects) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300015643', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300015643');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'monograms — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300010038', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300010038');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'trademarks — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300028776', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300028776');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'openwork — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300253899', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300253899');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'reticulation — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300010247', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300010247');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'sprigging — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300343522', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300343522');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'enamel (fused coating) — Art & Architecture Thesaurus (AAT)', null, null, 'Getty Research Institute', 'https://www.getty.edu/research/vocabularies/aat/300014910', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300014910');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dish, Arita kilns (Imari type), Japan, 1690–1720 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O14572/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bottle, Arita kilns (Imari type), Japan, 1700–1720 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O77858/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O77858/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dish in imitation of Imari ware, Jingdezhen, China, ca. 1715–1725 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O168468/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O168468/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tureen, Meissen porcelain factory, ca. 1735 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O70814/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O70814/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Soup plate, ''Onion Pattern'', Meissen porcelain factory, ca. 1875 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O282818/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O282818/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tea bowl and saucer with ''mother-of-pearl'' lustre, Meissen, ca. 1716–1720 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O190089/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O190089/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup and saucer painted in copper lustre, New Hall, ca. 1820 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O335114/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O335114/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Teapot with Höroldt chinoiserie, Meissen, 1722, decorated 1722–1725 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O333564/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tea bowl and saucer with chinoiserie in the manner of J.G. Höroldt, Meissen, ca. 1723–1725 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O192936/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O192936/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dish with overglaze enamels en grisaille after a European print, China, ca. 1740–1750 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O168436/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O168436/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup and saucer painted en grisaille, Gotha porcelain factory, ca. 1785 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O347075/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O347075/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase painted en camaïeu in purple, Chantilly, ca. 1730 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O345220/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O345220/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate painted in puce camaïeu, Fürstenberg, dated 1758 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O280160/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O280160/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate with crimson en camaïeu, Doccia porcelain factory, ca. 1780 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O278543/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O278543/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dish transfer-printed, print engraved by Robert Hancock, Worcester, 1757 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O185223/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O185223/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Jug transfer-printed in underglaze blue, Worcester, ca. 1770 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O71471/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O71471/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate with transfer-printed and painted decoration, E. D. Honoré, ca. 1844 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O228300/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O228300/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate with lithographic transfer-printed ''Heartsease'' pattern, Wedgwood, 1952 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O170251/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O170251/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Vase made in emulation of the French rococo style, Meissen, ca. 1830 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O124575/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O124575/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plate moulded in slight relief, Worcester, ca. 1770 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O279118/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O279118/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Coffee pot ''Chinois réticulé'', Sèvres, 1832 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O99133/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O99133/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Bowl and cover (écuelle), Sèvres, 1781 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O100096/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O100096/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Dinner plate from the ''Kremlin service'', Imperial Porcelain Factory, 1837–1847 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O251534/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O251534/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Sugar basin and cover with the cipher of Louis-Philippe, Sèvres, 1845–1847 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O71540/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O71540/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Rice dish, Gardner Porcelain Factory, Moscow, ca. 1890–1917 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O98210/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O98210/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Tea bowl with historic riveted repairs, Gardner Porcelain Factory, ca. 1880–1920 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O1263607/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O1263607/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Figurine of Celia, Samson & Cie, Paris, ca. 1880 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O121342/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O121342/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '''Meissen'' teapot, Franklin Mint, 1985 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O9391/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O9391/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cabinet cup, Derby Porcelain factory, ca. 1790 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O71268/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O71268/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Cup and saucer, Swansea, decorated by John Powell in London, 1817–1820 — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O77938/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O77938/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Plaque painted after Raphael''s ''Madonna della Sedia'', Berlin, 19th century — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O344428/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O344428/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Coronet and case (note on portraits copied on Sèvres porcelain plaques) — запись каталога коллекции V&A', null, null, 'Victoria and Albert Museum', 'https://collections.vam.ac.uk/item/O1389071/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://collections.vam.ac.uk/item/O1389071/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Onion Pattern', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/zwiebelmuster-en', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/zwiebelmuster-en');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The story of an icon: the blue onion', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/en/momentodetail/story-of-the-blue-onion', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/momentodetail/story-of-the-blue-onion');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select '300 Years of the Crossed Swords', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/net/momentodetail/300-years-swords', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/net/momentodetail/300-years-swords');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'MEISSEN Color Lab', null, null, 'Staatliche Porzellan-Manufaktur Meissen', 'https://www.meissen.com/en/craft/color-laboratory', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.meissen.com/en/craft/color-laboratory');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The KPM stamp and its history', null, null, 'KPM Königliche Porzellan-Manufaktur Berlin', 'https://www.kpm-berlin.com/en/pages/the-kpm-stamp-and-its-history', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/the-kpm-stamp-and-its-history');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Craftsmanship', null, null, 'KPM Königliche Porzellan-Manufaktur Berlin', 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История завода. 1941–1945', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1941-1945/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1941-1945/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Юбилей кобальтовой сетки', null, 2019, 'Императорский фарфоровый завод', 'https://www.ipm.ru/yubiley-kobaltovoy-setki/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/yubiley-kobaltovoy-setki/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Рождение русского фарфора', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/novosti/rozhdenie-russkogo-farfora/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/novosti/rozhdenie-russkogo-farfora/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Ручная роспись фарфора: секреты мастерства', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Клейма русского фарфора: от императорской мануфактуры до Гжели', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Что такое клеймо на фарфоре и зачем оно нужно?', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/stati-o-farfore/chto-takoe-kleymo-na-farfore-i-zachem-ono-nuzhno/', 'web'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-kleymo-na-farfore-i-zachem-ono-nuzhno/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'October Revolution and porcelain in the 1920s', null, null, 'Imperial Porcelain Manufactory', 'https://ipm-jsc.com/about-ipm/history-of-the-manufactory/october-revolution-and-porcelain-in-the-1920s/', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://ipm-jsc.com/about-ipm/history-of-the-manufactory/october-revolution-and-porcelain-in-the-1920s/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Porcelain for Everyone?', 'Chelsea Butkowski', 2014, 'Cooper Hewitt, Smithsonian Design Museum', 'https://www.cooperhewitt.org/2014/08/11/porcelain-for-everyone/', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.cooperhewitt.org/2014/08/11/porcelain-for-everyone/');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The art of putting Soviet propaganda on porcelain plates', 'Nina Lobanov-Rostovsky', 2017, 'Apollo Magazine', 'https://apollo-magazine.com/?p=568431', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://apollo-magazine.com/?p=568431');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Use Of Ultraviolet Induced Visible-Fluorescence In The Examination Of Museum Objects, Part II (Conserve O Gram 1/10)', null, 2000, 'National Park Service', 'https://www.nps.gov/subjects/museums/upload/01-10_508.pdf', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.nps.gov/subjects/museums/upload/01-10_508.pdf');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Obsolete Fill Materials Found on Ceramics', 'Stephen Koob', 1998, 'Journal of the American Institute for Conservation, vol. 37, no. 1', 'https://cool.culturalheritage.org/jaic/articles/jaic37-01-005_3.html', 'article'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://cool.culturalheritage.org/jaic/articles/jaic37-01-005_3.html');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Супница «Молодёжная», рисунок «Кобальтовая сетка» — описание изделия', null, null, 'Императорский фарфоровый завод', 'https://ipm.ru/product/supnitsa_molodezhnaya_kobaltovaya_setka_art_80_06948_00_1', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://ipm.ru/product/supnitsa_molodezhnaya_kobaltovaya_setka_art_80_06948_00_1');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История фирменного рисунка Императорского фарфорового завода', null, null, 'The Blueprint', 'https://theblueprint.ru/culture/imperial-porcelain-factory-signature-pattern', 'article'::source_kind, 'secondary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://theblueprint.ru/culture/imperial-porcelain-factory-signature-pattern');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'The Crossed Swords — Traditional East Brands', null, null, 'Deutsches Patent- und Markenamt (DPMA)', 'https://www.dpma.de/en/our-office/about-us/history/30-years-of-german-unity/traditional-east-brands/the-crossed-swords', 'web'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.dpma.de/en/our-office/about-us/history/30-years-of-german-unity/traditional-east-brands/the-crossed-swords');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'История завода', null, null, 'Императорский фарфоровый завод', 'https://www.ipm.ru/o_zavode/istoriya_zavoda', 'web'::source_kind, 'primary'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Beaker and saucer, Imperial Porcelain Factory — The Metropolitan Museum of Art', null, null, 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/art/collection/search/207074', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.metmuseum.org/art/collection/search/207074');

insert into reference_sources (title, author, year, publisher, url, kind, reliability)
select 'Edo-Period Japanese Porcelain — Heilbrunn Timeline of Art History', null, null, 'The Metropolitan Museum of Art', 'https://www.metmuseum.org/essays/edo-period-japanese-porcelain', 'museum'::source_kind, 'authoritative'::source_reliability
where not exists (select 1 from reference_sources where url = 'https://www.metmuseum.org/essays/edo-period-japanese-porcelain');

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('belo-siniy-farfor', '«Бело-синий» фарфор', 'blue-and-white porcelain', 'Фарфор с синей подглазурной росписью кобальтом по белому фону; классика китайского фарфора, широко подражаемая в Европе.', '«Бело-синим» называют фарфор, расписанный кобальтом под глазурью по белому фону. Это самое узнаваемое лицо китайского фарфора и один из самых тиражируемых в мире стилей.

## История
По Музею Виктории и Альберта, ранняя бело-синяя керамика появилась ещё в эпоху Тан и имела грубый сероватый черепок. При династии Юань (1279–1368) гончары Цзиндэчжэня в провинции Цзянси усовершенствовали рецептуру массы; кобальт добывали в Юньнани или ввозили с Ближнего Востока. Значительная часть юаньского бело-синего фарфора предназначалась для ближневосточного рынка, а в Европу он в больших количествах пошёл сначала через португальских купцов. Самый узнаваемый продукт ранней европейской торговли — фарфор «краак».

## Подражания
Европейские мастера долго не умели делать фарфор и подражали бело-синей гамме в фаянсе: так появилась дельфтская посуда — оловянно-глазурованная керамика из Нидерландов и Британских островов.

## Что важно коллекционеру
Одна и та же бело-синяя гамма встречается на китайском и европейском фарфоре, на дельфтском фаянсе и на поздних тиражных копиях. Поэтому сначала определяют материал (фарфор или фаянс), затем — подглазурная ли роспись и как она выполнена (кистью или печатью), и только потом обращаются к марке.', (select id from materials where slug = 'farfor'), (select id from techniques where slug = 'ruchnaya-rospis'), 0, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/chinese-blue-and-white-ceramics' order by created_at, id limit 1), 'раздел о династии Юань; начало статьи; раздел о торговле с Европой', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Delftware', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/ChineseHardPastePorcelain.aspx' order by created_at, id limit 1), 'о китайском экспортном фарфоре', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('imari', '«Имари»', 'Imari (Imari ware, Imari style)', 'Японский экспортный фарфор из Ариты и его многочисленные подражания: густой декор подглазурным синим, красной надглазурной краской и золотом.', 'Имари — название порта на западе Японии, через который вывозили фарфор соседних печей Арита. Так в Европе стали называть японский экспортный фарфор конца XVII — XVIII века с характерной палитрой: тёмно-синий кобальт под глазурью, железно-красная надглазурная краска и золото, а также плотный, «парчовый» орнамент, заполняющий почти всю поверхность.

## Как делали

Музей Виктории и Альберта описывает технологию на примере блюда 1690–1720 годов: синие участки писали оксидом кобальта под прозрачной глазурью и обжигали при высокой температуре, а золото, красную и другие эмали наносили и закрепляли последующими низкотемпературными обжигами. На дне этого блюда процарапан инвентарный номер Дрезденского собрания Августа Сильного — японский фарфор имари собирали крупнейшие коллекционеры Европы.

## Подражания

Палитру имари, по словам музея, широко копировали европейские мануфактуры XVIII века. Копировали и в Китае: в Цзиндэчжэне в первой четверти XVIII века (блюдо в собрании музея датировано около 1715–1725 годов) делали фарфор, повторяющий цветовую схему и рисунок японского имари, — такие вещи называют «китайским имари». Позже «имари» превратилось в название стиля, и его использовали многие фабрики.

## Как отличить

Японский оригинал узнают по черепку, тону кобальта, характеру красного и золота, следам подставок на дне; китайские и европейские вещи — по массе, рисунку, маркам. В описании полезно разделять «японский фарфор имари», «китайский имари» и «в стиле имари» — это три разные категории.

## Расхождение в источниках

Справочник Getty относит «Imari ware» к арита-фарфору «с начала XVIII века», а Музей Виктории и Альберта датирует свои образцы имари уже 1690–1720 годами.', (select id from materials where slug = 'farfor'), null, 10, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/' order by created_at, id limit 1), 'Summary description', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O77858/' order by created_at, id limit 1), 'Summary description', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O168468/' order by created_at, id limit 1), 'Summary description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300387164' order by created_at, id limit 1), 'AAT 300387164, scope note', array['definition', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.metmuseum.org/essays/edo-period-japanese-porcelain' order by created_at, id limit 1), 'эссе о японском фарфоре эпохи Эдо', array['definition', 'history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kobaltovaya-setka', '«Кобальтовая сетка»', null, 'Геометрический рисунок из синих перекрещивающихся линий, созданный художницей Анной Яцкевич на Ленинградском фарфоровом заводе в середине 1940-х годов (по истории завода — в 1944 году).', '«Кобальтовая сетка» — самый узнаваемый рисунок советского и современного петербургского фарфора: тонкая синяя решётка из диагональных линий, обычно с золотыми акцентами. По данным самого завода (ныне Императорский фарфоровый завод), узор разработала художница Анна Адамовна Яцкевич в 1944 году, в канун 200-летия предприятия, а в качестве образца взяла сервиз «Собственный», сделанный ещё для императрицы Елизаветы Петровны. Серийно рисунок выпускают с 1950 года. Тексты самого завода здесь расходятся: в описании изделий сказано, что сначала, в 1945 году, сетка Яцкевич была золотой, а кобальтовый вариант появился позже. Точную дату поэтому лучше называть осторожно. В 1958 году чайный сервиз формы «Тюльпан» с «кобальтовой сеткой» получил золотую медаль Всемирной выставки в Брюсселе.

## Что важно коллекционеру

Рисунок выпускается без перерыва уже несколько десятилетий и сегодня наносится более чем на шесть десятков форм, поэтому сам по себе он почти ничего не говорит о возрасте предмета. Датируют такие вещи по клейму на дне (советские марки ЛФЗ и современные марки завода различаются), по форме изделия и по качеству исполнения. Современные изделия — это не новоделы и не подделки, а продолжающийся выпуск, и честное описание должно это различать.

## Как узнать

Сетка образована пересекающимися синими линиями; в узлах и по краю обычно есть золото. Узор существует на разных формах — чайных и кофейных сервизах, вазах, шкатулках. Рисунки «под сетку» других заводов отличаются рисунком решётки и маркой.', (select id from materials where slug = 'farfor'), null, 20, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1941-1945/' order by created_at, id limit 1), 'История завода, 1941–1945', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/yubiley-kobaltovoy-setki/' order by created_at, id limit 1), 'текст акции к 75-летию рисунка', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/novosti/rozhdenie-russkogo-farfora/' order by created_at, id limit 1), 'новость «Рождение русского фарфора»', array['history']::text[]),
  ((select id from reference_sources where url = 'https://ipm.ru/product/supnitsa_molodezhnaya_kobaltovaya_setka_art_80_06948_00_1' order by created_at, id limit 1), 'описание рисунка', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://theblueprint.ru/culture/imperial-porcelain-factory-signature-pattern' order by created_at, id limit 1), 'текст статьи', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('lukovyy-uzor', '«Луковый узор» (Zwiebelmuster)', 'Zwiebelmuster, Blue Onion pattern', 'Классический мейсенский рисунок подглазурным кобальтом по китайским мотивам; «луковицы» на самом деле — стилизованные плоды (по версии мануфактуры — персики и дыни).', '«Луковый узор» — пожалуй, самый известный декор европейского фарфора. Его пишут кобальтом под глазурью: на борту — стилизованные плоды, в центре — стебли бамбука и цветы хризантемы. Мейсенская мануфактура объясняет, что «луковицы» на самом деле изображают персики и дыни (в литературе встречается и версия о гранатах), а название «луковый узор» дала рисунку публика: европейскому глазу стилизованные плоды напомнили лук.

## Происхождение

Узор восходит к восточноазиатским образцам. Музей Виктории и Альберта пишет, что мейсенский вариант основан на китайской тарелке из королевского собрания в Дрездене; однако каталог фонда Meissen Porzellan-Stiftung к 300-летию узора (2023) называет историю об одной китайской тарелке-образце непроверенной легендой. Сама мануфактура датирует появление рисунка по-разному: в одном тексте — «с 1731 года», в другом — «около 1739 года»; тогда же, по её сведениям, был отработан подглазурный синий. Подглазурная синяя роспись, отмечает музей, удешевила мейсенский фарфор и сделала его доступнее, а «Луковый узор» выпускают без перерыва до сих пор.

## Как узнать подлинный Мейсен

С 1888 года, по данным мануфактуры, в основание бамбукового стебля рисунка вписаны маленькие скрещённые мечи — знак, отличающий оригинал от подражаний. На дне стоит марка мечей. Узор копировали многие фабрики Европы, поэтому без марки и без мечей в рисунке предмет следует атрибутировать осторожно: отсутствие мечей в узоре само по себе не доказывает ни раннюю дату, ни подделку.

## Зачем это знать

Из-за огромного тиража и долгой истории узора возраст предмета определяют не по рисунку, а по форме, марке, характеру кобальта и деталям вроде мечей в стебле.', (select id from materials where slug = 'farfor'), null, 30, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.meissen.com/zwiebelmuster-en' order by created_at, id limit 1), 'страница Onion Pattern', array['history', 'identification', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/en/momentodetail/story-of-the-blue-onion' order by created_at, id limit 1), 'статья о «синей луковице»', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O282818/' order by created_at, id limit 1), 'Object history', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O70814/' order by created_at, id limit 1), 'Summary description', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('agitatsionnyy-farfor', 'Агитационный фарфор', 'propaganda porcelain (agitfarfor)', 'Фарфор первых послереволюционных лет с лозунгами, советской символикой и сценами новой жизни, часто расписанный по дореволюционным белым заготовкам.', 'Агитационным фарфором (агитфарфором) называют изделия, которые после 1917 года расписывали на бывшем Императорском, затем Государственном фарфоровом заводе в Петрограде: тарелки, блюда, чашки с лозунгами, советской символикой, изображениями рабочих и вождей. По данным завода, в марте 1918 года он перешёл под опеку Народного комиссариата просвещения, а создание послереволюционного фарфора связано прежде всего с именем Сергея Чехонина; в 1918 году Чехонин пригласил на завод Александру Щекатихину-Потоцкую.

## Двойная марка

На складах завода оставался большой запас белого глазурованного, но не расписанного фарфора. Журнал Apollo отмечает, что на этих заготовках стояли вензели одного из трёх последних императоров; поначалу их закрывали пятном зелёной или чёрной краски, а после 1921 года императорский вензель часто оставляли открытым. Музей Купер-Хьюитт (Смитсоновский институт) описывает, как имена прежних царей на обороте закрашивали, добавляя серп, молот и шестерню. Так возник характерный признак агитфарфора — подглазурная императорская марка (время изготовления «белья») и надглазурная советская (время росписи).

## Что важно знать коллекционеру

Агитфарфор рано стал предметом экспорта: по данным Apollo, сотни предметов отправляли за границу на выставки и ярмарки ради валюты, поэтому многие хранятся в зарубежных собраниях. Тот же журнал предупреждает, что подделок на рынке много. Проверяют совместимость двух марок, характер живописи и шрифтов, состояние надглазурного слоя; поздние росписи по старым заготовкам — отдельный и тонкий вопрос атрибуции.', (select id from materials where slug = 'farfor'), (select id from techniques where slug = 'ruchnaya-rospis'), 40, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://ipm-jsc.com/about-ipm/history-of-the-manufactory/october-revolution-and-porcelain-in-the-1920s/' order by created_at, id limit 1), 'история завода, 1920-е годы', array['history']::text[]),
  ((select id from reference_sources where url = 'https://apollo-magazine.com/?p=568431' order by created_at, id limit 1), 'раздел о заготовках и марках', array['identification', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.cooperhewitt.org/2014/08/11/porcelain-for-everyone/' order by created_at, id limit 1), 'текст статьи', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/' order by created_at, id limit 1), 'раздел о советских клеймах', array['dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('azhurnaya-rabota', 'Ажурная (просечная) работа', 'openwork, pierced decoration (réticulé)', 'Декор из сквозных прорезей, которые вырезают вручную в ещё сыром изделии, образуя сетку, плетёнку или орнамент.', 'Ажурный, или просечной, декор — это сквозные отверстия, которые мастер прорезает в изделии, пока масса ещё не обожжена. Так делают корзины и фруктовницы с решётчатым бортом, ажурные тарелки, крышки, двустенные сосуды. Работа требует большой точности: в берлинской мануфактуре KPM отмечают, что только для ажурного края корзины SCHINKELKORB нужно около 3000 точных надрезов вручную.

## Двустенные сосуды

Высшая сложность — сосуды с двумя стенками, где сквозной является только внешняя. Музей Виктории и Альберта рассказывает о кофейнике севрского сервиза «Chinois réticulé» 1832 года по проекту Гиацинта Ренье: внутренний сосуд точили на круге, внешнюю оболочку формовали в гипсовой форме с направляющими линиями для мастера-просечника, затем части соединяли. Образцом послужила китайская двустенная керамика, продававшаяся в Париже в 1826 году; по данным музея, двустенные сосуды раньше делали также Мейсен, Доччиа и Вустер.

## Как узнать на предмете

Края прорезей у подлинной ручной работы чуть неравномерны, а глазурь затекает в отверстия и скругляет кромку. Ажурные части — зона риска: проверяйте трещины от углов прорезей, отколы перемычек и восстановления.

## Путаница в терминах

Французское réticulé (дословно «сетчатый») на фарфоре обозначает именно сквозную просечку, тогда как английский термин reticulation в справочнике Getty означает сетчатый узор из пересекающихся линий — его можно и просто нарисовать. В описании предмета важно уточнять: прорезь сквозная или рисунок лишь имитирует решётку.', null, null, 50, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300253899' order by created_at, id limit 1), 'AAT 300253899, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship' order by created_at, id limit 1), 'раздел о ручной работе', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O99133/' order by created_at, id limit 1), 'Summary description', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300010247' order by created_at, id limit 1), 'AAT 300010247, scope note', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('angob', 'Ангоб', 'engobe; slip', 'Декоративное покрытие из жидкой глиняной массы, часто другого цвета, наносимое на поверхность керамики; в отличие от глазури — не стекло.', 'Ангоб — декоративное керамическое покрытие, которое наносят на поверхность изделия; БСЭ называет эту операцию ангобированием и упоминает способы нанесения — пульверизацию и поливку. По сути это жидкая глиняная масса, нередко другого цвета, чем черепок.

## Зачем он нужен
Ангоб меняет цвет и фактуру поверхности: светлый слой поверх тёмного черепка, цветные слои для орнамента. По БСЭ, его применяют, в частности, для цветных и двухслойных облицовочных изделий; в художественной керамике посуду, украшенную жидкой глиной, по-английски называют slipware.

## Ловушка терминов
Английское slip означает и ангоб, и литейный шликер: Музей Виктории и Альберта определяет slip как глину, разведённую водой до сливочной консистенции, — ею и украшают, и заливают гипсовые формы. По-русски это разные понятия: ангоб — покрытие, шликер — масса для литья. В переводных каталогах смотрите по контексту.

## Что важно коллекционеру
Ангоб — не глазурь: это глина, а не стекло. На сколе предмета с ангобом обычно видны два слоя — основной черепок и тонкая «рубашка» другого цвета; это помогает понять, как сделана вещь, и не принять ангобное покрытие за окрашенную массу.', null, null, 60, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/63843/%D0%90%D0%BD%D0%B3%D0%BE%D0%B1%D1%8B' order by created_at, id limit 1), 'статья «Ангобы»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Slip', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Slip', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('bele', 'Бельё (неокрашенный фарфор)', 'blanks; white ware', 'Готовый глазурованный, но ещё не расписанный фарфор; его расписывали на том же заводе или продавали сторонним мастерским.', 'Фарфоровым бельём называют готовые белые изделия — обожжённые и покрытые глазурью, но без росписи. Такие заготовки шли в живописные цеха самого завода, а нередко продавались на сторону: расписывать бельё могли частные мастерские, не имевшие собственного производства массы.

## Пример из истории
Хорошо изученный случай — живописная мастерская князя Н. Б. Юсупова в Архангельском. По документам, которые приводит Н. Л. Бережная, в 1818–1820 годах бельё для неё покупали на ведущих заводах Петербурга и Москвы — на Императорском фарфоровом заводе, у Гарднеров и у Попова, — а затем и во Франции; основными поставщиками на протяжении 14 лет были парижская мануфактура Даготи и московская лавка завода Попова. После закрытия мастерской в 1831 году нерасписанный фарфор продолжали хранить в кладовых усадьбы, и до наших дней в музее сохранилось 30 образцов белья.

## Что важно коллекционеру
На белье стоит марка завода, сделавшего изделие, а роспись могла быть выполнена совсем в другом месте и в другое время. Поэтому формула атрибуции нередко звучит как «форма такого-то завода, роспись такой-то мастерской». Марка под глазурью отвечает на вопрос «кто сделал фарфор», но не «кто его расписал».', (select id from materials where slug = 'farfor'), null, 70, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://arhangelskoe.su/upload/iblock/13d/f58e6ubr4a1kwoa7zqb0gwcx7byyr1sc.pdf' order by created_at, id limit 1), 'с. 28–29; с. 29; с. 36', array['history', 'definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('biskvit', 'Бисквит', 'biscuit; bisque', 'Фарфор, оставленный без глазури: матовый, с бархатистой поверхностью; так же называют пористый полуфабрикат после первого обжига.', 'Бисквитом называют неглазурованный фарфор. У слова два значения, и их важно не смешивать.

## Бисквит как готовое изделие
Это фарфор, который сознательно оставили без глазури. Поверхность у него матовая, слегка пористая, по выражению энциклопедии Брокгауза и Ефрона — «весьма приятного» вида; массу для бисквита делали пластичнее, потому что из неё лепили тонкие фигуры. С середины XVIII века из бисквита делали настольные скульптурные группы к дворцовым сервизам — во Франции, Германии, России и Дании. БСЭ ставит первыми немецкие мануфактуры, но Музей Виктории и Альберта связывает введение бисквита для скульптуры с французской мануфактурой Венсен (1751). Лучшими БСЭ считает севрские фигуры по моделям Э. М. Фальконе и копенгагенские по моделям Б. Торвальдсена. Музей Виктории и Альберта отмечает, что бисквит был в моде для украшения столов во Франции и Британии XVIII века.

## Бисквит как стадия производства
На заводе бисквитом называют изделие после первого, утельного обжига — ещё пористое и не покрытое глазурью. Такой предмет на рынок не попадает.

## Что важно коллекционеру
Бисквит не скрывает ни формы, ни следов работы модельщика, поэтому ценится в скульптуре. Но пористая матовая поверхность легко загрязняется, и её чистка — работа реставратора, а не домашнего средства. Не путайте бисквит с парианской массой: у последней, по описанию Музея Виктории и Альберта, поверхность меньше темнеет со временем.', (select id from materials where slug = 'farfor'), null, 80, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/157703/%D0%91%D0%B8%D1%81%D0%BA%D0%B2%D0%B8%D1%82' order by created_at, id limit 1), 'статья «Бисквит», значение II', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Biscuit', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о бисквите', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'о первом обжиге', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O87380/lheure-du-berger-figure-group-vincennes-porcelain-factory' order by created_at, id limit 1), 'описание предмета', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('venzel', 'Вензель (в марке)', 'cipher, monogram', 'Сплетённые или увенчанные короной инициалы — монарха, владельца или мануфактуры — в марке или в декоре предмета.', 'Вензель — орнаментально скомпонованные инициалы. Справочник Getty отмечает, что монограмма часто указывает на владельца или покровителя. На фарфоре вензель встречается в двух ролях.

## Вензель в марке

Императорский фарфоровый завод в Петербурге, по его собственным сведениям, с 1765 года маркировал все изделия вензелем правящего монарха; при Екатерине II это буквы «Е II», обычно подглазурным синим. Пример в собрании Музея Виктории и Альберта — тарелка «Кремлёвского сервиза», заказанного Николаем I в 1837 году: на дне подглазурным синим напечатаны буквы «НI» под короной. Во Франции так же метили королевский заказ: сахарница 1845 года из Севра несёт коронованный вензель Луи-Филиппа.

## Вензель в декоре

Инициалы владельца, вписанные в роспись или выполненные золотом на лицевой стороне, — знак заказа и часто ключ к провенансу. Сервиз с вензелем можно связать с определённой семьёй, дворцом или событием.

## Как читать

Вензель монарха в подглазурной марке указывает на время изготовления фарфорового «белья», а не обязательно росписи. Это особенно важно для агитационного фарфора: по данным журнала Apollo, белые заготовки, которые расписывали после 1917 года, несли вензели одного из трёх последних императоров. Сопоставляйте вензель с годами правления, способом нанесения и стилем декора; вензели легко добавляются поверх глазури и поэтому тоже подделываются.', null, null, 90, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300010038' order by created_at, id limit 1), 'AAT 300010038, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/' order by created_at, id limit 1), 'раздел об императорском фарфоре', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O251534/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O71540/' order by created_at, id limit 1), 'Object history', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://apollo-magazine.com/?p=568431' order by created_at, id limit 1), 'раздел о белых заготовках', array['dating']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda' order by created_at, id limit 1), 'раздел 1762–1801', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.metmuseum.org/art/collection/search/207074' order by created_at, id limit 1), 'описание предмета', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('glazur', 'Глазурь', 'glaze', 'Тонкое стекловидное покрытие на керамике, закреплённое обжигом: защищает черепок от влаги и придаёт блеск.', 'Глазурь — стекловидное покрытие толщиной, по БСЭ, около 0,15–0,3 мм, которое наплавляется на керамику при обжиге. Она делает поверхность гладкой и водонепроницаемой и служит основой или защитой для росписи.

## Виды
Глазури бывают прозрачными и глухими (непрозрачными), бесцветными и окрашенными. По температуре БСЭ делит их на тугоплавкие (1100–1350 °C) и легкоплавкие (900–1100 °C); для фарфора приводятся интервал 1132–1420 °C, для фаянса — 1100–1180 °C, для майолики — 940–1040 °C. Сырые глазури наносят без предварительного сплавления, а легкоплавкие обычно фриттуют — сначала сплавляют в стекло.

## На что смотреть
У фарфора глазурь сплавляется с черепком, а ножку обычно оставляют неглазурованной — по ней удобно оценить массу. У мягкого фарфора глазурь нередко собирается лужицами у ножки. Сетка трещин на глазури — цек или декоративное кракле, — следы стёртости, царапины от приборов — всё это часть «биографии» предмета и помогает отличить честную старую вещь от новодела.

## Подглазурная и надглазурная роспись
Краски, нанесённые до глазури, проходят высокотемпературный обжиг и защищены ею; надглазурные лежат сверху и обжигаются при более низкой температуре — на Императорском фарфоровом заводе это 720–860 °C против 1300–1400 °C для подглазурной росписи.', null, null, 100, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C' order by created_at, id limit 1), 'статья «Глазурь», определение; статья «Глазурь», классификация', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Glaze', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chem-otlichaetsya-farforovaya-posuda-ot-fayansovoy/' order by created_at, id limit 1), 'о донышке', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/SoftPastePorcelain.aspx' order by created_at, id limit 1), 'признаки мягкого фарфора', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/' order by created_at, id limit 1), 'раздел о декорировании', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('grizayl', 'Гризайль', 'grisaille (en grisaille)', 'Одноцветная роспись в серых или чёрно-серых тонах, имитирующая рельеф, гравюру или скульптуру.', 'Гризайлью называют живопись в одном, обычно сером, цвете — оттенками от светлого до тёмного. Справочник Getty отмечает, что приём встречается в станковой живописи, витраже, эмали и на керамике. На фарфоре гризайль давала художнику изысканный, «графический» эффект: сцена выглядит как гравюра или как барельеф.

Удачный пример в собрании Музея Виктории и Альберта — китайское экспортное блюдо 1740–1750-х годов: сюжет из европейской мифологии писали с европейской гравюры, причём чёрной эмалью передавали даже штриховку и точечные тени оригинального оттиска. Музей называет эту манеру en grisaille. Европейские заводы тоже охотно её использовали; в том же собрании — чашка с блюдцем завода в Готе около 1785 года, расписанная гризайлью с золотом.

## Как узнать на предмете

Рисунок выполнен одним серым или чёрным цветом с мягкими переходами светотени; часто его обрамляет золото или цветной фон. Гризайль легко спутать с печатью: у печатного рисунка линии и штрихи механически ровные и повторяются на одинаковых предметах, а у ручной гризайли видны мазки и переходы тона.

## Чем отличается от камаё

Камаё — более широкое понятие: одноцветная роспись в любом цвете (пурпурном, зелёном, красном). Гризайль — её «серый» частный случай.

## Зачем это знать

Тонкая гризайль — показатель высокого уровня живописца; при атрибуции важно отличить её от одноцветной печати или деколи.', null, (select id from techniques where slug = 'ruchnaya-rospis'), 110, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053386' order by created_at, id limit 1), 'AAT 300053386, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O168436/' order by created_at, id limit 1), 'Summary description', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O347075/' order by created_at, id limit 1), 'Brief description', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('dekol', 'Деколь (деколькомания)', 'decal, décalcomanie', 'Готовое печатное изображение на специальной бумаге или плёнке, которое переносят на глазурь и закрепляют обжигом; основной способ промышленного декорирования.', 'Деколь — это картинка, заранее отпечатанная керамическими красками на переводной бумаге. Бумагу смачивают, кладут изображением к изделию, рисунок прилипает к поверхности, а подложку снимают; затем предмет обжигают, и краски вплавляются в глазурь. Способ позволяет быстро получать одинаковый многоцветный декор на тысячах предметов, поэтому массовую столовую посуду украшают именно так.

Деколь выросла из литографии. Эдуар Оноре, возглавлявший одну из крупных парижских фарфоровых мануфактур, брал патенты на литографические приёмы; его тарелка около 1844 года с печатным и дописанным от руки декором хранится в Музее Виктории и Альберта. В XX веке литографическая переводная печать стала обычной для крупных фабрик — в том же собрании есть, например, тарелка Wedgwood 1952 года.

## Как отличить от ручной росписи

Главный инструмент — лупа. Деколь под увеличением распадается на густые мелкие точки или ровную растровую сетку одного тона; у ручной росписи видны отдельные мазки разной длины и плотности. У деколи нет рельефа мазка, повторяющиеся элементы совпадают до мелочей, а на краях картинки иногда заметна граница плёнки. Следует помнить, что фабрики часто совмещали печать и кисть: печатный контур дополняли от руки, а золото наносили отдельно. Такой декор называют комбинированным, и в описании предмета это нужно указывать честно.

## Зачем это знать

От способа декорирования зависит и ценность, и атрибуция: изделие с деколью — продукт тиража, авторская роспись — работа конкретного живописца. Предмет, выдаваемый за «ручную роспись», стоит проверить под лупой.', null, null, 120, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300264053' order by created_at, id limit 1), 'AAT 300264053, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053426' order by created_at, id limit 1), 'AAT 300053426, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/' order by created_at, id limit 1), 'раздел об отличии ручной работы от промышленной', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O228300/' order by created_at, id limit 1), 'Summary description', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O170251/' order by created_at, id limit 1), 'Brief description', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('zavodskaya-marka', 'Заводская марка', 'factory mark, trademark', 'Товарный знак мануфактуры на изделии — символ, буквы или название, которыми завод отличает свою продукцию от чужой и от подделок.', 'Заводская марка — частный и самый важный вид клейма: знак, которым производитель удостоверяет, что предмет сделан у него. Справочник Getty определяет товарный знак как имена, символы, буквы или иные знаки, которые производитель использует, чтобы выделить свои товары среди любых других.

## Зачем мануфактуры вводили марки

История Мейсена показательна. По рассказу самой мануфактуры, когда новый венский завод стал копировать мейсенские изделия, инспектор Иоганн Мельхиор Штейнбрюк в 1722 году предложил ставить на фарфор скрещённые мечи из саксонского курфюршеского герба. Незадолго до этого, по данным Музея Виктории и Альберта, весной—осенью 1722 года на чайниках и сахарницах ставили буквы «M.P.M.». В Берлине знаком мануфактуры стал скипетр из герба курфюршества Бранденбург — его, по словам KPM, пожаловал Фридрих Великий, купив мануфактуру.

## Марка как инструмент датировки

Марки меняются со временем, и эти изменения помогают датировать предмет. Мейсен сообщает, например, что в 1765–1774 годах мечи ставили с точкой (в справочниках границы этого периода называют по-разному), с 1774 года под мечами появилась «звезда Марколини», после 1814 года мазки стали широкими и неровными, а в 1924–1934 годах между клинками ставили «точку Пфайфера». Похожие периоды есть у всех крупных заводов, включая российские.

## На что смотреть

Марку сравнивают с надёжными образцами: рисунок, цвет, способ нанесения (под глазурью или поверх), положение на дне. Но марка — лишь один из признаков. Копиисты XIX века, например фирма Самсона в Париже, по данным V&A, воспроизводили изделия Мейсена, Севра, Челси и других мануфактур и нередко ставили на них марку оригинала. Поэтому сначала оценивают сам предмет, а уже потом — его марку.', null, null, 130, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300028776' order by created_at, id limit 1), 'AAT 300028776, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/net/momentodetail/300-years-swords' order by created_at, id limit 1), 'история мечей по периодам', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564/' order by created_at, id limit 1), 'Summary description и Marks and inscriptions', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'история клейма KPM', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O121342/' order by created_at, id limit 1), 'Summary description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.dpma.de/en/our-office/about-us/history/30-years-of-german-unity/traditional-east-brands/the-crossed-swords' order by created_at, id limit 1), 'история марки', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('zolochenie', 'Золочение (полированное и блестящее золото)', 'gilding; burnished gold / bright (liquid) gold', 'Декор золотом, закреплённый обжигом; на фарфоре различают полированное (матовое после печи) и блестящее, «жидкое» золото, блестящее сразу.', 'Золото на фарфоре — это не краска с золотым пигментом, а настоящий драгоценный металл, нанесённый в виде препарата и закреплённый низкотемпературным обжигом поверх глазури. В практике мануфактур различают два основных вида.

## Полированное золото

Выходит из печи матовым и получает бархатистый блеск только после полировки. В берлинской мануфактуре KPM описывают, как золото либо полируют до высокого блеска агатовым стержнем, миллиметр за миллиметром, либо оставляют матовым, обрабатывая щёткой из стекловолокна. Сочетание полированных и матовых участков позволяло рисовать узоры одним золотом.

## Блестящее («жидкое») золото

Препарат, который блестит сразу после обжига и не требует полировки. Мейсенская мануфактура приписывает его изобретение Генриху Готлобу Кюну и датирует 1827 годом. Блестящее золото быстрее и дешевле в работе, поэтому широко распространилось в массовом производстве XIX–XX веков.

## Как узнать на предмете

Полированное золото выглядит плотным, тёплым, с мягким блеском; на нём часто заметны следы полировки. Блестящее золото — тонкое, зеркальное, иногда с холодноватым латунным оттенком, и стирается заметно быстрее. Потёртость золота по краю и на ручках — нормальный след использования, но свежая яркая позолота на старом по остальным признакам предмете может означать позднее подзолачивание.

## Зачем это знать

Тип и состояние золота помогают датировать вещь и оценить её сохранность; в описании предмета потёртости золота принято указывать отдельно.', null, null, 140, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.meissen.com/en/craft/color-laboratory' order by created_at, id limit 1), 'раздел о препаратах золота', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship' order by created_at, id limit 1), 'раздел о золочении', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053789' order by created_at, id limit 1), 'AAT 300053789, scope note', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kabinetnyy-farfor', 'Кабинетный фарфор (кабинетная чашка, кабинетная тарелка)', 'cabinet ware, cabinet cup / cabinet piece', 'Предметы, сделанные не для стола, а для показа в витрине или кабинете: изысканно расписанные чашки, тарелки, вазы как маленькие произведения искусства.', 'Кабинетными называют фарфоровые предметы, которые с самого начала создавались для любования, а не для использования: чашки с блюдцами, тарелки, небольшие вазы с особенно тонкой живописью, богатым золотом и цветными фонами. Их ставили в застеклённые шкафы-витрины и кабинеты, дарили, собирали.

## Примеры

Музей Виктории и Альберта пишет, что в 1790-х годах фарфоровый завод в Дерби специализировался на тонко расписанных кабинетных чашках; такие вещи предназначались прежде всего для показа, ценились как произведения искусства малой формы и почти никогда не использовались. Медальоны на чашках с определённым бордюром, по книгам образцов завода, должен был писать живописец Джеймс Бэнфорд. В том же собрании — чашки и блюдца из Суонси конца 1810-х годов: музей отмечает, что такие вещи часто служили «кабинетными» — чтобы показать вкус и достаток владельца, хотя некоторыми, возможно, и пользовались.

## Как узнать

Кабинетный предмет обычно единичен или происходит из небольшой серии, а не из большого сервиза; живопись — сюжетная, пейзажная, портретная или тщательные цветы — занимает почти всю видимую поверхность; золото богатое. Следы использования обычно минимальны.

## Зачем это знать

Кабинетный фарфор оценивают как живопись: значение имеют автор росписи, качество, сюжет и сохранность.', (select id from materials where slug = 'farfor'), null, 150, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O71268/' order by created_at, id limit 1), 'Summary description', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O77938/' order by created_at, id limit 1), 'Summary description', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kamayo', 'Камаё (камайё)', 'camaïeu (en camaïeu)', 'Роспись в одном цвете, построенная на нескольких оттенках этого цвета — от светлого до тёмного.', 'Камаё (от франц. camaïeu) — монохромная живопись, в которой изображение строится двумя-тремя градациями одного цвета. В отличие от гризайли, цвет может быть любым: на фарфоре XVIII века особенно любили пурпурный (так называемый пюс), кармин, зелёный, железно-красный.

Примеры в собрании Музея Виктории и Альберта показывают, насколько широко распространился приём: ваза Шантийи около 1730 года расписана в пурпурном камаё, тарелка мануфактуры Фюрстенберг 1758 года — пурпурным камаё с эмалями и золотом, а тарелка флорентийской мануфактуры Доччиа около 1780 года — с фигурами в малиновом камаё.

## Как узнать на предмете

Вся сцена — пейзаж, фигуры, букет — написана оттенками одного цвета, при этом рамки, бордюры и золото могут быть многоцветными. Камаё следует отличать от одноцветной печати: ручная роспись показывает мазки и неравномерность тона, печать — ровные гравюрные штрихи.

## Зачем это знать

Камаё — характерная примета рококо и раннего классицизма, поэтому помогает при датировке и при определении круга мастерских. В описаниях предметов на разных языках встречаются варианты «en camaïeu», «puce camaïeu», «в манере камаё» — это одно и то же явление. Гризайль считают частным, «серым» случаем камаё.', null, (select id from techniques where slug = 'ruchnaya-rospis'), 160, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300411597' order by created_at, id limit 1), 'AAT 300411597, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O345220/' order by created_at, id limit 1), 'Brief description', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O278543/' order by created_at, id limit 1), 'Physical description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O280160/' order by created_at, id limit 1), 'Brief description', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kamennaya-massa', 'Каменная масса', 'stoneware', 'Плотная спекшаяся керамика, близкая к фарфору, но непрозрачная; черепок обычно серый или коричневый и почти без пор.', 'Каменная масса (английское stoneware, в литературе также «каменный товар», «каменная керамика») — керамика, близкая к фарфору по плотности, но непрозрачная. По БСЭ, черепок у неё плотный, почти без пор, обычно серый или коричневый.

## История
В Китае, как отмечает БСЭ, каменная масса появилась раньше фарфора. В Европе БСЭ ведёт её историю с XV века, однако археологи датируют появление настоящей каменной массы в Германии концом XIII века, а соляную глазурь рейнской посуды — XV–XVI веками. С 1880-х годов каменная масса пережила возрождение в посуде, подражавшей стилям XV–XVIII веков. Классические китайские селадоны в большинстве своём — тоже каменная масса: Музей Виктории и Альберта пишет, что китайскую «каменную керамику» с оливково-зелёной глазурью традиционно называют селадоном.

## Как отличить
От фаянса и майолики каменную массу отличает плотность: черепок не впитывает воду и на сколе выглядит спекшимся. От фарфора — непрозрачность: даже тонкая стенка не светится на просвет, а цвет черепка обычно не белый. Отличать важно: «фарфор» и «каменная масса» в описании — разные материалы с разной историей и разным кругом мастерских.', null, null, 170, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/92709/%D0%9A%D0%B0%D0%BC%D0%B5%D0%BD%D0%BD%D0%B0%D1%8F' order by created_at, id limit 1), 'статья «Каменная масса»', array['definition', 'identification', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Stoneware', array['definition']::text[]),
  ((select id from reference_sources where url = 'http://collections.vam.ac.uk/item/O152675/mallet-vase-vase-unknown/' order by created_at, id limit 1), 'описание предмета', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Stoneware/RhenishStoneware.aspx' order by created_at, id limit 1), 'раздел Description', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kaolin', 'Каолин', 'kaolin; china clay', 'Белая тугоплавкая глина из минерала каолинита — основа фарфоровой массы; название — от местности в китайской провинции Цзянси.', 'Каолин — белая глина, состоящая в основном из минерала каолинита. Название, по БСЭ, происходит от местности Каолин (Гаолин, близ Цзиндэчжэня) в провинции Цзянси в Китае. Это главный компонент фарфора: в паре с полевошпатовой породой каолин составляет классическую массу твёрдого фарфора, а по БСЭ он входит и в фаянсовые массы.

## Почему каолин так важен
Именно наличие каолина отличает «настоящий» фарфор от европейских имитаций XVIII века: в старом французском мягком фарфоре, как пишет энциклопедия Брокгауза и Ефрона, каолина не было вовсе. Музей Виктории и Альберта, рассказывая о твёрдом фарфоре, подчёркивает, что Китай обладал обильными запасами обоих компонентов, — европейским заводам пришлось искать их у себя.

## Что это даёт при атрибуции
Сорт каолина и его примеси — прежде всего железо — влияют на цвет черепка. Поэтому оттенок массы (холодный голубоватый, тёплый желтоватый, серый) — один из признаков, по которым специалисты сопоставляют предмет с заводом и периодом. Сам по себе цвет ничего не доказывает, но в сочетании с формой, маркой и росписью помогает отсеять неверные версии.', (select id from materials where slug = 'farfor'), null, 180, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/93163/%D0%9A%D0%B0%D0%BE%D0%BB%D0%B8%D0%BD' order by created_at, id limit 1), 'статья «Каолин»', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Kaolin', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Hard-paste', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о сырье', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kleymo', 'Клеймо', 'mark (factory mark, backstamp)', 'Любой знак на изделии, обычно на дне: марка завода, знак живописца, номера, сортовые и инвентарные пометки.', 'В русской речи «клеймом» называют всё, что стоит на дне или обороте предмета: заводскую марку, вензель, подпись или знак живописца, номера формы и декора, оттиснутые цифры, пометки о сорте, инвентарные номера коллекций. На Императорском фарфоровом заводе подчёркивают, что клеймо может сообщать не только производителя, но и год выпуска, инициалы живописцев и модельмейстеров, сорт, тип декора и номер партии.

## Как читать клеймо

На одном предмете часто несколько знаков, и каждый говорит о своём. Пример из собрания Музея Виктории и Альберта: мейсенская тарелка «Луковый узор» около 1875 года несёт синие скрещённые мечи и оттиснутое число «22». На японском блюде около 1700 года процарапан инвентарный номер Японского дворца в Дрездене — знак того, что вещь была в коллекции Августа Сильного; такое клеймо — уже не про производство, а про провенанс.

Клеймо наносят разными способами: подглазурной краской до политого обжига, надглазурной — после него, оттиском в сырой массе, процарапыванием, печатью. Способ нанесения — важная часть проверки.

## Осторожно

Клеймо — самая подделываемая часть фарфора. Завод отмечает, что некоторые мануфактуры ставили чужие клейма на свои изделия, а надглазурное клеймо подделать проще, чем подглазурное. Знаменитый парижский копиист Самсон, по данным V&A, утверждал, что ставит и свою марку, и марку оригинала, но его собственная марка часто отсутствует. Поэтому клеймо проверяют вместе с массой, формой, живописью и золотом, а не вместо них.

## Терминология

В этом словаре «клеймо» — общее слово для любых знаков, а «заводская марка» — товарный знак производителя.', null, null, 190, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-kleymo-na-farfore-i-zachem-ono-nuzhno/' order by created_at, id limit 1), 'раздел о том, что сообщает клеймо; раздел о подделках', array['definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/' order by created_at, id limit 1), 'Summary description и Marks and inscriptions', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O282818/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O121342/' order by created_at, id limit 1), 'Summary description', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kobalt', 'Кобальт (кобальтовая краска)', 'cobalt blue', 'Синяя керамическая краска на основе оксида кобальта; выдерживает высокотемпературный обжиг и поэтому стала главной краской подглазурной росписи.', 'Кобальт — пигмент на основе оксида кобальта, дающий при обжиге глубокий синий цвет. Его главное достоинство — стойкость к жару: Музей Виктории и Альберта называет кобальтовый синий «самой выносливой и надёжной» подглазурной краской. На Императорском фарфоровом заводе подглазурную роспись наносят на прошедший первый обжиг пористый черепок, затем покрывают глазурью и обжигают при 1300–1400 °C — немногие краски это выдерживают. Китайские мастера традиционно расписывали ещё не обожжённое изделие и обжигали его вместе с глазурью один раз.

## История
Знаменитый китайский бело-синий фарфор расписан кобальтом; по данным Музея Виктории и Альберта, пигмент добывали в провинции Юньнань или ввозили с Ближнего Востока. Энциклопедия Брокгауза и Ефрона уже называет окислы кобальта источником синего цвета в фарфоровых красках. На Императорском фарфоровом заводе, по сведениям самого завода, после 1889 года осваивали новую технику подглазурной росписи, в 1926 году начали её восстанавливать, а в 1969 году художница Н. П. Славина создала рисунки для кобальтовой шелкографии.

## Что важно коллекционеру
Подглазурный кобальт лежит под стеклом глазури: он не стирается и не прощупывается пальцем. Надглазурная синяя краска, напротив, лежит на поверхности. Различать их полезно: подглазурная роспись и подглазурная марка наносятся на заводе до главного обжига, тогда как надглазурный декор мог быть добавлен позже и в другом месте.', (select id from materials where slug = 'farfor'), (select id from techniques where slug = 'ruchnaya-rospis'), 200, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Underglaze', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Cobalt', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/gallery/podglazurnaya-rospis/' order by created_at, id limit 1), 'о подглазурной росписи', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/chinese-blue-and-white-ceramics' order by created_at, id limit 1), 'раздел о династии Юань', array['history']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о красках', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('kostyanoy-farfor', 'Костяной фарфор', 'bone china', 'Английская разновидность фарфора, в массу которой вводят прокалённую костяную золу; отличается особой белизной и просвечиваемостью.', 'Костяной фарфор — английское изобретение рубежа XVIII–XIX веков. Его главная особенность — костяная зола в массе: БСЭ говорит о доле до 50 %, а классическая формула, которую приводят археологи Мэриленда, — 25 % каолина, 25 % корнуолльского камня и 50 % золы. Его появление связывают с фабрикой Споудов: американские археологи пишут, что Джозайя Споуд выпускал его небольшими партиями уже в 1794 году, а название bone china появилось около 1800 года; часть авторов приписывает окончательную формулу его сыну, Споуду-младшему. В английском промышленном обиходе слово china без уточнений означает именно костяной фарфор.

## Как узнать
Костяной фарфор очень белый и необычайно просвечивающий: по наблюдению археологов Мэриленда, свет проходит даже сквозь толстые фрагменты. В ультрафиолетовом свете его глазурь выглядит голубовато-белой — это один из лабораторных признаков.

## Чем отличается
По составу он занимает промежуточное место между твёрдым и мягким фарфором; в советской классификации его относят к мягкому, а американские археологи подчёркивают, что по прочности он превосходит твёрдый. Для атрибуции это ориентир, а не приговор: необычно белая и светящаяся на просвет чашка с английской маркой — повод проверить, не костяной ли это фарфор, тогда как Мейсен и русские заводы XVIII–XIX веков работали с твёрдой массой (на ЛФЗ костяной фарфор освоили только в конце 1960-х годов).', (select id from materials where slug = 'farfor'), null, 210, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/BoneChina.aspx' order by created_at, id limit 1), 'определение и история; состав и признаки', array['definition', 'history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», технический раздел', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья China', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/istoriya_zavoda/1950-2000e-gody' order by created_at, id limit 1), 'раздел о 1960-х годах', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('krakelyur', 'Кракле, кракелюр и цек', 'crackle; crazing', 'Сетка мелких трещин в глазури: цек — дефект от несогласованности глазури и черепка, кракле — тот же эффект, полученный намеренно.', 'Сетку тонких трещин на глазури называют по-разному, и разница важна.

## Цек
Цек — дефект: тонкие волосяные трещины глазури (так их определяет ГОСТ 13996-93). Возникают они, когда глазурь и черепок по-разному сжимаются при остывании: американский глоссарий формулирует это как «глазурь сжимается сильнее черепка». Исследовательница изразцов Н. П. Шуткова называет и производственные причины — недожог и слишком толстый слой глазури, — а также «вторичный» цек, появившийся уже при повторном нагреве в печи.

## Кракле
Кракле — та же сетка, но вызванная намеренно как декоративный эффект; БСЭ упоминает «кракле» среди способов получения декоративных покрытий. 
## Кракелюр
Слово пришло из описания живописи (трещины красочного слоя), но в антикварном обиходе его применяют и к керамике.

## Что важно коллекционеру
Цек сам по себе не доказывает возраст: он мог появиться ещё на заводе. Зато он показателен для мягкого фарфора, глазурь которого, по наблюдению американских археологов, часто покрыта цеком. Трещины глазури впитывают грязь, и её вымывание — задача реставратора.', null, null, 220, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dnaop.com/html/63067_3.html' order by created_at, id limit 1), 'Приложение Б, термины дефектов', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://libr.msu.by/bitstream/123456789/15695/1/6655n.pdf' order by created_at, id limit 1), 'раздел о дефектах глазурного покрытия', array['definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Crazing', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C' order by created_at, id limit 1), 'статья «Глазурь»', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('lyustr', 'Люстр', 'lustre (luster)', 'Тончайшая металлизированная плёнка на глазури, дающая перламутровый, радужный или металлический блеск.', 'Люстром называют декоративное покрытие, которое после обжига образует на глазури тонкий слой с металлическим или перламутровым отливом. Справочник Getty различает две традиции. Первая — старинная ближневосточная техника, известная с IX века или раньше; её прославили испано-мавританская керамика и итальянская майолика. Вторая — более дешёвый способ на основе солей золота и платины, английское изобретение, широко применявшееся на протяжении XIX века.

На фарфоре люстр появился очень рано. В Мейсене одним из первых способов добавить цвет белому фарфору стал перламутровый люстр, связанный с именем Иоганна Фридриха Бёттгера (Böttgerlüster): Музей Виктории и Альберта отмечает, что смесь содержала золото и была крайне дорогой, поэтому люстр чаще встречается небольшими полями — в рамках вокруг гербов, шинуазри и сюжетных сцен. В Англии около 1820 года фарфор расписывали медным люстром — пример есть в собрании того же музея.

## Как узнать на предмете

Люстр меняет цвет в зависимости от угла зрения: от розово-перламутрового до медного или серебристого. Слой очень тонкий и легко стирается, поэтому на ручках, краях и днищах его часто нет. Не путайте люстр с золочением: позолота плотная и однородно жёлтая, люстр — полупрозрачный и переливается.

## Зачем это знать

Сохранность люстра сильно влияет на вид предмета. Небольшие люстровые рамки на раннем мейсенском фарфоре — характерная деталь эпохи, а сплошное перламутровое покрытие чаще говорит о позднем, иногда массовом изделии.', null, null, 230, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300233431' order by created_at, id limit 1), 'AAT 300233431, scope note', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O190089/' order by created_at, id limit 1), 'Summary description', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O335114/' order by created_at, id limit 1), 'Brief description', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('mayolika', 'Майолика', 'maiolica', 'Керамика с цветным пористым черепком под глазурью; в узком смысле — итальянская расписная керамика XV–XVII веков под непрозрачной оловянной глазурью.', 'Слово «майолика» употребляют в двух смыслах. В узком, по БСЭ, это итальянские керамические изделия XV–XVII веков с цветным пористым черепком, расписанные по сырой непрозрачной оловянной глазури. В широком — любая керамика с цветными глазурями на цветном или белом фаянсовом черепке.

## Откуда название
Обычно его выводят от Majolica — старого названия острова Мальорка, через который в Италию ввозили испано-мавританскую керамику; по более новой версии, которую упоминает Музей Виктории и Альберта, — от испанского названия валенсийской люстровой посуды. Музей Виктории и Альберта уточняет, что в Италии XV века так называли привозную испанскую посуду с люстром, а в XVI веке значение расширилось до всей керамики под оловянной глазурью.

## Русская майолика
БСЭ особо выделяет архитектурную майолику Ярославля и Москвы XVII века, а на рубеже XIX–XX веков в декоративной майолике работали М. А. Врубель, В. М. Васнецов, А. Я. Головин и С. В. Малютин.

## Что важно коллекционеру
Майолика — не фарфор: черепок пористый и окрашенный, и на сколе видна глина, а не белая стекловидная масса. Поэтому «фарфором» майолику называть нельзя, даже если роспись и глазурь очень тонкие. В иностранных каталогах ищите также слова faience и delftware — это родственная керамика под оловянной глазурью.', null, null, 240, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/105741/%D0%9C%D0%B0%D0%B9%D0%BE%D0%BB%D0%B8%D0%BA%D0%B0' order by created_at, id limit 1), 'статья «Майолика»; статья «Майолика», русская майолика', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Maiolica', array['definition', 'history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('marka-rospisi', 'Марка росписи (марка художника, живописца)', 'painter''s mark, decorator''s mark', 'Знак, инициалы или подпись живописца, расписавшего предмет, а также служебные знаки декора — рядом с заводской маркой или на самой росписи.', 'Кроме марки завода на фарфоре часто стоит знак того, кто его расписал. В Севре, например, рядом с заводской маркой — переплетёнными буквами L — живописец ставил свою литеру: на супнице 1781 года из собрания Музея Виктории и Альберта синей эмалью написана буква «f», обозначающая живописца Пфайфера. В берлинской KPM, по словам мануфактуры, художник подписывает расписанный им предмет на ножке собственным знаком, и у каждого живописца свой знак; номера обозначают декор, а особые декоры получают номер 99. На российском фарфоре ручной работы, как отмечает Императорский фарфоровый завод, художники тоже оставляли инициалы и другие знаки, по которым можно определить автора.

## Зачем это знать

Марка живописца позволяет связать предмет с конкретным мастером, сопоставить его с документами мануфактуры и другими работами того же художника — это основа атрибуции и важный фактор ценности.

## Подводные камни

Подпись внутри печатного рисунка — это подпись гравёра, а не живописца: так, на вустерском блюде 1757 года инициалы «R H» и дата входят в гравированный портрет. Цифры и буквы на дне не всегда означают художника — это могут быть номера формы, позолотчика, контролёра или пометки сорта; их значение надо проверять по справочникам конкретного завода. Наконец, подпись — такая же мишень для подделки, как и заводская марка: её стоит сопоставить со стилем и качеством самой росписи.', null, (select id from techniques where slug = 'ruchnaya-rospis'), 250, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O100096/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'раздел о подписи художника', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/klejma-russkogo-farfora-i-sssr/' order by created_at, id limit 1), 'раздел о клеймах художников', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O185223/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('mufelnyy-obzhig', 'Муфельный обжиг', 'enamel firing; petit feu; muffle firing', 'Дополнительный низкотемпературный обжиг для закрепления надглазурных красок и золота поверх уже глазурованного изделия.', 'Муфельный обжиг закрепляет то, что нанесено поверх глазури: надглазурную живопись, золото, деколь. Энциклопедия Брокгауза и Ефрона пишет, что «окрашивание по глазури в муфельном огне имеет большое применение для украшения» фарфора; надглазурные краски состоят из окрашивающих окислов и флюса, который при нагреве сплавляет их с поверхностью глазури.

## Температура и палитра
Императорский фарфоровый завод обжигает надглазурные краски при 720–860 °C и отмечает, что именно поэтому их палитра шире, чем у подглазурных, которые должны выдержать 1300–1400 °C. Для закрепления позолоты завод называет третий, или муфельный, обжиг. Во французской традиции различают grand feu и petit feu; Музей Виктории и Альберта пишет, что декор petit feu требовал «дорогого дополнительного эмалевого обжига».

## Что важно коллекционеру
Надглазурная роспись лежит на поверхности: её можно ощутить пальцем, она истирается на краях и в местах контакта, а мейсенская мануфактура прямо оговаривает посудомоечную машину только для белого фарфора и подглазурного декора. Поскольку муфельный обжиг низкий, расписывать готовое белое изделие можно и вне завода-изготовителя: мастерская Н. Б. Юсупова в Архангельском, например, работала на привозном фарфоровом «белье». Поэтому марка под глазурью говорит о заводе, сделавшем изделие, но не обязательно о том, кто и когда его расписал.', null, null, 260, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», раздел о живописи', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/' order by created_at, id limit 1), 'раздел о декорировании', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап декорирования', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Overglaze Enameling', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Grand feu', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/en/faq-porcelain-information' order by created_at, id limit 1), 'ответ о мытье посуды', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://arhangelskoe.su/upload/iblock/13d/f58e6ubr4a1kwoa7zqb0gwcx7byyr1sc.pdf' order by created_at, id limit 1), 'с. 36', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('myagkiy-farfor', 'Мягкий фарфор (фриттовый)', 'soft-paste porcelain; pâte tendre', 'Европейская имитация китайского фарфора на основе стеклянной фритты и белой глины, обжигавшаяся при более низкой температуре, чем твёрдый фарфор.', 'Пока европейцы не знали рецепта китайского фарфора, они имитировали его «мягкой» массой: белая глина смешивалась с добавками, главная из которых — фритта, предварительно сплавленное стекло. Энциклопедия Брокгауза и Ефрона называет старый французский мягкий фарфор pâte tendre, или фриттовым, и подчёркивает, что каолина в нём нет. В английских массах встречались также мыльный камень и костяная зола. Обжигали такую массу при меньшей температуре и меньшее время, чем твёрдую.

## Как узнать
Глазурь мягкая, легко царапается и часто покрыта сеткой цека и следами ножей, у ножки собирается лужицами. На изломе под лупой черепок зернистый, а не стекловидный. В справочниках упоминают, что масса царапается стальным напильником, — но проверять так музейный предмет, разумеется, нельзя. Зато низкий обжиг давал особую сочность надглазурных красок: Собрание Уоллеса объясняет блеск ранних севрских цветов именно мягкой массой.

## Путаница в терминах
В советской технической литературе (БСЭ) «мягким» называют современный фарфор с большим количеством плавней и обжигом до 1300 °C, к нему же относят костяной. Коллекционер под мягким фарфором обычно понимает именно старую фриттовую массу XVIII века.', (select id from materials where slug = 'farfor'), null, 270, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/SoftPastePorcelain.aspx' order by created_at, id limit 1), 'описание массы; описание и признаки', array['definition', 'identification', 'history']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», раздел о мягком фарфоре', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.wallacecollection.org/art/collection/a-look-towards-the-east' order by created_at, id limit 1), 'о красках Севра', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», технический раздел', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('nadglazurnaya-rospis', 'Надглазурная роспись', 'overglaze painting (on-glaze decoration)', 'Роспись, которую наносят поверх уже обожжённой глазури и закрепляют дополнительным, более низкотемпературным обжигом.', 'Надглазурная роспись — самый распространённый способ украсить европейский и русский фарфор цветом. Предмет сначала проходит полный цикл: обжиг черепка, покрытие глазурью, высокотемпературный политой обжиг. Только после этого живописец пишет по гладкой глазури особыми легкоплавкими красками, а затем изделие ещё раз обжигают — при заметно меньшей температуре, чем первый (на Императорском фарфоровом заводе называют диапазон 700–900 °C). Краски вплавляются в поверхность глазури, но остаются над ней.

## Как узнать на предмете

Надглазурные краски лежат на поверхности тонким слоем: при косом свете рисунок иногда виден как чуть иной по блеску, а на выступающих местах, по краю и в зоне частого касания со временем истирается. Палитра у такой росписи широкая — от нежных телесных тонов до насыщенного пурпура, — потому что краскам не нужно выдерживать жар политого обжига. Многоцветные сцены, цветочные букеты, портреты на фарфоре почти всегда выполнены именно так; часто роспись дополняет золото, которое тоже закрепляют низким обжигом.

## Чем отличается от подглазурной

Подглазурная роспись спрятана под стеклом глазури, не стирается и почти всегда ограничена немногими цветами, прежде всего кобальтом. Надглазурная — ярче и тоньше по нюансам, но уязвимее. Многие предметы сочетают обе техники: например, японский фарфор в стиле имари — синий кобальт под глазурью, красный и золото поверх.

## Зачем это знать

Состояние надглазурного слоя — важная часть описания предмета: потёртости золота и красок, следы мытья, подрисовки. Свежая, «слишком новая» роспись на старом по виду предмете — повод присмотреться, не расписан ли он позднее.', (select id from materials where slug = 'farfor'), null, 280, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300252619' order by created_at, id limit 1), 'AAT 300252619, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/' order by created_at, id limit 1), 'раздел о надглазурной росписи', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/' order by created_at, id limit 1), 'Summary description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship' order by created_at, id limit 1), 'раздел о росписи', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('novodel', 'Новодел', 'later reproduction, reissue', 'Позднее воспроизведение старой модели или узора — по старым формам, рисункам или образцам; само по себе не обязательно подделка.', 'Новоделом называют предмет, сделанный значительно позже оригинала, но повторяющий его форму, роспись или марку. Это может быть официальное переиздание заводом исторической модели, тиражная реплика по музейному образцу или вещь из мастерской-копииста.

## Где проходит граница с подделкой

Справочник Getty разделяет понятия: репродукции (reproductions) — копии, сделанные без намерения обмануть; если намерение есть — это подделки. Новодел, честно названный новоделом, — законный предмет со своей ценностью. Проблема возникает, когда его выдают за старый.

## Примеры

В собрании Музея Виктории и Альберта хранится чайник с надписью «Meissen» на дне, выпущенный в 1985 году для Franklin Mint, вероятно на Дальнем Востоке, — копия мейсенского чайника 1730–1750 годов из того же музея; на дне честно указаны и музей, и год. Другой пример — парижская фирма Эдме Самсона, основанная в 1845 году: она копировала Мейсен, Севр, Челси, Дерби и другие мануфактуры; Самсон утверждал, что ставит и свою марку, и марку оригинала, но, по данным V&A, его собственная марка часто отсутствует. Журнал Apollo отмечает, что подделок много и среди советского агитационного фарфора.

## Как распознать

Сравните вес, цвет и просвет массы, качество и манеру живописи, тип золота, характер износа. У новодела потёртости часто «не там», где их оставляет реальное использование, золото слишком яркое, а марка — слишком чёткая или не того вида, что был в эпоху оригинала. Одного признака мало: вывод делают по совокупности.', null, null, 290, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300015643' order by created_at, id limit 1), 'AAT 300015643, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O9391/' order by created_at, id limit 1), 'Brief description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O121342/' order by created_at, id limit 1), 'Summary description', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://apollo-magazine.com/?p=568431' order by created_at, id limit 1), 'заключительная часть статьи', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('ottisk', 'Оттиск (вдавленная марка)', 'impressed mark', 'Знак, вдавленный штампом в ещё сырую массу до обжига: марка завода, цифры, буквы.', 'Оттиск — клеймо, которое не нарисовано и не напечатано, а вдавлено в изделие штампом, пока масса ещё мягкая. После обжига и глазурования он остаётся углублением; Императорский фарфоровый завод описывает такие знаки как рельефы, вдавленные в поверхность предмета.

## Что бывает оттиснуто

Это может быть сама заводская марка или служебные знаки — номера форм, литеры формовщиков, цифры размеров. В собрании Музея Виктории и Альберта есть блюдо для риса фабрики Гарднера рубежа XIX–XX веков со следами оттиснутой заводской марки — имперского орла и названия фабрики кириллицей — и оттиснутой цифрой «3»; на мейсенской тарелке «Луковый узор» около 1875 года рядом с синими мечами стоит оттиснутое число «22».

## Чем полезен оттиск

Его делают на стадии формовки, поэтому позднее, на готовом предмете, его не подделать без повреждения глазури. Оттиск часто сохраняется, когда нарисованная марка стёрта или закрыта, и помогает определить производителя. Цифры формы позволяют сверить предмет с каталогами завода.

## На что смотреть

Края подлинного оттиска скруглены глазурью, которая затекает в углубление. Неглубокий оттиск иногда трудно прочитать — помогает косой свет. Следы шлифовки на месте оттиска или процарапанный поверх знак требуют внимания: это повод выяснить, не пытались ли знак удалить или изменить.', null, null, 300, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-kleymo-na-farfore-i-zachem-ono-nuzhno/' order by created_at, id limit 1), 'раздел о видах клейм', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O98210/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O282818/' order by created_at, id limit 1), 'Marks and inscriptions', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('parianskaya-massa', 'Парианская масса (пэриан)', 'Parian ware; statuary porcelain', 'Неглазурованный высокоспекшийся фарфор для скульптуры, созданный в Англии в 1840-х годах; поверхностью напоминает паросский мрамор.', 'Парианская масса — особый «скульптурный» фарфор, появившийся в Англии в 1840-х годах. Это неглазурованный, гладкий, сильно спекшийся материал; название дано по острову Парос, знаменитому своим мрамором. Архив Минтона пишет, что имя «Parian» придумал Минтон, чтобы подчеркнуть сходство с мрамором, а Музей Виктории и Альберта отмечает, что на открытие рецепта претендовали и Минтон, и Копленд.

## Зачем его придумали
Пэриан меньше, чем неглазурованный костяной фарфор, склонен темнеть и терять цвет, а лить его можно сериями. Так скульптура стала доступной среднему классу: бюсты, статуэтки, уменьшенные копии знаменитых мраморов. Только Минтон, по данным его архива, выпустил с 1846 по 1910 год более 500 моделей фигур.

## Как узнать
Пэриан всегда без глазури, гладкий, по фактуре похож на мрамор — Музей Виктории и Альберта прямо пишет о сходстве поверхностных качеств. Типичный репертуар — бюсты и фигуры по известным мраморным оригиналам; бюст принца Альберта в собрании музея, например, повторяет мрамор К. Марочетти. От фарфорового бисквита пэриан на глаз отличить непросто, поэтому решают марка фабрики, модель и сопоставление с каталогами производителей.', (select id from materials where slug = 'farfor'), null, 310, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O77724' order by created_at, id limit 1), 'описание предмета', array['definition', 'history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.themintonarchive.org.uk/in-depth-the-statues-of-the-people/' order by created_at, id limit 1), 'вводная часть', array['definition', 'history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('pastish', 'Пастиш (подражание старому стилю)', 'pastiche', 'Изделие, сделанное «в духе» более ранней эпохи или мастера: оно заимствует стиль и мотивы, но не копирует конкретный оригинал.', 'Пастишем называют вещь, которая подражает старому стилю, складывая его узнаваемые черты в новое целое. Справочник Getty в строгом смысле относит к пастишам копии, составленные из частей двух или нескольких произведений или дополненные новыми частями. В разговоре о фарфоре слово используют шире: изделие XIX века «в стиле рококо», «во вкусе Мейсена XVIII века», «под Севр».

## Пример

Музей Виктории и Альберта хранит три мейсенские вазы с налепными цветами и живописью «в духе Ватто», которые долго считали работой около 1750 года. Сейчас их датируют 1830-ми годами: выдают стиль живописи, слишком жёсткая и симметричная компоновка цветов и слабая бронзовая оправа. Музей предполагает, что вазы делали для английского рынка, который с 1825 года требовал вещей в стиле рококо около 1750 года. То есть сама мануфактура в XIX веке воспроизводила собственный ранний стиль.

## Чем отличается от новодела и подделки

Пастиш не обязательно обман: это стилевое подражание, часто сделанное открыто и на высоком уровне. Новодел — повторение конкретной старой модели в более позднее время. Подделка — вещь, сделанная или выданная за подлинник другой эпохи или мастерской с целью ввести в заблуждение.

## Как распознать

Смотрите на «чересчур правильные» детали: симметрию там, где оригинал свободен, смешение мотивов разных десятилетий, тип золота, состав красок, оформление марки. Пастиш XIX века сам по себе — интересный и ценный исторический предмет, если он правильно описан и датирован.', null, null, 320, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300404073' order by created_at, id limit 1), 'AAT 300404073, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O124575/' order by created_at, id limit 1), 'Object history', array['dating', 'identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('perevodnaya-pechat', 'Переводная печать', 'transfer printing', 'Перенос гравированного изображения с бумажного оттиска на керамику; способ декорирования, появившийся в Англии в 1750-х годах.', 'Переводная печать — предшественница деколи. Рисунок гравируют на медной доске, печатают с неё оттиск особой керамической краской на тонкой бумаге и прижимают бумагу к изделию; краска остаётся на черепке или глазури, бумагу удаляют, а рисунок закрепляют обжигом. Справочник Getty относит появление метода к Англии 1750-х годов.

Одним из центров печати стал фарфоровый завод в Вустере. В Музее Виктории и Альберта хранится вустерское блюдо 1757 года с печатным портретом короля, гравированным Робертом Хэнкоком, — подпись «R H Worcester» и дата входят в саму гравюру. Там же — вустерский кувшин около 1770 года с печатью подглазурным синим: музей подчёркивает, что завод умел выпускать печатную посуду массово.

## Как узнать на предмете

Печать передаёт язык гравюры: тонкие линии, штриховку, точечные тени. Изображение обычно одноцветное — синее, чёрное, красное, коричневое, — и на однотипных предметах повторяется в точности. Печать бывает подглазурной (тогда рисунок под стеклом глазури) и надглазурной. Иногда поверх печатного контура вручную добавляли цвет — такую раскраску легко принять за полноценную роспись.

## Зачем это знать

Подпись внутри печатного рисунка — подпись гравёра, а не живописца, и не доказывает ручную работу. Отличать печать от росписи нужно и при оценке, и при датировке: литографическая деколь — более поздний этап развития той же идеи.', null, null, 330, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053922' order by created_at, id limit 1), 'AAT 300053922, scope note', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O185223/' order by created_at, id limit 1), 'Brief description и Marks and inscriptions', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O71471/' order by created_at, id limit 1), 'Summary description', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('podglazurnaya-i-nadglazurnaya-marka', 'Подглазурная и надглазурная марка', 'underglaze mark / overglaze mark', 'Два способа нанести клеймо: под глазурью (обычно кобальтом до политого обжига) или поверх глазури после него.', 'Клеймо может оказаться под глазурью или на ней, и от этого зависит, что оно сообщает и насколько ему можно доверять.

## Подглазурная марка

Её ставят на заготовку до политого обжига, чаще всего кобальтовой краской, и затем покрывают глазурью. Так ставят мечи в Мейсене — по словам мануфактуры, вручную, специально обученными мастерами, — и скипетр в берлинской KPM, где его наносят синей подглазурной краской перед глазурованием и вторым обжигом. Линии подглазурного штампа при высокой температуре слегка расплываются. Такая марка фиксирует, где изготовлен сам фарфоровый «белый» предмет.

## Надглазурная марка

Её наносят после основного обжига — краской, золотом или печатью — и закрепляют низким обжигом. Часто это марка росписи: в KPM, по словам мануфактуры, расписанный фарфор с 1803 года дополнительно получает марку росписи; сегодня это «держава», цвет которой указывает на тип декора (красная — цветочная роспись, зелёная — декор без цветов, например золотые отводки, синяя — высокотемпературные краски, чёрная — печатные рисунки).

## Почему важно различать

Сочетание двух марок рассказывает историю предмета: подглазурная — где и когда сделан черепок, надглазурная — где и когда его расписали. Классический пример — советский агитационный фарфор на дореволюционных заготовках. Кроме того, Императорский фарфоровый завод отмечает, что надглазурные клейма подделать проще, чем подглазурные: надглазурную марку можно добавить на старый предмет позже, а подглазурную — нет, без повторного глазурования и обжига.

## Как определить

Проведите по марке пальцем и посмотрите под косым светом: подглазурная лежит под ровным стеклом, надглазурная — на поверхности, иногда с заметным краем слоя или потёртостями.', null, null, 340, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-kleymo-na-farfore-i-zachem-ono-nuzhno/' order by created_at, id limit 1), 'раздел о способах нанесения; раздел о подделках', array['definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/the-kpm-stamp-and-its-history' order by created_at, id limit 1), 'раздел о скипетре и державе', array['history', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/net/momentodetail/300-years-swords' order by created_at, id limit 1), 'о нанесении мечей', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('podglazurnaya-rospis', 'Подглазурная роспись', 'underglaze painting', 'Роспись по неглазурованному черепку, которую затем покрывают глазурью и обжигают при высокой температуре; рисунок оказывается под стеклом глазури.', 'При подглазурной росписи художник работает не по готовой глазури, а по пористому черепку после первого, «утильного» обжига. Затем рисунок покрывают глазурью и отправляют в высокотемпературный обжиг. На Императорском фарфоровом заводе описывают именно такую последовательность: роспись по фарфору после первого обжига около 800 °C и затем обжиг при 1300–1400 °C.

Такой жар выдерживают немногие красители, поэтому классическая подглазурная палитра узкая, а главный её цвет — кобальтовый синий. Мастер пишет «вслепую»: в Мейсене отмечают, что рисунок сначала выглядит тускло-серым и приобретает яркую синеву только после глазурования и обжига. Исправить ошибку на впитывающем черепке почти невозможно.

## История вкратце

Сине-белый фарфор пришёл в Европу из Китая и Японии; в Мейсене подглазурный синий освоили в 1720-е годы, к 1730 году он уже применялся и удешевил изделия. В России подглазурную живопись в мягкой копенгагенской манере, по данным Императорского фарфорового завода, осваивали с помощью датских мастеров: в 1892 году директор завода приобрёл в Дании первые образцы, а после войны, с 1948 года, производство подглазурного декора восстанавливали заново.

## Как узнать на предмете

Рисунок лежит под ровным слоем глазури: поверхность гладкая, мазок не прощупывается, краска не стирается. Контуры часто слегка «плывут» — краситель расходится в глазури при обжиге. Если синий рисунок выступает над глазурью или местами стёрт, перед вами, скорее всего, надглазурная краска синего цвета, а не подглазурный кобальт. Для атрибуции это важно: многие заводские марки ставили именно подглазурным кобальтом, и такую марку труднее подделать.', (select id from materials where slug = 'farfor'), null, 350, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/gallery/podglazurnaya-rospis/' order by created_at, id limit 1), 'описание техники и история на ИФЗ; описание техники', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/zwiebelmuster-en' order by created_at, id limit 1), 'раздел о синей краске', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O70814/' order by created_at, id limit 1), 'Summary description', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/' order by created_at, id limit 1), 'Summary description', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('polevoy-shpat', 'Полевой шпат', 'feldspar; petuntse', 'Распространённый породообразующий минерал; в фарфоровой массе — плавкий компонент, без которого черепок не спекается в просвечивающий фарфор.', 'Полевые шпаты — группа самых распространённых породообразующих минералов, алюмосиликатов натрия, калия и кальция. Щелочные полевые шпаты, по БСЭ, применяются в керамической, стекольной и фарфоро-фаянсовой промышленности.

## Роль в фарфоре
В классической массе твёрдого фарфора полевошпатовая порода — второй компонент рядом с каолином. В европейской литературе её называют китайским словом петунце; Музей Виктории и Альберта определяет его как «плавкую полевошпатовую породу». При обжиге именно этот плавкий компонент связывает частицы глины в плотный стекловидный черепок, а из полевошпатового сырья делают и глазури: американские археологи описывают у китайского фарфора «глянцевую полевошпатовую глазурь».

## Что важно коллекционеру
Сам минерал на предмете не увидишь, но его результат виден: плотный, стекловидный, просвечивающий черепок и глазурь, сросшаяся с массой. Отечественная терминология называет такой фарфор «полевошпатовым» — это синоним твёрдого фарфора в отличие от фриттового и костяного.', (select id from materials where slug = 'farfor'), null, 360, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/121914/%D0%9F%D0%BE%D0%BB%D0%B5%D0%B2%D1%8B%D0%B5' order by created_at, id limit 1), 'статья «Полевые шпаты»; статья «Полевые шпаты», применение', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Hard-paste', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Porcelain', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», технический раздел', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('poliva', 'Полива', 'lead glaze (рус. устар.)', 'Старое русское название глазури, прежде всего на изразцах и гончарной посуде; зелёную поливу называли муравой.', 'Полива — традиционное русское название глазури. БСЭ, рассказывая о русских изразцах XVI–XVII веков, пишет, что глазури «называли также поливой», а зелёную поливу — муравой, отсюда «муравленные» изделия. Слово закрепилось за гончарной керамикой и изразцами; о фарфоре так обычно не говорят.

## Где встречается
В описаниях изразцов, печных кафель, гончарных сосудов и простонародной посуды: «зеленополивной», «полихромная полива», «затёк поливы». Исследователи изразцов XVI–XVIII веков пользуются этим словом как рабочим термином: так, в статье Н. П. Шутковой о могилёвских изразцах разбираются «затёк поливы на поливу» и цек на зеленополивных изделиях.

## Что важно коллекционеру
Если в описании предмета стоит «полива» или «мурава», речь почти всегда о керамике на глиняном, а не фарфоровом черепке. Старая полива на изразцах часто покрыта цеком, местами стёрта или отслоилась — это естественное состояние, а вот слишком свежая и ровная полива на старой вещи — повод присмотреться к реставрации.', null, null, 370, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C' order by created_at, id limit 1), 'статья «Глазурь», о русских изразцах', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://libr.msu.by/bitstream/123456789/15695/1/6655n.pdf' order by created_at, id limit 1), 'раздел о дефектах глазурного покрытия', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('politoy-obzhig', 'Политой обжиг', 'glost firing', 'Обжиг изделия, покрытого («политого») глазурью; у твёрдого фарфора — самый горячий, при котором черепок спекается, а глазурь сплавляется с ним.', 'Политой обжиг — обжиг глазурованного изделия. Название — от «полива», старого слова для глазури. БСЭ различает две схемы: однократный обжиг, когда глазурь наносят на высушенное сырое изделие и обжигают один раз, и двукратный — когда изделие сначала проходит утельный обжиг, а затем «политой».

## Что происходит
У твёрдого фарфора политой обжиг — главный и самый жаркий: Императорский фарфоровый завод называет температуру до +1430 °C, при которой компоненты массы спекаются в единое целое. Энциклопедия Брокгауза и Ефрона подчёркивает, что при обжиге фарфора спекание черепка идёт одновременно с плавлением глазури — поэтому у настоящего фарфора глазурь и масса буквально срастаются. БСЭ даёт для фарфоровых глазурей интервал 1132–1420 °C.

## Что важно коллекционеру
Всё, что нанесено до политого обжига, — подглазурная роспись, кобальтовая марка — защищено глазурью и не стирается. Всё, что нанесено после — надглазурные краски, золото, надглазурные марки, — закрепляется отдельным, более низким муфельным обжигом и со временем может истираться. Поэтому марка под глазурью и марка поверх глазури — разные свидетельства: первую ставят до главного обжига, то есть там, где сделан сам фарфор, а вторую можно нанести и позже, в том числе в другой мастерской.', (select id from materials where slug = 'farfor'), null, 380, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C' order by created_at, id limit 1), 'статья «Глазурь», о способах обжига', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап «Второй обжиг»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о производстве', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/' order by created_at, id limit 1), 'раздел о производстве', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('relef-i-lepnoy-dekor', 'Рельеф и лепной декор', 'moulded relief; applied (sprigged) decoration', 'Объёмное украшение фарфора: рельеф, отформованный вместе с изделием, или отдельно вылепленные и приставленные детали — цветы, листья, маскароны.', 'Объёмный декор на фарфоре бывает двух основных видов. Рельеф формуют сразу вместе с изделием: рисунок вырезан в форме, и он повторяется на каждом оттиске — плетёнка по борту тарелки, рёбра, рокайльные завитки. Лепной (налепной) декор делают отдельно — вручную или в маленьких формочках — и приставляют к ещё сырому изделию на шликере. Справочник Getty описывает такой приём (sprigging) как приставление к основной форме деталей, оттиснутых в формах, для получения рельефа.

## Примеры

В собрании Музея Виктории и Альберта — вустерская тарелка около 1770 года с бортом, отформованным в виде плетёнки, и вустерский кувшин около 1770 года, у которого старомодный рельеф «капустные листья» скрыт печатным декором. Показательна история трёх мейсенских ваз с налепными цветами: их считали работой около 1750 года, но теперь датируют 1830-ми годами — по стилю живописи «в духе Ватто», слишком жёсткой симметричной компоновке цветов и слабой бронзовой оправе.

## Как узнать и на что смотреть

Рельеф ощущается пальцами как часть стенки; лепные детали — как приставленные объёмы, у основания которых иногда видна линия стыка. Налепные цветы и листья — самая хрупкая часть предмета: почти всегда стоит проверить сколы, утраты лепестков и восстановления, особенно под ультрафиолетом.

## Зачем это знать

Характер лепки — пластика, степень проработки, композиция — помогает датировать предмет и отличить ранний образец от позднего подражания.', null, null, 390, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300343522' order by created_at, id limit 1), 'AAT 300343522, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O279118/' order by created_at, id limit 1), 'Physical description', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O124575/' order by created_at, id limit 1), 'Object history', array['dating', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O71471/' order by created_at, id limit 1), 'Summary description', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('restavratsiya-farfora', 'Реставрация фарфора (склейка, вставки, дорисовка)', 'restoration of ceramics', 'Восстановление повреждённого предмета — склейка, восполнение утрат, тонировка и дописывание росписи; на антикварном рынке её важно распознать и указать.', 'Реставрацией называют вмешательство, цель которого — приблизить предмет к исходному виду: склеить черепки, восполнить скол или утраченную деталь мастикой, затонировать шов, дописать роспись и золото. Справочник Getty определяет реставрацию как изменения, приближающие объект к его первоначальному состоянию, и отличает её от консервации — мер, которые только останавливают разрушение.

## Исторические ремонты

Фарфор чинили всегда. В собрании Музея Виктории и Альберта есть чаша фабрики Гарднера рубежа XIX–XX веков с «историческими» ремонтами на металлических скобах. Такие скобы видны сразу и сами по себе стали частью истории вещи.

## Как распознать современную реставрацию

Главный инструмент — ультрафиолетовый фонарь. Служба национальных парков США в методическом листке для музеев пишет, что ультрафиолет полезнее всего именно для выявления прежних ремонтов керамики: многие клеи светятся, и со временем свечение усиливается; в длинноволновом УФ они видны яркими линиями вдоль швов, а вставки часто светятся иначе, чем подлинный черепок. Но там же предупреждают: некоторые реставрационные материалы не флуоресцируют, поэтому не всякий ремонт виден. Статья Стивена Куба в журнале Американского института консервации (1998) добавляет, что УФ может показать лишь сам факт ремонта, финальная окраска или покрытие нередко полностью скрывают шов, а хороший ремонт может звучать так же, как целый предмет, и быть почти невидимым.

Поэтому кроме УФ смотрят на разницу блеска и температуры поверхности (тонировка тёплая и матовее глазури), на «слишком свежее» золото и краски, проверяют на просвет. Звон при лёгком постукивании — ненадёжный признак.

## Зачем это знать

Реставрация не делает предмет «плохим», но меняет его оценку. Честное описание называет все известные ремонты и их характер.', null, null, 400, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300053742' order by created_at, id limit 1), 'AAT 300053742, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.nps.gov/subjects/museums/upload/01-10_508.pdf' order by created_at, id limit 1), 'раздел Ceramics and Glass', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://cool.culturalheritage.org/jaic/articles/jaic37-01-005_3.html' order by created_at, id limit 1), 'раздел о методах исследования', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O1263607/' order by created_at, id limit 1), 'Brief description', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('ruchnaya-rospis', 'Ручная роспись', 'hand painting (freehand painting)', 'Декор, написанный кистью живописца, в отличие от печати и деколи; каждый расписанный вручную предмет немного отличается от другого.', 'Ручной росписью называют декор, который живописец наносит кистью — по глазури (надглазурная роспись) или по черепку под глазурь (подглазурная). На мануфактурах так работают и сегодня: в берлинской KPM подчёркивают, что заранее задаются лишь тема и композиция мотива, а сам рисунок художник пишет от руки, поэтому каждый предмет уникален. На Императорском фарфоровом заводе различают ручной, механизированный и комбинированный способы нанесения декора.

## Как узнать на предмете

Надёжнее всего — лупа. Завод описывает простой признак: деколь под увеличением выглядит как густые мелкие точки одного цвета, а ручная работа — как отдельные длинные мазки с неравномерной окраской. Кроме того, у ручной росписи повторяющиеся элементы (цветы бордюра, листья) чуть различаются, тон «дышит», а на надглазурной живописи иногда прощупывается слой краски. Часто рядом с маркой завода стоит подпись или знак живописца.

## Подводные камни

Многие изделия декорированы комбинированно: печатный контур или деколь дописаны кистью, золото нанесено вручную. Такой предмет нельзя без оговорок называть расписанным вручную. Обратная ситуация тоже бывает: в XIX веке белые заготовки одних фабрик продавали независимым декораторам — Музей Виктории и Альберта приводит пример фарфора из Суонси, расписанного в Лондоне Джоном Пауэллом. Значит, марка завода говорит о том, где сделан черепок, но не всегда о том, кто его расписал.

## Зачем это знать

Ручная роспись, особенно подписная, — один из главных факторов ценности декоративного фарфора; правильное определение способа декорирования — основа честного описания предмета.', null, (select id from techniques where slug = 'ruchnaya-rospis'), 410, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship' order by created_at, id limit 1), 'раздел о ручной росписи', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/' order by created_at, id limit 1), 'раздел о способах нанесения и отличии от деколи', array['definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O77938/' order by created_at, id limit 1), 'Summary description', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('seladon', 'Селадон', 'celadon', 'Прозрачная зеленоватая глазурь на основе оксида железа, обжигаемая в восстановительной среде, и сама керамика с такой глазурью — прежде всего китайская и корейская.', 'Селадоном называют и тип глазури, и покрытую ею керамику. Глазурь прозрачная, окрашена небольшим количеством оксида железа и обжигается при высокой температуре в восстановительной (бедной кислородом) атмосфере печи; оттенки — от оливкового и травянистого до серо-голубого.

## История
Китай производил множество зеленоглазурованных изделий; ими восхищались за сходство с нефритом. Само слово «селадон», как пишет Музей Виктории и Альберта, — позднее «причудливое» название, данное этим вещам европейскими коллекционерами. Один из главных центров — печи Лунцюаня, работавшие, по данным того же музея, с III века н. э. до эпохи Цин; особенно выросло производство при Южной Сун и Юань.

## Что важно коллекционеру
Классические китайские селадоны в большинстве своём — каменная масса, а не фарфор, хотя в обиходе их часто путают. Цвет сам по себе не датирует вещь: печи одного только Лунцюаня работали больше тысячи лет, поэтому атрибуция опирается на массу, форму, обработку ножки и характер глазури, а не на оттенок.', null, null, 420, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O181929/stemcup-unknown/' order by created_at, id limit 1), 'описание предмета', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'http://collections.vam.ac.uk/item/O152675/mallet-vase-vase-unknown/' order by created_at, id limit 1), 'описание предмета', array['history']::text[]),
  ((select id from reference_sources where url = 'https://digitalfire.com/glossary/celadon+glaze' order by created_at, id limit 1), 'определение', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('serviz', 'Сервиз', 'service; set', 'Набор столовой, чайной или кофейной посуды в едином художественном решении; парадные сервизы включали десятки и сотни предметов и скульптуру.', 'Сервиз — набор посуды единого художественного решения: столовый, чайный, кофейный, десертный. Слово пришло из французского; уже в словаре В. И. Даля сервиз определён как «прибор столовой или чайной, кофейной посуды».

## Парадные сервизы
Самые известные — парадные дворцовые сервизы XVIII–XIX веков. Пример — Гурьевский сервиз, созданный на Императорском фарфоровом заводе в 1809–1816 годах: Русский музей называет его первым официальным государственным сервизом царствования Александра I. Работами руководил скульптор Степан Пименов; первоначально сервиз назывался «Русским», или «с изображениями русских костюмов». Среди его предметов Русский музей называет тарелки, ёмкости и холодильники для вина и мороженого, а к дворцовым сервизам, по БСЭ, с середины XVIII века делали и бисквитные скульптурные группы.

## Что важно коллекционеру
Большие сервизы жили долго: Русский музей отмечает, что Гурьевский сервиз постоянно пополнялся новыми предметами взамен утраченных. Поэтому тарелка «из знаменитого сервиза» может быть и оригиналом первых лет, и поздним дополнением — их различают по маркам и деталям росписи.', (select id from materials where slug = 'farfor'), null, 430, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/enc2p/352958' order by created_at, id limit 1), 'статья «Сервиз»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://rusmuseumvrm.ru/data/collections/arts_and_crafts/gurevskiy_serviz/index.php?lang=en' order by created_at, id limit 1), 'вводный текст', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/157703/%D0%91%D0%B8%D1%81%D0%BA%D0%B2%D0%B8%D1%82' order by created_at, id limit 1), 'статья «Бисквит», значение II', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('sort', 'Сорт (отметка брака на марке)', 'quality grade; seconds; Schleifstrich', 'Заводская оценка качества изделия; второй и низшие сорта отмечают особым знаком — цветом штампа или прошлифованными черточками на марке.', 'После обжига фарфор сортируют: Императорский фарфоровый завод выделяет I, II, III сорт и брак, а дефектную продукцию возвращает в переработку. Сорт часто отражён прямо на марке — и это важная информация для коллекционера.

## Как обозначают сорт
- **Россия.** По межгосударственному стандарту ГОСТ 28389-89 маркировка фарфоровых и фаянсовых изделий должна содержать товарный знак и сорт; сорт наносят краской красного цвета для первого сорта и зелёного — для второго (п. 1.4).
- **Мейсен.** Мануфактура объясняет, что шлифовальные отметки на обороте указывают на класс качества: у первого выбора их нет, у второго — одна черта под маркой, у бракованных изделий их несколько. Такая черта — заводской знак, а не повреждение и не признак подделки.

## Что важно коллекционеру
Второй сорт — не подделка и не «брак» в бытовом смысле: это подлинное изделие завода с небольшим дефектом массы, глазури или росписи. Но это обстоятельство честно указывают в описании, потому что оно влияет на оценку предмета. Помните также, что правила маркировки менялись: ГОСТ 1989 года не описывает практику, скажем, XIX века.', (select id from materials where slug = 'farfor'), null, 440, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://meganorm.ru/mega_doc/norm_update_01022025/gost_gosudarstvennyj-standart/0/gost_28389-89_mezhgosudarstvennyy_standart_izdeliya.html' order by created_at, id limit 1), 'п. 1.2; п. 1.4', array['definition', 'identification', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/en/meissen-originals' order by created_at, id limit 1), 'раздел о шлифовальных отметках', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап контроля', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('tverdyy-farfor', 'Твёрдый фарфор', 'hard-paste porcelain', '«Настоящий» фарфор из каолина и полевошпатовой породы, обожжённый при 1200–1450 °C: очень плотный и прочный, с глазурью, сплавленной с черепком.', 'Твёрдым, или «настоящим», называют фарфор китайского типа: каолин плюс плавкая полевошпатовая порода, которую в старой литературе зовут петунце. Его масса беднее флюсами и богаче глинозёмом, чем у мягкого, поэтому спекается лишь при очень высоком жаре — Музей Виктории и Альберта даёт интервал 1200–1450 °C, БСЭ — до 1450 °C. Результат — твёрдый, прочный, стекловидный черепок.

## Как узнать
Глазурь у твёрдого фарфора глянцевая и буквально срастается с массой, а не лежит отдельной плёнкой. Сам черепок нередко имеет лёгкий голубоватый или сероватый оттенок (так его описывают и археологи Мэриленда для китайского фарфора, и Императорский фарфоровый завод). На сколе он гладкий, стекловидный, без зернистости, характерной для мягкого фарфора.

## Зачем это знать
Мейсен и русский фарфор XVIII–XIX веков — твёрдый фарфор, а английские заводы середины XVIII века и Севр до освоения твёрдой массы (около 1770 года) работали с мягкой. Поэтому если предмет с «саксонской» маркой сделан из мягкой массы, это серьёзный повод усомниться в атрибуции.', (select id from materials where slug = 'farfor'), null, 450, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Hard-paste', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», технический раздел', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/ChineseHardPastePorcelain.aspx' order by created_at, id limit 1), 'Identification', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-farfor/' order by created_at, id limit 1), 'виды фарфора', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('yaichnaya-skorlupa', 'Тонкостенный фарфор («яичная скорлупа»)', 'eggshell porcelain; Eierschaalporselein', 'Фарфор с исключительно тонкими, просвечивающими стенками; самый известный европейский пример — «яичная скорлупа» фабрики Розенбург в Гааге (с 1899–1900 годов).', '«Яичной скорлупой» называют фарфор, стенки которого настолько тонки, что напоминают скорлупу яйца.

## Розенбург
Самый знаменитый европейский пример — продукция гаагской фабрики Розенбург. По данным Музея Виктории и Альберта, фабрика была основана в 1883 году и расцвела под руководством художественного директора Й. Юриана Кока, занявшего пост в 1895 году. В 1899 году Кок ввёл Eierschaalporselein — «фарфор-яичную скорлупу», представленный на Парижской выставке следующего года. Тонкость достигалась литьём из шликера: так массе можно было придать и экстравагантные формы модерна. Национальный музей керамики Принсессехоф пишет, что с 1900 года фабрика добилась с этим фарфором международного успеха; для неё характерна роспись цветами, птицами и насекомыми в мягких тонах с асимметричной, «японской» композицией. Среди живописцев — Сам (Самюэл) Схеллинк: его роспись на вазе 1904 года по рисунку Кока хранится в Музее Виктории и Альберта. По составу, как отмечает этот музей, масса Розенбурга почти совпадала с английским костяным фарфором.

## Что важно коллекционеру
Такой фарфор крайне хрупок, и сохранность решает почти всё: волосяные трещины, сколы края, реставрация — главное, что проверяют при осмотре. Сама по себе тонкость стенки не указывает на конкретный завод — её нужно подтверждать маркой, формой и характером росписи.', (select id from materials where slug = 'farfor'), null, 460, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O87867/vase-kok-j-juriaan' order by created_at, id limit 1), 'описание предмета', array['history', 'definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://princessehof.nl/en/collection/artnouveauartdeco/eggshell-porcelain' order by created_at, id limit 1), 'текст раздела', array['history', 'identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('utelnyy-obzhig', 'Утельный обжиг', 'biscuit firing; bisque firing', 'Первый, сравнительно низкотемпературный обжиг неглазурованного изделия: черепок становится прочным, но остаётся пористым и готов к глазурованию.', 'Утельный обжиг (на Императорском фарфоровом заводе пишут «утильный») — первый обжиг отформованного и высушенного изделия до нанесения глазури. Его цель — не спечь массу, а окончательно удалить влагу и придать заготовке прочность, чтобы она не размокла при глазуровании. После него фарфор остаётся пористым; такой полуфабрикат на заводе называют бисквитом.

## Температура
Императорский фарфоровый завод в описании этапов производства называет «до +900 °C», в статье о подглазурной росписи — 800 °C; энциклопедия Брокгауза и Ефрона для слабого обжига перед глазурованием приводит около 800 °C. Цифры зависят от массы и печи, но во всех источниках утельный обжиг заметно «холоднее» основного.

## Зачем это знать
На европейских заводах после утельного обжига на пористый черепок наносят подглазурную роспись, в том числе кобальтом, и глазурь; затем следует политой обжиг. Понимание этой последовательности помогает читать предмет: подглазурная роспись лежит под стеклом глазури и прошла самый жаркий обжиг, надглазурная — сверху. Английские тексты называют этот этап biscuit firing; Музей Виктории и Альберта описывает изделие на этой стадии как глину, которую обожгли, «чтобы она стала твёрдой», но ещё не глазуровали и не расписали.', (select id from materials where slug = 'farfor'), null, 470, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап «Первый обжиг»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о производстве', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/94957/%D0%9A%D0%B5%D1%80%D0%B0%D0%BC%D0%B8%D0%BA%D0%B0' order by created_at, id limit 1), 'статья «Керамика», раздел «Производство К.»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/the-chelsea-porcelain-factory' order by created_at, id limit 1), 'о стадиях производства', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('farfor', 'Фарфор', 'porcelain', 'Белая спекшаяся керамика из каолина, кварца и полевого шпата, обожжённая при высокой температуре: в тонком слое просвечивает, при ударе звенит.', 'Фарфор — самый плотный и благородный вид тонкой керамики. Массу составляют каолин (белая глина), кварц и полевой шпат; при высокотемпературном обжиге она спекается в черепок, который не пропускает ни воду, ни газ. Отсюда главные приметы: тонкая стенка на просвет светится, край чашки при лёгком ударе отвечает чистым звоном, а водопоглощение у фарфора, по данным Императорского фарфорового завода, около 0,2 % против 9–12 % у фаянса.

## Немного истории
Родина фарфора — Китай. В Европе секрет твёрдого фарфора открыли в Саксонии: БСЭ называет И. Ф. Бётгера (при содействии Э. В. Чирнхауза) и 1710 год, когда в Мейсене основали первый в Европе фарфоровый завод. В России завод в Петербурге основан в 1744 году, а способ делать твёрдый фарфор из отечественного сырья около 1747 года нашёл Д. И. Виноградов.

## Что важно коллекционеру
Внешне фарфор легко спутать с фаянсом и каменной массой, поэтому атрибуция начинается с черепка: посмотрите на просвет, осмотрите неглазурованную ножку или скол, послушайте звук. Дальше — разновидность (твёрдый, мягкий, костяной) и только потом марка и роспись: без верного материала датировка по клейму легко уводит в сторону.', (select id from materials where slug = 'farfor'), null, 480, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/144015/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», определение и исторический очерк; статья «Фарфор», исторический очерк', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chto-takoe-farfor/' order by created_at, id limit 1), 'определение', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chem-otlichaetsya-farforovaya-posuda-ot-fayansovoy/' order by created_at, id limit 1), 'раздел о водопоглощении', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('farforovaya-miniatyura', 'Фарфоровая миниатюра (живопись по фарфору)', 'porcelain painting, painted porcelain plaque', 'Станковая по характеру живопись надглазурными красками на фарфоровых пластинах, вазах и предметах — часто копии известных картин и портреты.', 'Живописью по фарфору, или фарфоровой миниатюрой, называют тонкую, детально проработанную роспись, которая по замыслу приближается к станковой картине. Чаще всего это пластины (плакетки) в раме, медальоны на кабинетных чашках и вазах, портреты, копии знаменитых полотен. Пишут надглазурными эмалевыми красками в несколько приёмов с повторными обжигами в муфельной печи.

## Примеры

В Музее Виктории и Альберта хранится берлинская пластина XIX века, расписанная эмалевыми красками: миниатюра по «Мадонне в кресле» Рафаэля из палаццо Питти во Флоренции. Тот же музей упоминает, что портреты королевы Виктории копировали на фарфоровых пластинах в Севре и в 1846 году они были подарены королеве Луи-Филиппом. На дербиских кабинетных чашках 1790-х годов медальоны, по книгам образцов завода, должен был расписывать живописец Джеймс Бэнфорд (музей называет его автором росписи предположительно).

## Как оценивать

Важны качество рисунка и тональных переходов, сохранность красочного слоя, подпись живописца, марка завода на обороте пластины. Нужно убедиться, что изображение написано от руки, а не напечатано и дописано: под лупой ручная живопись видна как мазки с неравномерным тоном, печать — как точки или ровный растр. Белые пластины и заготовки иногда расписывали независимые художники вне завода, поэтому марка изготовителя пластины ещё не означает, что живопись выполнена на той же мануфактуре.

## Зачем это знать

Фарфоровая миниатюра ценится прежде всего как живопись: имя мастера, сложность сюжета и сохранность значат здесь больше, чем сама форма предмета.', (select id from materials where slug = 'farfor'), (select id from techniques where slug = 'ruchnaya-rospis'), 490, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O344428/' order by created_at, id limit 1), 'Physical description', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O1389071/' order by created_at, id limit 1), 'Summary description, примечание о портретах', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.kpm-berlin.com/en/pages/manufactory-porcelain-craftsmanship' order by created_at, id limit 1), 'раздел о росписи', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/ruchnaya-rospis-farfora-sekrety-masterstva/' order by created_at, id limit 1), 'раздел об отличии ручной работы', array['identification']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('farforovaya-plastika', 'Фарфоровая пластика (бисквитная скульптура)', 'porcelain figures; biscuit sculpture', 'Фарфоровая скульптура — статуэтки, группы, бюсты; глазурованная и расписанная либо неглазурованная, из бисквита или парианской массы.', 'Фарфоровой пластикой называют скульптуру из фарфора: статуэтки, многофигурные группы, бюсты, настольные композиции. Она бывает глазурованной и расписанной — как знаменитые мейсенские фигуры, которые, по Музею Виктории и Альберта, копировал, например, английский завод Челси, — и неглазурованной, бисквитной.

## Бисквитная скульптура
С середины XVIII века из бисквита делали настольные скульптурные группы к дворцовым сервизам — во Франции, Германии, России и Дании; для скульптуры бисквит ввела французская мануфактура Венсен (по Музею Виктории и Альберта — в 1751 году). Лучшими БСЭ называет севрские фигуры по моделям Э. М. Фальконе и копенгагенские по моделям Б. Торвальдсена. В XIX веке в Англии появилась парианская масса, сделавшая скульптуру доступной среднему классу.

## Как это сделано
Фигуру редко отливают целиком. Детали формуют в гипсовых формах или отливают из шликера, а затем собирают; на мануфактурах этим занимались специальные мастера-сборщики (repairers) — по Музею Виктории и Альберта, они собирали фигуру из частей, оттиснутых в гипсовых составных формах, зачищали швы и добавляли детали.

## Что важно коллекционеру
Смотрите на качество сборки и проработку деталей, на утраты тонких частей (пальцев, цветов, кружев) и их реставрацию. Одна модель могла выпускаться долго, поэтому датировку дают марка, номер модели, масса и манера росписи, а не сюжет.', (select id from materials where slug = 'farfor'), null, 500, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/157703/%D0%91%D0%B8%D1%81%D0%BA%D0%B2%D0%B8%D1%82' order by created_at, id limit 1), 'статья «Бисквит», значение II', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/the-chelsea-porcelain-factory' order by created_at, id limit 1), 'о продукции завода', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Repairers', array['definition', 'identification']::text[]),
  ((select id from reference_sources where url = 'https://www.themintonarchive.org.uk/in-depth-the-statues-of-the-people/' order by created_at, id limit 1), 'вводная часть', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O87380/lheure-du-berger-figure-group-vincennes-porcelain-factory' order by created_at, id limit 1), 'описание предмета', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('fayans', 'Фаянс', 'faience (рус.); earthenware', 'Тонкая керамика с белым мелкопористым черепком под глазурью: не просвечивает и впитывает заметно больше воды, чем фарфор.', 'Фаянс в русской терминологии — плотные мелкопористые, обычно белые изделия тонкой керамики. От фарфора, по БСЭ, он отличается прежде всего большей пористостью и водопоглощением — до 9–12 %; Императорский фарфоровый завод для сравнения называет у фарфора около 0,2 %. Название — от итальянского города Фаэнцы, одного из центров керамики.

## Как отличить от фарфора
Фаянс не просвечивает даже в тонком месте, звук у него глуше. Решает черепок: на сколе или неглазурованном участке он матовый и пористый, а не стекловидный.

## Ловушка терминов
В западной литературе faience — это керамика под непрозрачной оловянной глазурью, родственная майолике и дельфтской посуде (так её определяют и Музей Виктории и Альберта, и американские археологи). То, что по-русски называют фаянсом, в английском чаще описывается как earthenware или creamware; БСЭ отмечает роль английских мастеров во главе с Дж. Уэджвудом в его совершенствовании. Читая иностранный каталог, сверяйте, какой из двух материалов имеется в виду.

## Немного истории
В Российской империи среди ранних фаянсовых заводов — Межигорье под Киевом (основано в 1798 году по Энциклопедии Украины; БСЭ называет 1799 год) и завод А. Я. Ауэрбаха в Домкине (1809, по БСЭ).', null, null, 510, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/172005/%D0%A4%D0%B0%D1%8F%D0%BD%D1%81' order by created_at, id limit 1), 'статья «Фаянс»; статья «Фаянс», исторический раздел', array['definition', 'identification', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/chem-otlichaetsya-farforovaya-posuda-ot-fayansovoy/' order by created_at, id limit 1), 'о просвечиваемости', array['identification']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Faience', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.encyclopediaofukraine.com/pages%5CM%5CE%5CMezhyhiriaFaienceFactory.htm' order by created_at, id limit 1), 'статья Mezhyhiria Faience Factory', array['history', 'dating']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('formovka', 'Формовка', 'forming; moulding; jiggering', 'Придание фарфоровой массе формы изделия: на гончарном круге, на станке с шаблоном, оттиском в гипсовых формах или литьём.', 'Формовкой называют все способы придать массе форму будущего изделия. Для фарфора исторически сложилось несколько приёмов.

## Способы
- **Станок с шаблоном (калибром).** Энциклопедия Брокгауза и Ефрона называла формовку на вращающихся станках с калибром «употребительнейшим способом» для фарфора. В английской терминологии такие станки — jiggers and jolleys; по Музею Виктории и Альберта, на них делают столовую посуду на керамических фабриках.
- **Формовка из более сухой массы** на полуавтоматах — так на Императорском фарфоровом заводе делают плоские изделия.
- **Оттиск в гипсовой форме**: влажную массу вдавливают в форму (англ. press moulding). Так формуют и детали — ручки, носики.
- **Гончарный круг**, на котором заготовку вытягивают вручную, используется реже.
- **Литьё жидкой массы** — см. «Шликерное литьё».

Сложные изделия и фигуры собирают из отдельно отформованных частей; на европейских мануфактурах этим занимались специальные мастера-сборщики (англ. repairers), собиравшие фигуру из частей, оттиснутых в гипсовых составных формах.

## Что важно коллекционеру
Способ формовки виден по предмету: следы круга, швы от составной формы, места прилепа ручек. Они помогают отличить ручную работу XVIII–XIX веков от поздней механизированной и проверить, соответствует ли техника заявленной эпохе.', (select id from materials where slug = 'farfor'), null, 520, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/142478/%D0%A4%D0%B0%D1%80%D1%84%D0%BE%D1%80' order by created_at, id limit 1), 'статья «Фарфор», о формовке', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/' order by created_at, id limit 1), 'раздел о формовке', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап формовки', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Jiggers and jolleys; статья Repairers', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Press Molded', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('fritta', 'Фритта', 'frit', 'Предварительно сплавленная (или спечённая) стекловидная масса; основа старого мягкого фарфора и компонент многих глазурей.', 'Фритта — стекловидный состав, богатый кремнезёмом, который заранее спекают или сплавляют, а затем измельчают. Энциклопедия Брокгауза и Ефрона называет её главной составной частью теста «мягкого французского или фриттового фарфора». Американские археологи описывают ту же идею проще: в мягких массах вместо каолина иногда использовали «порошковую фритту — измельчённое стекло».

## Фриттование глазурей
Второе применение — глазури. Компоненты глазури предварительно сплавляют, чтобы они вступили в химическое соединение; операцию называют фриттованием, стеклованием или прожариванием. По БСЭ, легкоплавкие глазури обычно фриттуют, а тугоплавкие часто наносят сырыми.

## Что важно коллекционеру
Слово «фриттовый» в описании фарфора — указание на старую мягкую массу XVIII века (ранний Севр, английские заводы), а не на «настоящий» каолиновый фарфор. Такие предметы иначе стареют: глазурь мягче, быстрее покрывается царапинами и цеком, а черепок на сколе зернистый. Это помогает отличить ранний фриттовый фарфор от более поздних повторений тех же форм на твёрдой массе.', (select id from materials where slug = 'farfor'), null, 530, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/brokgauz_efron/109119/%D0%A4%D1%80%D0%B8%D1%82%D1%82%D0%B0' order by created_at, id limit 1), 'статья «Фритта»', array['definition', 'history']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/SoftPastePorcelain.aspx' order by created_at, id limit 1), 'описание массы', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Fritting', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/79713/%D0%93%D0%BB%D0%B0%D0%B7%D1%83%D1%80%D1%8C' order by created_at, id limit 1), 'статья «Глазурь»', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('shinuazri', 'Шинуазри', 'chinoiserie', 'Европейский декоративный стиль XVIII века, изображающий воображаемый, сказочный Китай; на фарфоре — сценки с «китайцами» в экзотических садах.', 'Шинуазри (от франц. chinois — «китайский») — не копия китайского искусства, а европейская фантазия о Востоке. Справочник Getty определяет его как стиль европейского и американского декоративного искусства, отражающий причудливые и поэтические представления о Китае, сложившиеся по рассказам путешественников и по привозным азиатским вещам.

## Шинуазри на фарфоре

Лучший пример — Мейсен 1720-х годов. Музей Виктории и Альберта рассказывает, что до прихода живописца Иоганна Грегориуса Хёрольдта в 1720 году мануфактура с трудом справлялась с цветным декором; Хёрольдт разработал новые краски и ввёл китайские фигурные сцены — Китай в них предстаёт сказочной страной с экзотическими пейзажами и нарядными жителями, занятыми досугом. Более тысячи эскизов таких сюжетов собраны в его альбоме, начатом в 1723–1724 годах («кодекс Шульца»), а к 1730 году он руководил 46 живописцами шинуазри. Сцены нередко обрамляли железно-красными, люстровыми и золотыми рамками.

## Как узнать

Персонажи в «восточных» одеждах, зонтики, пагоды, птицы и цветы, но построенные по законам европейского рисунка — с перспективой, светотенью, жанровой занимательностью. Этим шинуазри отличается от подлинного китайского или японского декора и от подражаний имари, которые повторяют реальную восточную схему.

## Зачем это знать

Ранние мейсенские шинуазри — один из вершинных разделов европейского фарфора, и их много копировали позже, в том числе в XIX веке. Стиль живописи, палитра, рамки и марка помогают отличить раннюю работу от позднего подражания.', null, null, 540, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300021167' order by created_at, id limit 1), 'AAT 300021167, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564/' order by created_at, id limit 1), 'Summary description', array['history', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O192936/' order by created_at, id limit 1), 'Summary description', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('shlikernoe-lite', 'Шликерное литьё', 'slip casting', 'Способ формования: жидкую фарфоровую массу (шликер) заливают в пористую гипсовую форму, которая впитывает воду, и на стенках нарастает черепок.', 'Шликер — жидкая фарфоровая масса, получаемая при смешивании измельчённого сырья с водой. При литье её заливают в гипсовую форму: гипс впитывает влагу, на стенках нарастает слой массы нужной толщины, а лишний шликер сливают. Так, по описанию Императорского фарфорового завода, отливают полые изделия; БСЭ упоминает отливку в гипсовых формах из керамического шликера, в том числе на конвейерных линиях.

## Где применяется
Литьём делают полые изделия и фигуры; сложные статуэтки, по описанию Императорского фарфорового завода, собирают из отдельно отлитых деталей. Музей Виктории и Альберта отмечает, что многие «промышленные» и современные изделия целиком сформованы из шликера в гипсовых формах, а нидерландская фабрика Розенбург получала свой знаменитый сверхтонкий фарфор именно литьём.

## Что важно коллекционеру
Литьё позволяет повторять модель сериями, поэтому одна и та же форма может выпускаться десятилетиями. Отсюда правило: дату предмета определяет не форма, а сочетание марки, массы и росписи. У полых литых вещей стоит осмотреть внутреннюю поверхность и швы сборки — они многое говорят о технике изготовления.', (select id from materials where slug = 'farfor'), null, 550, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.ipm.ru/stati-o-farfore/kak-sozdayutsya-farforovye-izdeliya/' order by created_at, id limit 1), 'этап подготовки массы', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.ipm.ru/o_zavode/proizvodstvo/' order by created_at, id limit 1), 'раздел о литье', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://dic.academic.ru/dic.nsf/bse/94957/%D0%9A%D0%B5%D1%80%D0%B0%D0%BC%D0%B8%D0%BA%D0%B0' order by created_at, id limit 1), 'статья «Керамика», раздел «Производство К.»', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/a-z-of-ceramics' order by created_at, id limit 1), 'статья Slip', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/HistoricCeramics/Glossary.aspx' order by created_at, id limit 1), 'статья Slip Casting', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('eksportnyy-kitayskiy-farfor', 'Экспортный китайский фарфор', 'Chinese export porcelain', 'Фарфор, который китайские мастерские делали специально для иностранных рынков — Ближнего Востока, Европы, позже Америки.', 'Экспортным называют китайский фарфор, сделанный специально для иностранных покупателей. По Музею Виктории и Альберта, бело-синий фарфор пошёл туда в больших количествах сначала через португальских купцов, а ещё раньше юаньские мастера работали на ближневосточный рынок. Археологи Мэриленда подчёркивают, что такой фарфор делали именно под европейский рынок, а позже Северная Америка, начав прямую торговлю с Китаем, ввозила большие партии кантонского бело-синего фарфора.

## Основные группы
- **Краак** — по определению американских археологов, первый китайский фарфор, массово производившийся на экспорт; бело-синий; ножки у него часто шершавые, со следами песка.
- **Кантонский фарфор** с характерными вариантами бордюра; в археологических комплексах Северной Америки его датируют в основном 1785–1853 годами.
- **«Розовое семейство»** (famille rose) — по названию розовых надглазурных эмалей.
- **Батавия** — изделия с коричневой глазурью снаружи.

## Как узнать
Китайский фарфор, по описанию тех же археологов, имеет стекловидную плотную массу с лёгким голубоватым или бледно-серым оттенком и глянцевую полевошпатовую глазурь, сросшуюся с черепком. По их же данным, торговля с Китаем достигла пика в начале XIX века и после 1830 года пошла на спад; к рубежу XIX–XX веков кантонский фарфор на американском рынке во многом вытеснили японский, французский и немецкий фарфор. Для коллекционера важно отличать экспортные изделия от сделанных для внутреннего рынка Китая, а также от европейских подражаний — по массе, глазури, обработке ножки и стилю росписи.', (select id from materials where slug = 'farfor'), null, 560, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://apps.jefpat.maryland.gov/diagnostic/Porcelain/ChineseHardPastePorcelain.aspx' order by created_at, id limit 1), 'о китайском экспортном фарфоре; о фарфоре краак; о кантонском фарфоре; признаки', array['definition', 'history', 'identification', 'dating']::text[]),
  ((select id from reference_sources where url = 'https://www.vam.ac.uk/articles/chinese-blue-and-white-ceramics' order by created_at, id limit 1), 'раздел о торговле с Европой', array['history']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

with ins as (
insert into glossary_terms (slug, term_ru, term_original, short_def_ru, body_ru, material_id, technique_id, sort_order, status)
values ('emalevye-kraski', 'Эмаль (надглазурные эмалевые краски)', 'enamel colours, overglaze enamels', 'Легкоплавкие стекловидные краски, которыми пишут по глазури; при низкотемпературном обжиге они сплавляются с её поверхностью.', 'В разговоре о фарфоре «эмалью» или «эмалевыми красками» называют краски надглазурной росписи. По сути это тонко измельчённое легкоплавкое стекло, окрашенное оксидами металлов. Художник пишет ими по глазури, а затем предмет обжигают при сравнительно низкой температуре, и краска сплавляется со стекловидной поверхностью. Справочник Getty описывает эмаль как полупрозрачное или непрозрачное стекловидное покрытие, которое наносят на металл, стекло или керамику и закрепляют обжигом.

## Немного истории

Создание надёжной палитры было для ранних европейских мануфактур отдельным открытием. По данным Музея Виктории и Альберта, в Мейсене до прихода живописца Иоганна Грегориуса Хёрольдта в 1720 году с цветным декором справлялись плохо, а в 1720-е годы он разработал новые эмалевые краски и приёмы. Мейсенская мануфактура сообщает, что в 1725 году Хёрольдт составил базовую палитру из 16 огнестойких надглазурных красок. На японском фарфоре в стиле имари, как отмечает тот же музей, красный, золото и другие эмали наносили и закрепляли последующими низкотемпературными обжигами поверх подглазурного синего.

## Как узнать на предмете

Эмалевые краски лежат на глазури, и некоторые из них образуют заметный выпуклый слой. На местах износа эмаль стирается или скалывается.

## Не путать

Эмалью также называют технику по металлу (перегородчатая, расписная эмаль). В словаре фарфора речь идёт именно о надглазурных красках.', null, (select id from techniques where slug = 'emal'), 570, 'review'::reference_status)
on conflict (slug) do nothing
returning id)
insert into glossary_sources (term_id, source_id, locator, supports)
select ins.id, v.source_id, v.locator::text, v.supports::text[]
from ins cross join (values
  ((select id from reference_sources where url = 'https://www.getty.edu/research/vocabularies/aat/300014910' order by created_at, id limit 1), 'AAT 300014910, scope note', array['definition']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O333564/' order by created_at, id limit 1), 'Summary description', array['history']::text[]),
  ((select id from reference_sources where url = 'https://www.meissen.com/en/craft/color-laboratory' order by created_at, id limit 1), 'раздел о красках', array['history']::text[]),
  ((select id from reference_sources where url = 'https://collections.vam.ac.uk/item/O14572/' order by created_at, id limit 1), 'Summary description', array['definition']::text[])
) as v (source_id, locator, supports)
on conflict (term_id, source_id) do nothing;

commit;
