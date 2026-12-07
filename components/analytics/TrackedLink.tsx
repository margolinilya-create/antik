"use client";

import type { ReactNode } from "react";
import { reachGoal, type Goal, type GoalParams } from "@/lib/analytics";

export function TrackedLink(props: {
  href: string;
  goal: Goal;
  params?: GoalParams;
  className?: string;
  children: ReactNode;
}) {
  const external = props.href.startsWith("https://");
  return (
    <a
      href={props.href}
      className={props.className}
      onClick={() => reachGoal(props.goal, props.params)}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {props.children}
    </a>
  );
}
