-- Add explicit subcategory column for Sari-Sari items (nullable for silog/inumin)
alter table public.products
  add column if not exists subcategory text
  check (
    subcategory is null
    or subcategory in ('drinks', 'noodles', 'pantry', 'personal_care', 'laundry')
  );

-- Backfill existing sari_sari items based on current classification rules.
-- Check laundry and personal_care before pantry so "Olive Oil" in shampoo stays in personal_care.
update public.products
set subcategory = case
  when lower(name || ' ' || description) ~ '(surf|downy|detergent|fabric|laundry)' then 'laundry'
  when lower(name || ' ' || description) ~ '(cream silk|palmolive|shampoo|conditioner|safeguard|soap|colgate|toothpaste|tingi kit)' then 'personal_care'
  when lower(name || ' ' || description) ~ '(kopiko|nescafe|great taste|milo|energen|nestea|bear brand|milk drink|chocomilk|coffee|iced tea|cereal drink)' then 'drinks'
  when lower(name || ' ' || description) ~ '(lucky me|pancit canton|mami|batchoy|lomi|noodle|pasta|mac & cheese|baked mac)' then 'noodles'
  else 'pantry'
end
where category = 'sari_sari'
  and subcategory is null;

-- Ensure non-sari_sari rows stay null
update public.products
set subcategory = null
where category <> 'sari_sari'
  and subcategory is not null;

create index if not exists idx_products_subcategory
  on public.products (subcategory)
  where subcategory is not null;

notify pgrst, 'reload schema';
