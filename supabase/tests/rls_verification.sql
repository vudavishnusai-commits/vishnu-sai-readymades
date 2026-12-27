-- ============================================================================
-- RLS Security Verification Suite (Non-destructive — always rolls back!)
-- Run in Supabase SQL Editor or psql AFTER applying schema.sql and 001_*.sql.
-- Never uses real production personal data.
-- ============================================================================

begin;

-- Create synthetic auth users (User A, User B, Admin)
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'rls-user-a@test.invalid'),
  ('22222222-2222-2222-2222-222222222222', 'rls-user-b@test.invalid'),
  ('33333333-3333-3333-3333-333333333333', 'rls-admin@test.invalid')
on conflict (id) do nothing;

insert into public.admin_users (user_id, role) values
  ('33333333-3333-3333-3333-333333333333', 'owner')
on conflict (user_id) do nothing;

insert into public.categories (slug, name, image_url) values
  ('rls-test-cat', 'RLS Test Category', '/images/mens-shirts.jpg')
on conflict (slug) do nothing;

insert into public.products (slug, name, category_slug, price) values
  ('rls-test-prod', 'RLS Test Shirt', 'rls-test-cat', 1999)
on conflict (slug) do nothing;

-- Seed User A alert & enquiry using elevated setup context
insert into public.wishlist_alerts (user_id, product_id, product_name, alert_type, consent_given)
select '11111111-1111-1111-1111-111111111111', id, name, 'price_drop', true
from public.products where slug = 'rls-test-prod';

insert into public.enquiries (user_id, product_name, enquiry_type, quantity, estimated_total)
values ('11111111-1111-1111-1111-111111111111', 'RLS User A Enquiry', 'whatsapp_product', 1, 1999);

-- 1) ANON checks: can read catalog, CANNOT read enquiries/alerts, CANNOT write products
set local role anon;
do $$
declare
  c integer;
begin
  select count(*) into c from public.products where slug = 'rls-test-prod';
  assert c = 1, 'FAIL: anon should read products';

  begin
    perform * from public.enquiries;
    raise exception 'FAIL: anon must not SELECT enquiries';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.products (slug, name, category_slug, price)
    values ('evil', 'Evil', 'rls-test-cat', 1);
    raise exception 'FAIL: anon must not INSERT products';
  exception when insufficient_privilege then null;
  end;

  begin
    insert into public.enquiries (user_id, product_name, enquiry_type, quantity, estimated_total)
    values ('11111111-1111-1111-1111-111111111111', 'Spoofed', 'whatsapp_product', 1, 100);
    raise exception 'FAIL: anon must not spoof user_id on enquiry insert';
  exception when check_violation or insufficient_privilege then null;
  end;
end $$;

-- 2) USER B checks: CANNOT read/update/delete User A's records or reassign ownership
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
do $$
declare
  c integer;
begin
  select count(*) into c from public.wishlist_alerts where user_id = '11111111-1111-1111-1111-111111111111';
  assert c = 0, 'FAIL: User B must not see User A wishlist_alerts';

  select count(*) into c from public.enquiries where user_id = '11111111-1111-1111-1111-111111111111';
  assert c = 0, 'FAIL: User B must not see User A enquiries';

  delete from public.wishlist_alerts where user_id = '11111111-1111-1111-1111-111111111111';
  get diagnostics c = row_count;
  assert c = 0, 'FAIL: User B must not delete User A wishlist_alerts';

  begin
    insert into public.wishlist_alerts (user_id, product_id, product_name, alert_type, consent_given)
    select '11111111-1111-1111-1111-111111111111', id, name, 'price_drop', true
    from public.products where slug = 'rls-test-prod';
    raise exception 'FAIL: User B must not insert wishlist_alert owned by User A';
  exception when insufficient_privilege or check_violation then null;
  end;

  begin
    insert into public.admin_users (user_id, role)
    values ('22222222-2222-2222-2222-222222222222', 'owner');
    raise exception 'FAIL: User B must not self-escalate to admin';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 3) USER A checks: CAN read own record, CANNOT change ownership to User B
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
do $$
declare
  c integer;
begin
  select count(*) into c from public.wishlist_alerts where user_id = '11111111-1111-1111-1111-111111111111';
  assert c >= 1, 'FAIL: User A must read own wishlist_alerts';

  begin
    update public.wishlist_alerts
    set user_id = '22222222-2222-2222-2222-222222222222'
    where user_id = '11111111-1111-1111-1111-111111111111';
    raise exception 'FAIL: User A must not reassign ownership';
  exception when insufficient_privilege then null;
  end;
end $$;

-- 4) ADMIN checks: CAN read all enquiries/alerts and manage catalog
set local request.jwt.claims = '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
do $$
declare
  c integer;
begin
  select count(*) into c from public.enquiries;
  assert c >= 1, 'FAIL: Admin should read enquiries';
  select count(*) into c from public.wishlist_alerts;
  assert c >= 1, 'FAIL: Admin should read wishlist_alerts';
  update public.products set price = 2199 where slug = 'rls-test-prod';
  get diagnostics c = row_count;
  assert c = 1, 'FAIL: Admin should update products';
end $$;

rollback;
