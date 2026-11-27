-- Banco GYP · Reemplazar tarjeta (alumno perdió o dañó su etiqueta).
-- Ejecutar DESPUÉS de seguridad.sql (SQL Editor → New query → pegar → Run). Se puede repetir.
--
-- Genera un código nuevo para el MISMO alumno: conserva saldo e historial,
-- la etiqueta antigua deja de funcionar al instante y la tarjeta queda activa.
-- Solo un profesor puede hacerlo.

create or replace function reemplazar_tarjeta(p_alumno_id uuid)
returns alumnos
language plpgsql
security definer
set search_path = public
as $$
declare
  letras constant text := 'abcdefghjkmnpqrstuvwxyz23456789';   -- sin 0/O, 1/l/I
  bytes bytea;
  nuevo text;
  i integer;
  a alumnos;
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  if not es_profesor() then raise exception 'sin_permiso'; end if;

  loop
    -- 16 bytes aleatorios del generador seguro de Postgres (gen_random_uuid).
    bytes := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    nuevo := '';
    -- Se saltan los bytes 6 y 8 (llevan la versión fija del UUID).
    foreach i in array array[0, 1, 2, 3, 4, 5, 7, 9, 10, 11, 12, 13] loop
      nuevo := nuevo || substr(letras, get_byte(bytes, i) % length(letras) + 1, 1);
    end loop;
    exit when not exists (select 1 from alumnos where codigo = nuevo);
  end loop;

  update alumnos set codigo = nuevo, activo = true
  where id = p_alumno_id
  returning * into a;
  if not found then raise exception 'tarjeta_no_existe'; end if;
  return a;
end;
$$;

revoke all on function reemplazar_tarjeta(uuid) from public, anon;
grant execute on function reemplazar_tarjeta(uuid) to authenticated;
