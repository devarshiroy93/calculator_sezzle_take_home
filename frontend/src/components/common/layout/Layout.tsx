import type { ReactNode } from "react";

type LayoutProps = {
  children: ReactNode;
};

export function Layout({ children }: LayoutProps) {
  return (
    <main className="app-layout">
      <div className="app-layout__content">{children}</div>
    </main>
  );
}
