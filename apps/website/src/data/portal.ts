export interface PortalEntry {
  id: string;
  name: string;
  hostname: string;
  href: string;
  status: "available" | "planned";
}

export const portalEntries: PortalEntry[] = [
  {
    id: "workspace",
    name: "Workspace",
    hostname: "app.benedix.co",
    href: "https://app.benedix.co",
    status: "planned"
  },
  {
    id: "administration",
    name: "Administration",
    hostname: "admin.benedix.co",
    href: "https://admin.benedix.co",
    status: "planned"
  },
  {
    id: "files",
    name: "Files & Library",
    hostname: "files.benedix.co",
    href: "https://files.benedix.co",
    status: "planned"
  }
];
