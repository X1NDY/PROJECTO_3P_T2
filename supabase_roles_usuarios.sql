-- Ejecutar en Supabase SQL Editor. Adaptado a usuarios y sesiones_usuarios existentes.
-- No reemplaza iniciar_sesion_usuario ni validar_sesion_usuario.
create extension if not exists pgcrypto with schema extensions;

create or replace function public.usuario_administrador_actual(p_token text)
returns uuid language sql security definer set search_path = public, extensions, pg_temp
as $$
  select u.id from public.sesiones_usuarios s
  join public.usuarios u on u.id = s.usuario_id
  where s.token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex')
    and s.expira_en > now() and s.contrasena_hash = u.contrasena
    and lower(trim(u.rol)) = 'administrador'
  limit 1
$$;
revoke all on function public.usuario_administrador_actual(text) from public, anon, authenticated;

-- El listado expone solo los datos que necesita la interfaz, nunca contrasena.
drop function if exists public.listar_usuarios_sistema(text);
create function public.listar_usuarios_sistema(p_token text)
returns table (id uuid, nombre text, correo text, rol text)
language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
begin
  if public.usuario_administrador_actual(p_token) is null then
    raise exception 'Acceso exclusivo de administradores';
  end if;
  return query select u.id, u.nombre, u.correo, u.rol from public.usuarios u order by u.correo;
end;
$$;

create or replace function public.crear_usuario_sistema(p_token text, p_nombre text, p_correo text, p_contrasena text, p_rol text)
returns uuid language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare nuevo_id uuid;
begin
  if public.usuario_administrador_actual(p_token) is null then raise exception 'Acceso exclusivo de administradores'; end if;
  if length(trim(coalesce(p_nombre,''))) < 2 or length(trim(coalesce(p_correo,''))) < 5
    or length(coalesce(p_contrasena,'')) < 8 or octet_length(p_contrasena) > 72
    or lower(trim(coalesce(p_rol,''))) not in ('empleado','administrador') then
    raise exception 'Datos de usuario inválidos';
  end if;
  if exists(select 1 from public.usuarios where lower(trim(correo)) = lower(trim(p_correo))) then
    raise exception 'Ya existe una cuenta con ese correo';
  end if;
  insert into public.usuarios(id,nombre,correo,contrasena,rol)
  values(gen_random_uuid(),trim(p_nombre),lower(trim(p_correo)),crypt(p_contrasena,gen_salt('bf')),lower(trim(p_rol)))
  returning id into nuevo_id;
  return nuevo_id;
end;
$$;

create or replace function public.editar_usuario_sistema(p_token text, p_usuario_id uuid, p_nombre text, p_correo text, p_contrasena text, p_rol text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare administrador uuid;
begin
  administrador := public.usuario_administrador_actual(p_token);
  if administrador is null then raise exception 'Acceso exclusivo de administradores'; end if;
  if p_usuario_id is null or length(trim(coalesce(p_nombre,''))) < 2
     or length(trim(coalesce(p_correo,''))) < 5
     or lower(trim(coalesce(p_rol,''))) not in ('empleado','administrador')
     or octet_length(coalesce(p_contrasena,'')) > 72
     or (p_contrasena is not null and p_contrasena <> '' and length(p_contrasena) < 8) then
    raise exception 'Datos de usuario inválidos';
  end if;
  if exists(select 1 from public.usuarios where lower(trim(correo))=lower(trim(p_correo)) and id<>p_usuario_id) then
    raise exception 'Ya existe una cuenta con ese correo';
  end if;
  if exists(select 1 from public.usuarios where id=p_usuario_id and lower(trim(rol))='administrador')
    and lower(trim(p_rol)) <> 'administrador'
    and (select count(*) from public.usuarios where lower(trim(rol))='administrador') <= 1 then
    raise exception 'Debe permanecer al menos un administrador';
  end if;
  update public.usuarios set nombre=trim(p_nombre), correo=lower(trim(p_correo)), rol=lower(trim(p_rol)),
    contrasena=case when coalesce(p_contrasena,'')='' then contrasena else crypt(p_contrasena,gen_salt('bf')) end
  where id=p_usuario_id;
  if not found then raise exception 'Usuario inexistente'; end if;
  if coalesce(p_contrasena,'')<>'' then delete from public.sesiones_usuarios where usuario_id=p_usuario_id; end if;
end;
$$;

create or replace function public.eliminar_usuario_sistema(p_token text, p_usuario_id uuid)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare administrador uuid;
begin
  administrador := public.usuario_administrador_actual(p_token);
  if administrador is null then raise exception 'Acceso exclusivo de administradores'; end if;
  if p_usuario_id = administrador then raise exception 'No puedes eliminar tu propia cuenta'; end if;
  if exists(select 1 from public.usuarios where id=p_usuario_id and lower(trim(rol))='administrador')
    and (select count(*) from public.usuarios where lower(trim(rol))='administrador') <= 1 then
    raise exception 'Debe permanecer al menos un administrador';
  end if;
  delete from public.sesiones_usuarios where usuario_id=p_usuario_id;
  delete from public.usuarios where id=p_usuario_id;
  if not found then raise exception 'Usuario inexistente'; end if;
end;
$$;

revoke all on function public.listar_usuarios_sistema(text) from public;
revoke all on function public.crear_usuario_sistema(text,text,text,text,text) from public;
revoke all on function public.editar_usuario_sistema(text,uuid,text,text,text,text) from public;
revoke all on function public.eliminar_usuario_sistema(text,uuid) from public;
grant execute on function public.listar_usuarios_sistema(text) to anon, authenticated;
grant execute on function public.crear_usuario_sistema(text,text,text,text,text) to anon, authenticated;
grant execute on function public.editar_usuario_sistema(text,uuid,text,text,text,text) to anon, authenticated;
grant execute on function public.eliminar_usuario_sistema(text,uuid) to anon, authenticated;
notify pgrst, 'reload schema';

-- Perfil propio: no entrega contraseñas ni datos de otros usuarios.
create or replace function public.mi_perfil_sistema(p_token text)
returns jsonb language sql security definer set search_path = public, extensions, pg_temp
as $$
  select jsonb_build_object('nombre', u.nombre, 'correo', u.correo, 'rol', lower(trim(u.rol)))
  from public.sesiones_usuarios s join public.usuarios u on u.id = s.usuario_id
  where s.token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex')
    and s.expira_en > now() and s.contrasena_hash = u.contrasena limit 1
$$;
revoke all on function public.mi_perfil_sistema(text) from public;
grant execute on function public.mi_perfil_sistema(text) to anon, authenticated;

-- El empleado cambia exclusivamente su propia contraseña, verificando la actual.
create or replace function public.cambiar_mi_contrasena_sistema(p_token text, p_actual text, p_nueva text)
returns void language plpgsql security definer set search_path = public, extensions, pg_temp
as $$
declare cuenta public.usuarios%rowtype;
begin
  select u.* into cuenta from public.sesiones_usuarios s
  join public.usuarios u on u.id = s.usuario_id
  where s.token_hash = encode(digest(coalesce(p_token,''), 'sha256'), 'hex')
    and s.expira_en > now() and s.contrasena_hash = u.contrasena;
  if cuenta.id is null or cuenta.contrasena <> crypt(coalesce(p_actual,''), cuenta.contrasena) then
    raise exception 'La contraseña actual es incorrecta';
  end if;
  if length(coalesce(p_nueva,'')) < 8 or octet_length(p_nueva) > 72 then
    raise exception 'La nueva contraseña debe tener al menos ocho caracteres';
  end if;
  update public.usuarios set contrasena = crypt(p_nueva, gen_salt('bf')) where id = cuenta.id;
  delete from public.sesiones_usuarios where usuario_id = cuenta.id;
end;
$$;
revoke all on function public.cambiar_mi_contrasena_sistema(text,text,text) from public;
grant execute on function public.cambiar_mi_contrasena_sistema(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
