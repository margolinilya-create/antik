"use client";

import type { ReactNode } from "react";
import { reachGoal, type Goal } from "@/lib/analytics";

export function TrackedLink(props: { href: string; goal: Goal; className?: string; children: ReactNode }) {
  const external = props.href.startsWith("https://");
  return (
    <a
      href={props.href}
      className={props.className}
      onClick={() => reachGoal(props.goal)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {props.children}
    </a>
  );
}
