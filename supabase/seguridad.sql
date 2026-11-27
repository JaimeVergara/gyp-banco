-- Banco GYP · Seguridad y vista del alumno.
-- Ejecutar DESPUÉS de esquema.sql (SQL Editor → New query → pegar → Run).
-- Se puede volver a ejecutar sin problema.
--
-- Qué hace:
--   1. Solo las cuentas que estén en la tabla "profesores" pueden ver alumnos y mover saldo.
--      Aunque alguien (un alumno) logre crearse una cuenta, no puede hacer nada.
--   2. Los alumnos (sin cuenta) solo pueden LEER su tarjeta con la función ver_tarjeta,
--      que pide el código secreto de la etiqueta y devuelve nombre, curso, saldo y estado.
--   3. Nadie puede escribir el saldo directamente: solo mover_gyp (profesor) y queda registrado.

-- ===== 1. Profesores autorizados =====
create table if not exists profesores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  creado_en timestamptz not null default now()
);
alter table profesores enable row level security;
revoke all on profesores from anon, authenticated;   -- invisible desde la app

-- Las cuentas que ya existen hoy pasan a ser profesores.
-- (Para agregar uno nuevo más adelante, ver el final de este archivo.)
insert into profesores (user_id, email)
select id, email from auth.users
on conflict (user_id) do nothing;

create or replace function es_profesor()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from profesores where user_id = auth.uid());
$$;
revoke all on function es_profesor() from public, anon;
grant execute on function es_profesor() to authenticated;

-- ===== 2. Permisos de tablas: lo mínimo =====
revoke all on alumnos, movimientos from anon;
revoke all on alumnos, movimientos from authenticated;
grant select, insert on alumnos to authenticated;
grant update (nombre, curso, activo) on alumnos to authenticated;   -- saldo NO
grant select on movimientos to authenticated;                        -- sin insert/update/delete

-- ===== 3. Reglas (RLS): todo exige ser profesor =====
alter table alumnos enable row level security;
alter table movimientos enable row level security;

drop policy if exists "con sesión leen alumnos" on alumnos;
drop policy if exists "con sesión agregan alumnos" on alumnos;
drop policy if exists "con sesión editan alumnos" on alumnos;
drop policy if exists "con sesión ven movimientos" on movimientos;
drop policy if exists "profesores leen alumnos" on alumnos;
drop policy if exists "profesores agregan alumnos" on alumnos;
drop policy if exists "profesores editan alumnos" on alumnos;
drop policy if exists "profesores ven movimientos" on movimientos;

create policy "profesores leen alumnos" on alumnos
  for select to authenticated using ((select es_profesor()));
create policy "profesores agregan alumnos" on alumnos
  for insert to authenticated with check ((select es_profesor()) and saldo = 0);
create policy "profesores editan alumnos" on alumnos
  for update to authenticated using ((select es_profesor())) with check ((select es_profesor()));
create policy "profesores ven movimientos" on movimientos
  for select to authenticated using ((select es_profesor()));

-- ===== 4. Mover saldo: solo profesores =====
create or replace function mover_gyp(p_codigo text, p_monto integer, p_motivo text default null)
returns alumnos
language plpgsql
security definer
set search_path = public
as $$
declare
  a alumnos;
begin
  if auth.uid() is null then raise exception 'sin_sesion'; end if;
  if not es_profesor() then raise exception 'sin_permiso'; end if;
  if p_monto is null or p_monto = 0 or abs(p_monto) > 10000 then
    raise exception 'monto_invalido';
  end if;

  select * into a from alumnos where codigo = p_codigo for update;
  if not found then raise exception 'tarjeta_no_existe'; end if;
  if not a.activo then raise exception 'tarjeta_bloqueada'; end if;
  if a.saldo + p_monto < 0 then raise exception 'saldo_insuficiente'; end if;

  update alumnos set saldo = saldo + p_monto where id = a.id returning * into a;
  insert into movimientos (alumno_id, monto, motivo, saldo_final)
  values (a.id, p_monto, nullif(trim(p_motivo), ''), a.saldo);
  return a;
end;
$$;
revoke all on function mover_gyp(text, integer, text) from public, anon;
grant execute on function mover_gyp(text, integer, text) to authenticated;

-- ===== 5. Vista del alumno: SOLO LECTURA de una tarjeta =====
-- Devuelve únicamente lo que el alumno puede ver. No permite cambiar nada.
create or replace function ver_tarjeta(p_codigo text)
returns table (nombre text, curso text, saldo integer, activo boolean, ultimos text)
language sql
stable
security definer
set search_path = public
as $$
  select a.nombre, a.curso, a.saldo, a.activo, upper(right(a.codigo, 4))
  from alumnos a
  where a.codigo = p_codigo and length(p_codigo) >= 12;
$$;
revoke all on function ver_tarjeta(text) from public;
grant execute on function ver_tarjeta(text) to anon, authenticated;

-- ===== Agregar un profesor nuevo =====
-- 1) Authentication → Users → Add user (correo + contraseña).
-- 2) Ejecutar (cambiando el correo):
--    insert into profesores (user_id, email)
--    select id, email from auth.users where email = 'profe@colegio.cl'
--    on conflict (user_id) do nothing;
-- Quitar a alguien:  delete from profesores where email = 'profe@colegio.cl';
