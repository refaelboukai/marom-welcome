import { Children, cloneElement, isValidElement, ReactElement, ReactNode } from "react";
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

function bilingualText(hebrew: string, centered = false): ReactNode {
  const russian = translateIntakeRussian(hebrew);
  if (!russian) return hebrew;
  return (
    <span className="inline-flex max-w-full flex-col gap-1 align-top" data-bilingual="ru-he">
      <span lang="ru" dir="ltr" className={centered ? "block text-center" : "block text-left"}>{russian}</span>
      <span lang="he" dir="rtl" className="block text-right text-[0.85em] font-normal opacity-80">{hebrew}</span>
    </span>
  );
}

/** Presentational only: translate host-element copy, never traverse component
 * internals or change callbacks, answer values, IDs, or the underlying data. */
export function russianBilingualView(node: ReactNode, enabled = false): ReactNode {
  if (!enabled) return node;
  if (typeof node === "string") return bilingualText(node);
  if (!isValidElement(node)) {
    if (Array.isArray(node)) return Children.map(node, (child) => russianBilingualView(child, enabled));
    return node;
  }
  if (typeof node.type !== "string") return node;
  const element = node as ReactElement<{ children?: ReactNode; placeholder?: string; title?: string }>;
  const props: Record<string, unknown> = {};
  for (const attr of ["placeholder", "title"] as const) {
    const source = element.props[attr];
    const russian = source && translateIntakeRussian(source);
    if (russian) props[attr] = `${russian} / ${source}`;
  }
  const text = textOnly(element.props.children);
  const children = text && translateIntakeRussian(text)
    ? bilingualText(text, node.type === "button")
    : Children.map(element.props.children, (child) => russianBilingualView(child, enabled));
  // Void elements must never receive a children prop (including empty arrays).
  return element.props.children === undefined
    ? cloneElement(element, props)
    : cloneElement(element, props, children);
}
