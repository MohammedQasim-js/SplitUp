-- =============================================================================
-- SplitUp — Manual Cross-User RLS Verification Script (run against Supabase)
-- Executes inside a transaction and rolls back so no test data persists.
-- =============================================================================
begin;

do $$
declare
  user_a uuid := '11111111-1111-4111-8111-111111111111';
  user_b uuid := '22222222-2222-4222-8222-222222222222';
  run_a  uuid;
  visible_to_b integer;
  updated_by_b integer;
begin
  -- Seed two synthetic auth.users rows (requires SQL Editor / postgres role)
  insert into auth.users (id, email)
  values (user_a, 'rls-test-a@example.invalid'), (user_b, 'rls-test-b@example.invalid')
  on conflict (id) do nothing;

  -- Act as User A
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', user_a, 'role', 'authenticated')::text, true);

  insert into public.simulation_runs (user_id, story_id, story_version, status, current_step_id, initial_state, assumptions)
  values (user_a, 'story-4000-choice', '2.0.0', 'in_progress', 'c1-allocate', '{}'::jsonb, '{}'::jsonb)
  returning id into run_a;

  insert into public.simulation_choices (run_id, step_id, choice_id, choice_order, resulting_snapshot)
  values (run_a, 'c1-allocate', 'c1-balanced', 1, '{}'::jsonb);

  insert into public.learning_progress (user_id, story_id, completion_count, concepts_completed)
  values (user_a, 'story-4000-choice', 1, '["Budgeting"]'::jsonb);

  -- Switch to User B and verify isolation
  perform set_config('request.jwt.claims', json_build_object('sub', user_b, 'role', 'authenticated')::text, true);

  select count(*) into visible_to_b from public.simulation_runs where id = run_a;
  if visible_to_b <> 0 then
    raise exception 'RLS FAILURE: User B could read User A simulation_runs row';
  end if;

  select count(*) into visible_to_b from public.simulation_choices where run_id = run_a;
  if visible_to_b <> 0 then
    raise exception 'RLS FAILURE: User B could read User A simulation_choices row';
  end if;

  select count(*) into visible_to_b from public.learning_progress where user_id = user_a;
  if visible_to_b <> 0 then
    raise exception 'RLS FAILURE: User B could read User A learning_progress row';
  end if;

  update public.simulation_runs set status = 'abandoned' where id = run_a;
  get diagnostics updated_by_b = row_count;
  if updated_by_b <> 0 then
    raise exception 'RLS FAILURE: User B could update User A simulation_runs row';
  end if;

  -- Verify User B cannot spoof user_id = user_a on insert
  begin
    insert into public.simulation_runs (user_id, story_id, story_version, status, initial_state, assumptions)
    values (user_a, 'story-4000-choice', '2.0.0', 'in_progress', '{}'::jsonb, '{}'::jsonb);
    raise exception 'RLS FAILURE: User B could insert row owned by User A';
  exception when insufficient_privilege then
    -- Expected RLS WITH CHECK rejection
    null;
  end;

  raise notice 'RLS verification passed: User B cannot read, spoof, or modify User A records.';
end;
$$;

rollback;
