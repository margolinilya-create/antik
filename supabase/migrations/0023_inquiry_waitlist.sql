-- Лист ожидания: «Сообщить, если предмет в резерве освободится».
alter type inquiry_type add value if not exists 'waitlist';
