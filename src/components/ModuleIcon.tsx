import { Activity, Blocks, Database, GitMerge, Globe, HardDrive, ListOrdered, Server, ShieldCheck, Users, type LucideIcon } from 'lucide-react';

const ICONS: Record<string, LucideIcon> = { Activity, Blocks, Database, GitMerge, Globe, HardDrive, ListOrdered, Server, ShieldCheck, Users };

export function ModuleIcon({ name, className = 'size-5' }: { name: string; className?: string }) {
  const Icon = ICONS[name] ?? Blocks;
  return <Icon className={className} aria-hidden />;
}
