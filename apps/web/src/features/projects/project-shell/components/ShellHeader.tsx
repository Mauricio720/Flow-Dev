import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon, GitHubMark, MessageIcon, SettingsIcon } from "@/components/icons";
import { SignOutButton } from "@/components/shared/SignOutButton";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "@/features/notifications/components/NotificationBell";
import { AI_ACCOUNTS_PATH } from "@/lib/navigation/accountRoutes";
import { NOTIFICATIONS_PATH } from "@/lib/navigation/notificationRoutes";
import { PROJECTS_PATH, projectPath } from "@/lib/navigation/projectRoutes";
import type { Project } from "@/lib/projects/contract";
import { SHELL_MENUS, type ShellSection } from "./ShellNav";

const GITHUB_ORIGIN = "https://github.com";
const AI_ACCOUNTS_LABEL = "Contas de IA";
const NOTIFICATIONS_LABEL = "Notificações";

type Props = { project: Project; section: ShellSection; drawer: ReactNode };

function Crumb({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <li className={`flex min-w-0 items-center gap-1.5 ${className ?? ""}`}>
      {children}
      <ChevronRightIcon size={14} className="shrink-0 text-ink-3" />
    </li>
  );
}

function repositoryUrl(project: Project) {
  return project.repository ? `${GITHUB_ORIGIN}/${project.repository.owner}/${project.repository.name}` : null;
}

export function ShellHeader({ project, section, drawer }: Props) {
  const label = SHELL_MENUS.find((menu) => menu.section === section)!.label;
  const url = repositoryUrl(project);
  return (
    <header className="relative flex h-auto min-h-12 shrink-0 flex-wrap items-center gap-2 border-b border-line bg-ground px-3 py-1 sm:h-12 sm:flex-nowrap sm:px-6 sm:py-0">
      {drawer}
      <nav aria-label="Trilha" className="order-last basis-full min-w-0 flex-1 sm:order-none sm:basis-auto">
        <ol className="flex min-w-0 items-center gap-1.5 text-sm text-ink-3">
          <Crumb className="hidden md:flex"><Link href={PROJECTS_PATH} className="hover:text-ink">Projetos</Link></Crumb>
          <Crumb className="max-w-32 sm:max-w-40"><Link href={projectPath(project.id)} title={project.name} className="truncate hover:text-ink">{project.name}</Link></Crumb>
          <li aria-current="page" className="truncate font-medium text-ink">{label}</li>
        </ol>
      </nav>
      <Button variant="ghost" size="sm" asChild><Link href={AI_ACCOUNTS_PATH} aria-label={AI_ACCOUNTS_LABEL}><SettingsIcon /><span className="sm:hidden">IA</span><span className="hidden sm:inline">{AI_ACCOUNTS_LABEL}</span></Link></Button>
      <Button variant="ghost" size="sm" asChild><Link href={NOTIFICATIONS_PATH} aria-label={NOTIFICATIONS_LABEL}><MessageIcon /><span className="sm:hidden">Avisos</span><span className="hidden sm:inline">{NOTIFICATIONS_LABEL}</span></Link></Button>
      <NotificationBell />
      {url && (
        <Button variant="ghost" size="sm" asChild>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label="Repositório no GitHub">
            <GitHubMark />
            <span className="hidden sm:inline">Repositório</span>
          </a>
        </Button>
      )}
      <SignOutButton />
    </header>
  );
}
