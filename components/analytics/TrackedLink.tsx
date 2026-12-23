"use client";

import type { ReactNode } from "react";
import { reachGoal, type Goal, type GoalParams } from "@/lib/analytics";

export function TrackedLink(props: {
  href: string;
  goal: Goal;
  params?: GoalParams;
  title?: string;
  onFollow?: () => void;
  className?: string;
  children: ReactNode;
}) {
  const external = props.href.startsWith("https://");
  return (
    <a
      href={props.href}
      title={props.title}
      className={props.className}
      onClick={() => {
        reachGoal(props.goal, props.params);
        props.onFollow?.();
      }}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {props.children}
    </a>
  );
}
