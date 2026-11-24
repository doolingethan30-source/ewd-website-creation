-- Nov 2026 pricing: R179 / R349 / R749, AI credits right-sized so every plan stays profitable.
-- Free and guests 10, Starter 100, Pro 200, Business 400 credits a month. Safe to run more than once.
update public.plan_limits set
  ai_credits = case plan when 'guest' then 10 when 'free' then 10 when 'starter' then 100 when 'pro' then 200 when 'business' then 400 else ai_credits end;
