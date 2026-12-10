-- Complemento de roles para el sistema de sesiones existente.
alter table
    if exists public.usuarios
add
    column if not exists rol text not null default 'empleado' check (rol in ('empleado', 'administrador'));

-- Las funciones siguientes deben integrarse con la tabla de usuarios/sesiones ya creada por el proyecto.
-- Permiten que el Administrador liste, cree, edite y elimine usuarios; Empleado no obtiene datos.
create or replace function public.listar_usuarios_sistema(p_token text)
returns setof public.usuarios
language plpgsql
security definer
as $$
begin
if not exists(
    select
        1
    from
        public.sesiones s
        join public.usuarios u on u.id = s.usuario_id
    where
        s.token = p_token
        and s.expira_en > now()
        and u.rol = 'administrador'
) then raise exception 'Solo administrador';

end if;

return query
select
    *
from
    public.usuarios
order by
    correo;

end;
$$;
