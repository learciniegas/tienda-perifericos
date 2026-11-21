-- Migración 20261120000007_core_funciones_atomicas_direcciones_fiscales.sql
-- Propósito:
-- 1. Crear funciones atómicas 'guardar_direccion' y 'guardar_dato_fiscal' que inserten y establezcan
--    como predeterminada la fila si se solicita o si el usuario no tenía ninguna predeterminada,
--    garantizando atomicidad transaccional y conservación de predeterminadas previas ante errores.
-- 2. Endurecer 'establecer_direccion_predeterminada' y 'establecer_dato_fiscal_predeterminado'
--    para validar existencia y pertenencia antes de desmarcar las demás.
-- 3. Configurar search_path = '' y seguridad invoker con permisos estrictos para authenticated.

-- 1. Función atómica para guardar direcciones
create or replace function public.guardar_direccion(
  p_alias text,
  p_calle_principal text,
  p_numeracion text,
  p_referencia text,
  p_sector text default null,
  p_ciudad text default 'Quito',
  p_es_predeterminada boolean default false
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_tiene_predeterminada boolean;
  v_marcar_predeterminada boolean;
  v_nuevo_id bigint;
begin
  if v_usuario is null then
    raise exception 'Se requiere sesión activa';
  end if;

  -- Comprobar si el usuario ya cuenta con alguna dirección predeterminada
  select exists (
    select 1
    from public.direcciones_guardadas
    where usuario_id = v_usuario and es_predeterminada = true
  ) into v_tiene_predeterminada;

  -- Se marca como predeterminada si el parámetro es true o si no tenía ninguna previamente
  v_marcar_predeterminada := coalesce(p_es_predeterminada, false) or not v_tiene_predeterminada;

  -- Si se marcará como predeterminada, desmarcamos las existentes en la misma transacción
  if v_marcar_predeterminada then
    update public.direcciones_guardadas
    set es_predeterminada = false
    where usuario_id = v_usuario and es_predeterminada = true;
  end if;

  -- Inserción de la nueva dirección
  insert into public.direcciones_guardadas (
    usuario_id,
    alias,
    calle_principal,
    numeracion,
    referencia,
    sector,
    ciudad,
    es_predeterminada
  ) values (
    v_usuario,
    btrim(p_alias),
    btrim(p_calle_principal),
    btrim(p_numeracion),
    btrim(p_referencia),
    nullif(btrim(p_sector), ''),
    coalesce(nullif(btrim(p_ciudad), ''), 'Quito'),
    v_marcar_predeterminada
  )
  returning id into v_nuevo_id;

  return v_nuevo_id;
end;
$$;

-- Permisos estrictos para guardar_direccion
revoke all on function public.guardar_direccion(text, text, text, text, text, text, boolean) from public, anon;
grant execute on function public.guardar_direccion(text, text, text, text, text, text, boolean) to authenticated;

-- 2. Función atómica para guardar datos fiscales
create or replace function public.guardar_dato_fiscal(
  p_identificacion_fiscal text,
  p_razon_social text,
  p_direccion_fiscal text,
  p_es_predeterminado boolean default false
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_tiene_predeterminado boolean;
  v_marcar_predeterminado boolean;
  v_nuevo_id bigint;
begin
  if v_usuario is null then
    raise exception 'Se requiere sesión activa';
  end if;

  -- Comprobar si el usuario ya cuenta con algún dato fiscal predeterminado
  select exists (
    select 1
    from public.datos_fiscales_guardados
    where usuario_id = v_usuario and es_predeterminado = true
  ) into v_tiene_predeterminado;

  -- Se marca como predeterminado si el parámetro es true o si no tenía ninguno previamente
  v_marcar_predeterminado := coalesce(p_es_predeterminado, false) or not v_tiene_predeterminado;

  -- Si se marcará como predeterminado, desmarcamos los existentes en la misma transacción
  if v_marcar_predeterminado then
    update public.datos_fiscales_guardados
    set es_predeterminado = false
    where usuario_id = v_usuario and es_predeterminado = true;
  end if;

  -- Inserción del nuevo dato fiscal
  insert into public.datos_fiscales_guardados (
    usuario_id,
    identificacion_fiscal,
    razon_social,
    direccion_fiscal,
    es_predeterminado
  ) values (
    v_usuario,
    btrim(p_identificacion_fiscal),
    btrim(p_razon_social),
    btrim(p_direccion_fiscal),
    v_marcar_predeterminado
  )
  returning id into v_nuevo_id;

  return v_nuevo_id;
end;
$$;

-- Permisos estrictos para guardar_dato_fiscal
revoke all on function public.guardar_dato_fiscal(text, text, text, boolean) from public, anon;
grant execute on function public.guardar_dato_fiscal(text, text, text, boolean) to authenticated;

-- 3. Endurecer establecer_direccion_predeterminada
create or replace function public.establecer_direccion_predeterminada(p_direccion_id bigint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_existe boolean;
begin
  if v_usuario is null then
    raise exception 'Se requiere sesión activa';
  end if;

  -- Verificar primero que la dirección exista y pertenezca al usuario autenticado
  select exists (
    select 1
    from public.direcciones_guardadas
    where id = p_direccion_id and usuario_id = v_usuario
  ) into v_existe;

  if not v_existe then
    raise exception 'Dirección no encontrada o no pertenece al usuario autenticado';
  end if;

  -- Desmarcar anteriores y marcar la seleccionada
  update public.direcciones_guardadas
  set es_predeterminada = false
  where usuario_id = v_usuario and es_predeterminada = true;

  update public.direcciones_guardadas
  set es_predeterminada = true
  where id = p_direccion_id and usuario_id = v_usuario;
end;
$$;

revoke all on function public.establecer_direccion_predeterminada(bigint) from public, anon;
grant execute on function public.establecer_direccion_predeterminada(bigint) to authenticated;

-- 4. Endurecer establecer_dato_fiscal_predeterminado
create or replace function public.establecer_dato_fiscal_predeterminado(p_fiscal_id bigint)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_existe boolean;
begin
  if v_usuario is null then
    raise exception 'Se requiere sesión activa';
  end if;

  -- Verificar primero que el dato fiscal exista y pertenezca al usuario autenticado
  select exists (
    select 1
    from public.datos_fiscales_guardados
    where id = p_fiscal_id and usuario_id = v_usuario
  ) into v_existe;

  if not v_existe then
    raise exception 'Dato fiscal no encontrado o no pertenece al usuario autenticado';
  end if;

  -- Desmarcar anteriores y marcar el seleccionado
  update public.datos_fiscales_guardados
  set es_predeterminado = false
  where usuario_id = v_usuario and es_predeterminado = true;

  update public.datos_fiscales_guardados
  set es_predeterminado = true
  where id = p_fiscal_id and usuario_id = v_usuario;
end;
$$;

revoke all on function public.establecer_dato_fiscal_predeterminado(bigint) from public, anon;
grant execute on function public.establecer_dato_fiscal_predeterminado(bigint) to authenticated;
