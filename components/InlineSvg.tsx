"use client";

import { useEffect, useState } from "react";

type InlineSvgProps = {
  name: string;
  className?: string;
  title?: string;
};

function illustrationPath(name: string): string | null {
  const parts = name.split("/");
  if (
    name.length === 0 ||
    name.startsWith("/") ||
    name.includes("\\") ||
    parts.some((part) => part === "" || part === "." || part === "..")
  ) {
    return null;
  }
  return `/illustrations/${parts.map((part) => encodeURIComponent(part)).join("/")}`;
}

export function InlineSvg({ name, className, title }: InlineSvgProps) {
  const path = illustrationPath(name);
  const [loaded, setLoaded] = useState<{ name: string; markup: string } | null>(null);
  const [failedName, setFailedName] = useState<string | null>(null);
  const markup = loaded?.name === name ? loaded.markup : null;
  const failed = path === null || failedName === name;

  useEffect(() => {
    if (!path) return;

    const controller = new AbortController();
    const requested = name;

    fetch(path, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) {
          throw new Error(String(response.status));
        }
        return response.text();
      })
      .then((text) => {
        if (!text.includes("<svg")) {
          throw new Error("not-svg");
        }
        setLoaded({ name: requested, markup: text });
        setFailedName((current) => (current === requested ? null : current));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        setFailedName(requested);
      });

    return () => controller.abort();
  }, [name, path]);

  const label = failed ? (title ? `${title}，讀取失敗` : "讀取失敗") : title;

  return (
    <span
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-busy={markup === null && !failed ? true : undefined}
      {...(markup ? { dangerouslySetInnerHTML: { __html: markup } } : {})}
    />
  );
}
