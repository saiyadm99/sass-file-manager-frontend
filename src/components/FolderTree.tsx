"use client";

import { useEffect, useMemo, useState } from "react";
import { FolderNode } from "@/lib/types";

function FolderIcon({ active }: { active: boolean }) {
  return (
    <span
      className={[
        "grid h-9 w-9 place-items-center rounded-xl border text-sm",
        active
          ? "bg-neutral-900 text-white border-neutral-900"
          : "bg-white text-neutral-700 border-neutral-200"
      ].join(" ")}
      aria-hidden="true"
    >
      📁
    </span>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <span
      className={[
        "inline-block text-neutral-400 transition-transform duration-150",
        open ? "rotate-90" : "rotate-0"
      ].join(" ")}
      aria-hidden="true"
    >
      ▶
    </span>
  );
}

function buildIdSet(tree: FolderNode[]) {
  const ids: string[] = [];
  const walk = (n: FolderNode) => {
    ids.push(n.id);
    n.children?.forEach(walk);
  };
  tree.forEach(walk);
  return new Set(ids);
}

function Node({
  node,
  activeId,
  onSelect,
  depth,
  expanded,
  toggle
}: {
  node: FolderNode;
  activeId: string | null;
  onSelect: (id: string) => void;
  depth: number;
  expanded: Set<string>;
  toggle: (id: string) => void;
}) {
  const active = node.id === activeId;
  const hasChildren = !!node.children?.length;
  const isOpen = expanded.has(node.id);

  // Indent with spacing only (no rails)
  const indent = depth * 16;

  return (
    <div className="space-y-1">
      <div className="relative">
        {/* Active accent bar INSIDE pill (no layout shift) */}
        <div
          className={[
            "absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-full transition",
            active ? "bg-neutral-900" : "bg-transparent"
          ].join(" ")}
          aria-hidden="true"
        />

        <div
          className="flex items-center gap-2"
          style={{ paddingLeft: indent }}
        >
          {/* Expand/collapse button ONLY if children exist */}
          {hasChildren ? (
            <button
              type="button"
              onClick={() => toggle(node.id)}
              className="grid h-8 w-8 place-items-center rounded-lg hover:bg-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-300"
              aria-label={isOpen ? "Collapse folder" : "Expand folder"}
            >
              <Chevron open={isOpen} />
            </button>
          ) : (
            <span className="h-8 w-8" aria-hidden="true" />
          )}

          {/* Select button */}
          <button
            type="button"
            onClick={() => onSelect(node.id)}
            aria-current={active ? "page" : "false"}
            className={[
              "group w-full rounded-2xl px-3 py-2 text-left transition",
              "focus:outline-none focus:ring-2 focus:ring-neutral-300",
              active
                ? "bg-neutral-900/5 ring-1 ring-neutral-900/10 shadow-sm"
                : "hover:bg-neutral-50"
            ].join(" ")}
          >
            <div className="flex items-center gap-3">
              <FolderIcon active={active} />

              <div className="min-w-0 flex-1">
                <div
                  className={[
                    "truncate text-sm",
                    active ? "font-semibold text-neutral-900" : "font-medium text-neutral-800"
                  ].join(" ")}
                  title={node.name}
                >
                  {node.name}
                </div>

                {hasChildren ? (
                  <div className="mt-0.5 text-[11px] text-neutral-500">
                    {node.children!.length} subfolder{node.children!.length === 1 ? "" : "s"}
                  </div>
                ) : null}
              </div>

              {/* Subtle hint only when active */}
              {active ? (
                <span className="rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] text-white">
                  Selected
                </span>
              ) : null}
            </div>
          </button>
        </div>
      </div>

      {/* Children */}
      {hasChildren && isOpen ? (
        <div className="space-y-1">
          {node.children!.map((c) => (
            <Node
              key={c.id}
              node={c}
              activeId={activeId}
              onSelect={onSelect}
              depth={depth + 1}
              expanded={expanded}
              toggle={toggle}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function FolderTree({
  tree,
  activeId,
  onSelect
}: {
  tree: FolderNode[];
  activeId: string | null;
  onSelect: (id: string) => void;
}) {
  // Expand state persisted
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const validIds = useMemo(() => buildIdSet(tree), [tree]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("folderTreeExpanded");
      if (!raw) return;
      const arr = JSON.parse(raw) as string[];
      const cleaned = arr.filter((id) => validIds.has(id));
      setExpanded(new Set(cleaned));
    } catch {
      // ignore
    }
  }, [validIds]);

  useEffect(() => {
    try {
      localStorage.setItem("folderTreeExpanded", JSON.stringify(Array.from(expanded)));
    } catch {
      // ignore
    }
  }, [expanded]);

  // Auto-open ancestors when selecting deep node (makes UX feel correct)
  useEffect(() => {
    if (!activeId) return;

    // Find path to activeId
    const path: string[] = [];
    const dfs = (nodes: FolderNode[], target: string): boolean => {
      for (const n of nodes) {
        path.push(n.id);
        if (n.id === target) return true;
        if (n.children?.length && dfs(n.children, target)) return true;
        path.pop();
      }
      return false;
    };

    if (dfs(tree, activeId)) {
      setExpanded((prev) => {
        const next = new Set(prev);
        // open all nodes in the path except the leaf itself
        for (let i = 0; i < path.length - 1; i++) next.add(path[i]);
        return next;
      });
    }
  }, [activeId, tree]);

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-2">
      {tree.map((n) => (
        <Node
          key={n.id}
          node={n}
          activeId={activeId}
          onSelect={onSelect}
          depth={0}
          expanded={expanded}
          toggle={toggle}
        />
      ))}
    </div>
  );
}