-- Ejecutar después de supabase_roles_usuarios.sql. Conserva usuarios y sesiones existentes.
alter table public.usuarios add column if not exists imagen_url text;

drop function if exists public.listar_usuarios_sistema(text);
create function public.listar_usuarios_sistema(p_token text)
returns table(id uuid,nombre text,correo text,rol text,imagen_url text)
language plpgsql security definer set search_path=public,extensions,pg_temp
as $$
begin
  if public.usuario_administrador_actual(p_token) is null then raise exception 'Acceso exclusivo de administradores'; end if;
  return query select u.id,u.nombre,u.correo,u.rol,u.imagen_url from public.usuarios u order by u.correo;
end
$$;

create or replace function public.mi_perfil_sistema(p_token text)
returns jsonb language sql security definer set search_path=public,extensions,pg_temp
as $$
  select jsonb_build_object('nombre',u.nombre,'correo',u.correo,'rol',lower(trim(u.rol)),'imagen_url',u.imagen_url)
  from public.sesiones_usuarios s join public.usuarios u on u.id=s.usuario_id
  where s.token_hash=encode(digest(coalesce(p_token,''),'sha256'),'hex')
    and s.expira_en>now() and s.contrasena_hash=u.contrasena limit 1
$$;

create or replace function public.actualizar_foto_usuario_sistema(p_token text,p_usuario_id uuid,p_imagen_url text)
returns void language plpgsql security definer set search_path=public,extensions,pg_temp
as $$
begin
  if public.usuario_administrador_actual(p_token) is null then raise exception 'Acceso exclusivo de administradores'; end if;
  if p_imagen_url is not null and length(p_imagen_url)>350000 then raise exception 'La foto excede el tamaño permitido'; end if;
  update public.usuarios set imagen_url=nullif(trim(coalesce(p_imagen_url,'')),'') where id=p_usuario_id;
  if not found then raise exception 'Usuario inexistente'; end if;
end
$$;
revoke all on function public.listar_usuarios_sistema(text) from public;
revoke all on function public.mi_perfil_sistema(text) from public;
revoke all on function public.actualizar_foto_usuario_sistema(text,uuid,text) from public;
grant execute on function public.listar_usuarios_sistema(text) to anon,authenticated;
grant execute on function public.mi_perfil_sistema(text) to anon,authenticated;
grant execute on function public.actualizar_foto_usuario_sistema(text,uuid,text) to anon,authenticated;
notify pgrst,'reload schema';
