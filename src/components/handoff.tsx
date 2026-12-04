import { AlarmClock, BellRing, Globe2, Hand, Siren, UsersRound } from "lucide-react";
import { Avatar, Badge } from "@/components/status-badge";
import type { Handoff } from "@/lib/handoff-data";
import type { Translator } from "@/i18n/translate";

/** Noms de ceux qui ont la main, dans la langue de la page. */
function holderNames(h: Handoff, i18n: Translator) {
  return h.people.length ? i18n.list(h.people.map((p) => p.name)) : i18n.dict.roles[h.role].label;
}

/** Retard ou « dans les délais », toujours écrit en toutes lettres. */
export function DelayBadge({ h, i18n }: { h: Handoff; i18n: Translator }) {
  const t = i18n.dict.handoff;
  return h.overdue ? (
    <Badge tone="badge-danger">{i18n.format(t.late, { duration: i18n.duration(h.lateDays * 86_400_000) })}</Badge>
  ) : (
    <Badge tone="badge-ok">{t.onTime}</Badge>
  );
}

/**
 * « Qui a la main ? » : la personne qui doit agir, l'action attendue,
 * depuis quand, l'échéance, et les relances déjà envoyées.
 */
export function HandoffCard({
  h,
  i18n,
  viewerTimeZone,
  now,
}: {
  h: Handoff;
  i18n: Translator;
  viewerTimeZone: string;
  now: Date;
}) {
  const { dict, format } = i18n;
  const t = dict.handoff;
  const single = !h.team && h.people.length === 1 ? h.people[0] : null;
  const local = single && single.timeZone !== viewerTimeZone ? i18n.localTime(now, single.timeZone) : null;

  return (
    <section aria-labelledby="handoff-title" className={`card card-pad ${h.overdue ? "border-danger shadow-[0_0_0_3px_var(--danger-soft),var(--shadow-card)]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="handoff-title" className="section-title flex items-center gap-3">
          <span aria-hidden="true" className="tile tile-sm tile-warn"><Hand size={16} /></span>
          {t.title}
        </h2>
        <DelayBadge h={h} i18n={i18n} />
      </div>

      <div className="mt-4 flex items-center gap-3">
        {single ? (
          <Avatar name={single.name} className="h-10 w-10 bg-ink text-surface" />
        ) : (
          <span aria-hidden="true" className="avatar h-10 w-10 bg-brand-soft text-brand">
            <UsersRound size={17} />
          </span>
        )}
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-base font-semibold">
            {holderNames(h, i18n)}
            {h.mine && <Badge tone="badge-warn">{t.you}</Badge>}
          </p>
          <p className="text-sm text-muted">
            {h.team ? format(t.team, { role: dict.roles[h.role].label }) : dict.roles[h.role].label}
          </p>
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-line bg-surface-2 p-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:gap-4">
        <div>
          <dt className="text-sm text-muted">{t.next}</dt>
          <dd className="font-semibold">{t.stages[h.stage]}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">{format(t.since, { duration: i18n.duration(now.getTime() - h.since.getTime()) })}</dt>
          <dd className={`flex items-center gap-1.5 font-semibold ${h.overdue ? "text-danger" : ""}`}>
            <AlarmClock aria-hidden="true" size={16} className="shrink-0" />
            {format(t.due, { date: h.dueAt.toISOString() })}
          </dd>
        </div>
      </dl>

      {(h.nudgedAt || local) && (
      <ul className="mt-3 space-y-1.5 text-sm">
        {h.nudgedAt && (
          <li className={`flex items-start gap-2 ${h.nudgeLevel >= 2 ? "font-medium text-danger" : "text-muted"}`}>
            {h.nudgeLevel >= 2 ? (
              <Siren aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
            ) : (
              <BellRing aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
            )}
            {format(h.nudgeLevel >= 2 ? t.escalated : t.reminded, { date: h.nudgedAt.toISOString() })}
          </li>
        )}
        {local && single && (
          <li className="flex items-start gap-2 text-muted">
            <Globe2 aria-hidden="true" size={16} className="mt-0.5 shrink-0" />
            {format(t.localTime, { time: local.time, name: single.name, zone: local.zone })}
          </li>
        )}
      </ul>
      )}
    </section>
  );
}

/** Version courte, pour une ligne de tableau ou de liste. */
export function HandoffInline({ h, i18n, now }: { h: Handoff; i18n: Translator; now: Date }) {
  const t = i18n.dict.handoff;
  return (
    <span className="block">
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
        {holderNames(h, i18n)}
        {h.mine && <Badge tone="badge-warn">{t.you}</Badge>}
      </span>
      <span className="block text-sm text-muted">
        {t.stages[h.stage]} · {i18n.duration(now.getTime() - h.since.getTime())}
      </span>
    </span>
  );
}
