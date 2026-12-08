"use client";

import { channelColumn, type ChannelColumn } from "../channelColumn";
import type { NotificationSettingsState } from "../hooks/useNotificationSettings";
import { CHANNEL_LABELS, GENERAL_ROW_LABEL, GROUP_COLUMN_LABEL, GROUP_SWITCH_LABELS, SWITCHES_LABEL } from "../notificationsCopy";
import type { NotificationChannel, NotificationGroup } from "../types";

const CHANNELS = Object.keys(CHANNEL_LABELS) as NotificationChannel[];
const GROUPS = Object.keys(GROUP_SWITCH_LABELS) as NotificationGroup[];

type CellProps = { label: string; checked: boolean; disabled: boolean; onChange: (checked: boolean) => void };

function Cell({ label, checked, disabled, onChange }: CellProps) {
  return (
    <td className="py-2 text-center">
      <input type="checkbox" role="switch" aria-label={label} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="size-5 accent-primary" />
    </td>
  );
}

function ColumnHeading({ column }: { column: ChannelColumn }) {
  return (
    <th scope="col" className="w-24 px-1 pb-2 align-top text-sm font-medium sm:w-32">
      {CHANNEL_LABELS[column.channel]}
      {column.reason && <span className="mt-1 block text-xs font-normal text-ink-3">{column.reason}</span>}
    </th>
  );
}

export function NotificationChannelGrid({ state }: { state: NotificationSettingsState }) {
  const columns = CHANNELS.map((channel) => channelColumn(state.settings, channel));
  const message = state.messageFor("channels");
  const blocked = (column: ChannelColumn) => state.busy || column.reason !== null;
  return (
    <section aria-label={SWITCHES_LABEL} className="flex flex-col gap-3 overflow-x-auto rounded-xl border border-line bg-raised p-5">
      <h2 className="text-[15px] font-semibold">{SWITCHES_LABEL}</h2>
      <table className="w-full text-[15px]">
        <thead>
          <tr><th scope="col" className="pb-2 text-left align-top text-sm font-medium">{GROUP_COLUMN_LABEL}</th>{columns.map((column) => <ColumnHeading key={column.channel} column={column} />)}</tr>
        </thead>
        <tbody className="divide-y divide-line border-t border-line">
          <tr>
            <th scope="row" className="py-2 text-left font-medium">{GENERAL_ROW_LABEL}</th>
            {columns.map((column) => <Cell key={column.channel} label={`${CHANNEL_LABELS[column.channel]}, ${GENERAL_ROW_LABEL}`} checked={column.enabled} disabled={blocked(column)} onChange={(enabled) => void state.change({ channel: column.channel, enabled })} />)}
          </tr>
          {GROUPS.map((group) => (
            <tr key={group}>
              <th scope="row" className="py-2 text-left font-normal">{GROUP_SWITCH_LABELS[group]}</th>
              {columns.map((column) => <Cell key={column.channel} label={`${CHANNEL_LABELS[column.channel]}, ${GROUP_SWITCH_LABELS[group]}`} checked={column.groups[group]} disabled={blocked(column) || !column.enabled} onChange={(checked) => void state.change({ channel: column.channel, groups: { [group]: checked } })} />)}
            </tr>
          ))}
        </tbody>
      </table>
      {message && <p role="alert" className="text-sm text-destructive">{message}</p>}
    </section>
  );
}
