-- Product images bucket + policies
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- Public read
drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
  on storage.objects for select
  using (bucket_id = 'product-images');

-- Authenticated staff/owner upload (JWT must be Clerk-linked)
drop policy if exists "product_images_staff_upload" on storage.objects;
create policy "product_images_staff_upload"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and (
      public.is_owner()
      or public.has_staff_perm('products')
    )
  );

drop policy if exists "product_images_staff_update" on storage.objects;
create policy "product_images_staff_update"
  on storage.objects for update
  using (
    bucket_id = 'product-images'
    and (public.is_owner() or public.has_staff_perm('products'))
  );

drop policy if exists "product_images_staff_delete" on storage.objects;
create policy "product_images_staff_delete"
  on storage.objects for delete
  using (
    bucket_id = 'product-images'
    and (public.is_owner() or public.has_staff_perm('products'))
  );

-- Safer: block non-owners from setting role to owner via update
-- (profiles_update_own already freezes role; owner_all still needed for owner)
