"use client";

type Props = {
  kind: "ok" | "error";
  text: string;
};

export function Flash({ kind, text }: Props) {
  return <p className={kind === "ok" ? "flash-ok" : "flash-error"}>{text}</p>;
}
