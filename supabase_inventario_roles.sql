-- Ejecutar en SQL Editor después de supabase_catalogo_fotos.sql y supabase_roles_usuarios.sql.
-- Los productos públicos siguen visibles mediante catalogo_inventario.
create or replace function public.inventario_usuario_actual(p_token text)
returns uuid language sql security definer set search_path=public,extensions,pg_temp
as $$
  select u.id from public.sesiones_usuarios s join public.usuarios u on u.id=s.usuario_id
  where s.token_hash=encode(digest(coalesce(p_token,''),'sha256'),'hex')
    and s.expira_en>now() and s.contrasena_hash=u.contrasena
    and lower(trim(u.rol)) in ('administrador', 'empleado')
  limit 1
$$;
revoke all on function public.inventario_usuario_actual(text) from public,anon,authenticated;

create or replace function public.listar_inventario_sistema(p_token text)
returns table(codigo integer,nombre text,cantidad integer,precio numeric,descripcion text,imagen_url text)
language plpgsql security definer set search_path=public,extensions,pg_temp
as $$
begin
  if public.inventario_usuario_actual(p_token) is null then raise exception 'Sesión inválida'; end if;
  return query select i.codigo,i.nombre,i.cantidad,i.precio,i.descripcion,i.imagen_url
    from public.inventario i order by i.codigo desc;
end
$$;

create or replace function public.guardar_inventario_sistema(p_token text,p_codigo integer,p_nombre text,p_cantidad integer,p_precio numeric,p_descripcion text,p_imagen_url text)
returns integer language plpgsql security definer set search_path=public,extensions,pg_temp
as $$
declare id_producto integer;
begin
  if public.inventario_usuario_actual(p_token) is null then raise exception 'Se requiere una sesión válida de administrador o empleado'; end if;
  if length(trim(coalesce(p_nombre,'')))<2 or p_cantidad is null or p_cantidad<0 or p_precio is null or p_precio<0 then
    raise exception 'Datos de producto inválidos';
  end if;
  if p_codigo is null then
    insert into public.inventario(nombre,cantidad,precio,descripcion,imagen_url)
    values(trim(p_nombre),p_cantidad,p_precio,coalesce(p_descripcion,''),nullif(trim(coalesce(p_imagen_url,'')),''))
    returning codigo into id_producto;
  else
    update public.inventario set nombre=trim(p_nombre),cantidad=p_cantidad,precio=p_precio,
      descripcion=coalesce(p_descripcion,''),imagen_url=nullif(trim(coalesce(p_imagen_url,'')),'')
    where codigo=p_codigo returning codigo into id_producto;
    if id_producto is null then raise exception 'Producto inexistente'; end if;
  end if;
  return id_producto;
end
$$;

create or replace function public.eliminar_inventario_sistema(p_token text,p_codigo integer)
returns integer language plpgsql security definer set search_path=public,extensions,pg_temp
as $$
declare id_producto integer;
begin
  if public.inventario_usuario_actual(p_token) is null then raise exception 'Se requiere una sesión válida de administrador o empleado'; end if;
  delete from public.inventario where codigo=p_codigo returning codigo into id_producto;
  if id_producto is null then raise exception 'Producto inexistente'; end if;
  return id_producto;
end
$$;

revoke all on public.inventario from anon,authenticated;
revoke all on function public.listar_inventario_sistema(text) from public;
revoke all on function public.guardar_inventario_sistema(text,integer,text,integer,numeric,text,text) from public;
revoke all on function public.eliminar_inventario_sistema(text,integer) from public;
grant execute on function public.listar_inventario_sistema(text) to anon,authenticated;
grant execute on function public.guardar_inventario_sistema(text,integer,text,integer,numeric,text,text) to anon,authenticated;
grant execute on function public.eliminar_inventario_sistema(text,integer) to anon,authenticated;
grant select on public.catalogo_inventario to anon,authenticated;
notify pgrst,'reload schema';
