-- Run after your existing schema + owner_profiles setup.
-- The Edge Function alone may call this RPC using the service_role key.
create or replace function public.create_customer_order(
 p_customer_name text,p_customer_phone text,p_order_type text,
 p_delivery_area text,p_delivery_address text,p_payment_method text,
 p_customer_notes text,p_items jsonb
) returns jsonb language plpgsql security definer
set search_path=public,pg_temp as $$
declare
 v_order_id uuid; v_order_number bigint; v_subtotal numeric(10,2):=0;
 v_delivery numeric(10,2):=0; v_item jsonb; v_product public.products%rowtype;
 v_qty integer;
begin
 if length(trim(coalesce(p_customer_name,'')))<2 or length(p_customer_name)>100 then raise exception 'Invalid customer name'; end if;
 if trim(coalesce(p_customer_phone,'')) !~ '^[6-9][0-9]{9}$' then raise exception 'Invalid 10-digit Indian mobile number'; end if;
 if p_order_type not in ('delivery','pickup') then raise exception 'Invalid order type'; end if;
 if p_order_type='delivery' then
  if p_delivery_area not in ('Nizampet','Bachupally','Pragathi Nagar') then raise exception 'Delivery area not supported'; end if;
  if length(trim(coalesce(p_delivery_address,'')))<8 then raise exception 'Complete delivery address required'; end if;
  if p_payment_method<>'cash_on_delivery' then raise exception 'Choose cash on delivery'; end if;
  v_delivery:=50;
 else
  if p_payment_method<>'cash_on_pickup' then raise exception 'Choose cash on pickup'; end if;
 end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>20 then raise exception 'Invalid cart'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  if v_qty<1 or v_qty>20 then raise exception 'Invalid quantity'; end if;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_available=true for share;
  if not found or v_product.selling_price<=0 then raise exception 'Food item unavailable'; end if;
  v_subtotal:=v_subtotal+v_product.selling_price*v_qty;
 end loop;
 insert into public.orders(customer_name,customer_phone,order_type,delivery_area,delivery_address,delivery_charge,subtotal,total,payment_method,payment_status,status,customer_notes)
 values(trim(p_customer_name),trim(p_customer_phone),p_order_type,p_delivery_area,case when p_order_type='delivery' then trim(p_delivery_address) else null end,v_delivery,v_subtotal,v_subtotal+v_delivery,p_payment_method,'pending','new',left(coalesce(p_customer_notes,''),500))
 returning id,order_number into v_order_id,v_order_number;
 for v_item in select value from jsonb_array_elements(p_items) loop
  v_qty:=(v_item->>'quantity')::integer;
  select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_available=true;
  insert into public.order_items(order_id,product_id,product_name,quantity,unit_price,unit_food_cost,line_total)
  values(v_order_id,v_product.id,v_product.name,v_qty,v_product.selling_price,v_product.food_cost,v_product.selling_price*v_qty);
 end loop;
 return jsonb_build_object('order_id',v_order_id,'order_number',v_order_number,'subtotal',v_subtotal,'delivery_charge',v_delivery,'total',v_subtotal+v_delivery);
end; $$;
revoke all on function public.create_customer_order(text,text,text,text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.create_customer_order(text,text,text,text,text,text,text,jsonb) to service_role;

do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='orders') then alter publication supabase_realtime add table public.orders; end if;
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='order_items') then alter publication supabase_realtime add table public.order_items; end if;
end $$;
