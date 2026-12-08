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

export function Link({ to, children }: { to: string; children: ReactNode }) {
  return <a href={"#" + to}>{children}</a>;
}
