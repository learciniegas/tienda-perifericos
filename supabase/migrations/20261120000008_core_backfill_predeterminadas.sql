-- Migración 20261120000008_core_backfill_predeterminadas.sql
-- Propósito:
-- Backfill idempotente de datos en ecommerce-core para garantizar que todo usuario con registros
-- de direcciones o datos fiscales cuente con exactamente un registro marcado como predeterminado.
-- Selecciona el registro más antiguo (id menor) de cada usuario que actualmente no tenga predeterminada.

-- 1. Backfill en direcciones_guardadas
with usuarios_sin_predeterminada as (
  select usuario_id
  from public.direcciones_guardadas
  group by usuario_id
  having count(*) filter (where es_predeterminada) = 0
),
direccion_mas_antigua as (
  select distinct on (d.usuario_id) d.id
  from public.direcciones_guardadas d
  join usuarios_sin_predeterminada u on u.usuario_id = d.usuario_id
  order by d.usuario_id, d.id asc
)
update public.direcciones_guardadas
set es_predeterminada = true
where id in (select id from direccion_mas_antigua);

-- 2. Backfill en datos_fiscales_guardados
with usuarios_sin_predeterminado as (
  select usuario_id
  from public.datos_fiscales_guardados
  group by usuario_id
  having count(*) filter (where es_predeterminado) = 0
),
fiscal_mas_antiguo as (
  select distinct on (f.usuario_id) f.id
  from public.datos_fiscales_guardados f
  join usuarios_sin_predeterminado u on u.usuario_id = f.usuario_id
  order by f.usuario_id, f.id asc
)
update public.datos_fiscales_guardados
set es_predeterminado = true
where id in (select id from fiscal_mas_antiguo);
