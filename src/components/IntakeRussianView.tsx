import { Children, cloneElement, Fragment, isValidElement, ReactElement, ReactNode } from "react";
import { translateIntakeRussian } from "@/data/intake-russian";

function textOnly(node: ReactNode): string | undefined {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (node == null || typeof node === "boolean") return "";
  if (Array.isArray(node)) {
    const parts = node.map(textOnly);
    return parts.every((part) => part !== undefined) ? parts.join("") : undefined;
  }
  if (isValidElement<{ children?: ReactNode }>(node) && ["strong", "b"].includes(String(node.type))) {
    return textOnly(node.props.children);
  }
  return undefined;
}

function bilingualText(hebrew: string, centered = false, fillsParent = false): ReactNode {
  const russian = translateIntakeRussian(hebrew);
  if (!russian) return hebrew;
  return (
    <span className={`${fillsParent && !centered ? "flex w-full" : "inline-flex"} max-w-full flex-col gap-1 align-top`} data-bilingual="ru-he">
      <span lang="ru" dir="ltr" className={`block ${centered ? "text-center" : "text-left"}`}>{russian}</span>
      <span lang="he" dir="rtl" className={`block text-[0.85em] font-normal opacity-80 ${centered ? "text-center" : "text-right"}`}>{hebrew}</span>
    </span>
  );
}

/** Presentational only: translate host-element copy, never traverse component
 * internals or change callbacks, answer values, IDs, or the underlying data. */
export function russianBilingualView(node: ReactNode, enabled = false): ReactNode {
  if (!enabled) return node;
  const view = translateNode(node, false);
  // Russian is the leading language here, so the layout itself reads left to right.
  return isValidElement<{ dir?: string }>(view) && typeof view.type === "string" ? cloneElement(view, { dir: "ltr" }) : view;
}

function translateNode(node: ReactNode, inheritedCenter: boolean): ReactNode {
  if (typeof node === "string") return bilingualText(node, inheritedCenter);
  if (!isValidElement(node)) {
    if (Array.isArray(node)) return Children.map(node, (child) => translateNode(child, inheritedCenter));
    return node;
  }
  if (node.type !== Fragment && typeof node.type !== "string") return node;
  const element = node as ReactElement<{ children?: ReactNode; placeholder?: string; title?: string; className?: string }>;
  const classes = (element.props.className ?? "").split(" ");
  const centered = node.type === "button" || classes.includes("text-center")
    || (inheritedCenter && !classes.includes("text-right") && !classes.includes("text-left"));
  const props: Record<string, unknown> = {};
  for (const attr of ["placeholder", "title"] as const) {
    const source = element.props[attr];
    const russian = source && translateIntakeRussian(source);
    if (russian) props[attr] = `${russian} / ${source}`;
  }
  const text = textOnly(element.props.children);
  const children = text && translateIntakeRussian(text)
    ? bilingualText(text, centered, true)
    : Children.map(element.props.children, (child) => translateNode(child, centered));
  // Void elements must never receive a children prop (including empty arrays).
  return element.props.children === undefined
    ? cloneElement(element, props)
    : cloneElement(element, props, children);
}
