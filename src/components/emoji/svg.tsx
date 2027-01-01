// OpenQCore emoji v1.3.0. This file comes from the emoji library (openqcore-symbols/emoji): change it there, then run its sync.
// Turns a drawn frame into react-native-svg elements.
import { createElement, type ReactNode } from "react";
import { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop, Use } from "react-native-svg";

const TAGS: Record<string, unknown> = { g: G, path: Path, ellipse: Ellipse, circle: Circle, rect: Rect, defs: Defs, clipPath: ClipPath, radialGradient: RadialGradient, linearGradient: LinearGradient, stop: Stop, use: Use };
const NAMES: Record<string, string> = {};
const camel = (s: string) => NAMES[s] ??= s.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());

/** Only for the library's own output: every attribute is in double quotes and every tag is closed. */
export function toElements(svg: string): ReactNode[] {
  const root: ReactNode[] = [], stack: { tag: string; props: Record<string, string>; kids: ReactNode[] }[] = [];
  const add = (tag: string, props: Record<string, string>, kids: ReactNode[]) => {
    const list = stack.length ? stack[stack.length - 1].kids : root, C = TAGS[tag];
    if (C) list.push(createElement(C as never, { key: list.length, ...props } as never, ...kids));
  };
  for (const m of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (m[1]) { const e = stack.pop(); if (e) add(e.tag, e.props, e.kids); continue; }
    const props: Record<string, string> = {};
    for (const a of m[3].matchAll(/([\w-]+)="([^"]*)"/g)) props[camel(a[1])] = a[2];
    if (m[4]) add(m[2], props, []); else stack.push({ tag: m[2], props, kids: [] });
  }
  return root;
}
