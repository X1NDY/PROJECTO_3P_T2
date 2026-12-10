-- Ejecutar en Supabase SQL Editor una sola vez antes de publicar el código.
alter table
    public.inventario
add
    column if not exists descripcion text not null default '';

alter table
    public.inventario
add
    column if not exists imagen_url text;

alter table
    public.personal
add
    column if not exists imagen_url text;

alter table
    public.proveedores
add
    column if not exists imagen_url text;

-- La vista pública expone solo información comercial; cantidad y datos internos quedan fuera.
create
or replace view public.catalogo_inventario with (security_invoker = false) as
select
    codigo,
    nombre,
    descripcion,
    precio,
    imagen_url
from
    public.inventario
where
    cantidad > 0;

revoke all on public.catalogo_inventario
from
    public;

grant
select
    on public.catalogo_inventario to anon,
    authenticated;

notify pgrst,
'reload schema';