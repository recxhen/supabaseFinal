import { ReactNode, useEffect, useState } from "react";

function current(): string {
  return window.location.hash.replace(/^#/, "") || "/";
}

export function useRoute(): string {
  const [path, setPath] = useState(current());
  useEffect(() => {
    const h = () => setPath(current());
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return path;
}

export function navigate(to: string) {
  window.location.hash = to;
}

export function Link({ to, children, className }: { to: string; children: ReactNode; className?: string }) {
  return <a href={"#" + to} className={className}>{children}</a>;
}
