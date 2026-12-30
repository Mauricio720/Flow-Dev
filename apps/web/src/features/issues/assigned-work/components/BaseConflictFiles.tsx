import type { BaseCheckView } from "../publicationContract";

export function BaseConflictFiles({ files }: { files: BaseCheckView["files"] }) {
  return <ul className="list-disc space-y-0.5 pl-5">{files.map((file) => <li key={file.path} className="font-mono text-[13px] text-ink [overflow-wrap:anywhere]">{file.path}</li>)}</ul>;
}
