"use client";

import React, { useEffect, useState } from "react";
import { addStaffAction, deleteRoleAction, getTeamAction, removeStaffAction, saveRoleAction, setStaffRoleAction } from "@/app/actions/staff";
import { PANELS, ROLE_NAME_MAX, type Panel } from "@/lib/access/panels";
import type { Role, StaffMember, Team } from "@/lib/access/team";

const field = "w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-zinc-900";
const primary = "cursor-pointer rounded-xl bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-default disabled:opacity-50";
const small = "cursor-pointer rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 disabled:opacity-50";
const card = "rounded-2xl border border-zinc-200 bg-white p-6";

const panelLabel = (id: Panel) => PANELS.find((panel) => panel.id === id)?.label ?? id;
const people = (count: number) => (count === 1 ? "1 person" : `${count} people`);

interface RoleDraft {
  id?: string;
  name: string;
  panels: Panel[];
}

/** Where the store's owner makes roles, chooses what each can open, and gives them to staff. */
export function StaffRolesView({ slug, storeName }: { slug: string; storeName: string }) {
  const [team, setTeam] = useState<Team | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<RoleDraft | null>(null);
  const [person, setPerson] = useState({ name: "", email: "", roleId: "" });

  useEffect(() => {
    let cancelled = false;
    getTeamAction(slug).then((result) => {
      if (cancelled) return;
      if (result.success) setTeam(result.team);
      else setNotice({ ok: false, text: result.error });
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const run = async (job: () => ReturnType<typeof getTeamAction>, done: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const result = await job();
      if (result.success) setTeam(result.team);
      setNotice({ ok: result.success, text: result.success ? done : result.error });
      return result.success;
    } catch {
      setNotice({ ok: false, text: "Could not reach the server. Please try again." });
      return false;
    } finally {
      setBusy(false);
    }
  };

  const holders = (role: Role) => team?.staff.filter((member) => member.roleId === role.id).length ?? 0;

  const addPerson = async (event: React.FormEvent) => {
    event.preventDefault();
    const email = person.email.trim();
    const added = await run(() => addStaffAction(slug, person), `${person.name.trim()} was added. Ask them to sign up or log in to Plato with ${email}.`);
    if (added) setPerson({ name: "", email: "", roleId: person.roleId });
  };

  const removePerson = (member: StaffMember) => {
    if (!confirm(`Remove ${member.name} from ${storeName}? They lose access right away.`)) return;
    void run(() => removeStaffAction(slug, member.id), `${member.name} no longer has access.`);
  };

  const saveDraft = async (event: React.FormEvent) => {
    event.preventDefault();
    if (draft && (await run(() => saveRoleAction(slug, draft), "Role saved."))) setDraft(null);
  };

  const removeRole = (role: Role) => {
    const count = holders(role);
    const effect = count ? ` ${people(count)} will have no access until you give them another role.` : "";
    if (!confirm(`Delete the role “${role.name}”?${effect}`)) return;
    void run(() => deleteRoleAction(slug, role.id), "Role deleted.").then((deleted) => {
      if (deleted) {
        setDraft((open) => (open?.id === role.id ? null : open));
        setPerson((form) => (form.roleId === role.id ? { ...form, roleId: "" } : form));
      }
    });
  };

  const toggle = (panel: Panel) =>
    setDraft((open) => open && { ...open, panels: open.panels.includes(panel) ? open.panels.filter((id) => id !== panel) : [...open.panels, panel] });

  const editor = draft && (
    <form onSubmit={saveDraft} className="space-y-4 rounded-xl bg-zinc-50 p-4">
      <label className="block text-xs font-semibold text-zinc-600">
        Role name
        <input autoFocus required maxLength={ROLE_NAME_MAX} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Cashier" className={`mt-1 ${field}`} />
      </label>
      <fieldset>
        <legend className="text-xs font-semibold text-zinc-600">Panels this role can open</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {PANELS.map((panel) => (
            <label key={panel.id} className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 hover:border-zinc-300">
              <input type="checkbox" checked={draft.panels.includes(panel.id)} onChange={() => toggle(panel.id)} className="mt-0.5 h-4 w-4 cursor-pointer accent-lime-600" />
              <span>
                <span className="block text-sm font-semibold text-zinc-900">{panel.label}</span>
                <span className="block text-xs text-zinc-500">{panel.text}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-2">
        <button type="submit" disabled={busy || !draft.name.trim() || draft.panels.length === 0} className={primary}>Save role</button>
        <button type="button" disabled={busy} onClick={() => setDraft(null)} className="cursor-pointer rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm font-semibold text-zinc-700 hover:bg-zinc-50">Cancel</button>
      </div>
    </form>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-900">Staff &amp; Roles</h1>
        <p className="mt-1 text-sm text-zinc-500">Choose what each role can open in {storeName}, then give roles to your staff. Only you can see this page.</p>
      </div>

      {notice && (
        <p role={notice.ok ? "status" : "alert"} className={`rounded-xl px-4 py-3 text-sm ${notice.ok ? "bg-lime-50 text-lime-900" : "bg-red-50 text-red-700"}`}>{notice.text}</p>
      )}

      {!team ? (
        !notice && <p className="text-sm text-zinc-400">Loading…</p>
      ) : (
        <>
          <section aria-label="Roles" className={card}>
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-zinc-900">Roles</h2>
              {!draft && <button type="button" onClick={() => setDraft({ name: "", panels: [] })} className={small}>New role</button>}
            </div>
            <div className="mt-4 space-y-3">
              {draft && !draft.id && editor}
              {team.roles.length === 0 && !draft && (
                <p className="text-sm text-zinc-500">No roles yet. Create one, for example “Cashier” with Point of Sale, before you add staff.</p>
              )}
              {team.roles.map((role) =>
                draft?.id === role.id ? (
                  <React.Fragment key={role.id}>{editor}</React.Fragment>
                ) : (
                  <div key={role.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-zinc-200 p-4">
                    <div className="min-w-0 flex-1 basis-60">
                      <h3 className="break-words text-sm font-bold text-zinc-900">
                        {role.name} <span className="font-normal text-zinc-500">· {people(holders(role))}</span>
                      </h3>
                      <ul className="mt-2 flex flex-wrap gap-1.5">
                        {role.panels.map((panel) => (
                          <li key={panel} className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-700">{panelLabel(panel)}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => setDraft({ ...role })} aria-label={`Edit ${role.name}`} className={small}>Edit</button>
                      <button type="button" disabled={busy} onClick={() => removeRole(role)} aria-label={`Delete ${role.name}`} className={`${small} text-red-600`}>Delete</button>
                    </div>
                  </div>
                )
              )}
            </div>
          </section>

          <section aria-label="Staff" className={card}>
            <h2 className="text-lg font-bold text-zinc-900">Staff</h2>
            <p className="mt-1 text-sm text-zinc-500">They sign up or log in to Plato with the email you enter here, and choose their own password.</p>

            <form onSubmit={addPerson} className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-zinc-600">
                Name
                <input required minLength={2} maxLength={80} value={person.name} onChange={(e) => setPerson({ ...person, name: e.target.value })} className={`mt-1 ${field}`} />
              </label>
              <label className="block text-xs font-semibold text-zinc-600">
                Email
                <input type="email" required value={person.email} onChange={(e) => setPerson({ ...person, email: e.target.value })} className={`mt-1 ${field}`} />
              </label>
              <label className="block text-xs font-semibold text-zinc-600">
                Role
                <select required disabled={team.roles.length === 0} value={person.roleId} onChange={(e) => setPerson({ ...person, roleId: e.target.value })} className={`mt-1 ${field}`}>
                  <option value="">{team.roles.length ? "Choose a role" : "Create a role first"}</option>
                  {team.roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                </select>
              </label>
              <div className="flex items-end">
                <button type="submit" disabled={busy || !person.roleId} className={primary}>Add to staff</button>
              </div>
            </form>

            {team.staff.length > 0 && (
              <ul className="mt-6 divide-y divide-zinc-100 border-t border-zinc-100">
                {team.staff.map((member) => (
                  <li key={member.id} className="flex flex-wrap items-center gap-3 py-3">
                    <div className="min-w-0 flex-1 basis-52">
                      <p className="truncate text-sm font-semibold text-zinc-900">{member.name}</p>
                      <p className="truncate text-xs text-zinc-500">{member.email}</p>
                      {!member.joined && <p className="mt-0.5 text-xs text-amber-700">Has not signed up yet</p>}
                      {!member.roleId && <p className="mt-0.5 text-xs text-red-600">No role, so no access</p>}
                    </div>
                    <select
                      aria-label={`Role of ${member.name}`}
                      disabled={busy}
                      value={member.roleId ?? ""}
                      onChange={(e) => void run(() => setStaffRoleAction(slug, member.id, e.target.value), `${member.name}'s role was changed.`)}
                      className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900"
                    >
                      {!member.roleId && <option value="">No role</option>}
                      {team.roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
                    </select>
                    <button type="button" disabled={busy} onClick={() => removePerson(member)} aria-label={`Remove ${member.name}`} className={`${small} text-red-600`}>Remove</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
