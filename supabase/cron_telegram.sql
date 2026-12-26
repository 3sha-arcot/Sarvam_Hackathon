-- Sends reminders on Telegram. Vercel's free plan only runs timers once a day, so the database runs this one.
-- Paste into the Supabase SQL editor, after replacing the two values in capitals. Don't commit them.
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule('kal-pakka-telegram', '* * * * *', $$
  select net.http_post(
    url := 'https://YOUR-SITE/api/telegram/tick',
    headers := jsonb_build_object('authorization', 'Bearer YOUR_CRON_SECRET')
  );
$$);

-- To stop it: select cron.unschedule('kal-pakka-telegram');
