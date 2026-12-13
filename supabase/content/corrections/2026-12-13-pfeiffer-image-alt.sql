-- Correct the description of the existing illustration, without changing its dating or attribution.
-- MEISSEN: https://www.meissen.com/en/momentodetail/300-years-swords
-- The 1924–1934 Pfeiffer dot is between the blades; the earlier dot mark is different.
update public.mark_images
set alt_ru = 'Синие скрещённые мечи Мейсена с точкой между клинками — марка 1924–1934 годов'
where id = '40b82348-05d4-4992-9508-d0673037c13a'
  and alt_ru = 'Синие скрещённые мечи Мейсена с точкой между рукоятями — марка 1924–1934 годов';
