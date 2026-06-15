

import { nanoid } from "../store/nanoid";

export interface LeafPane {
  type: "leaf";
  id: string;
  tabIds: string[];
  activeTabId: string | null;
}

export interface SplitNode {
  type: "split";
  id: string;
  direction: "row" | "column";
  ratio: number;
  first: PaneNode;
  second: PaneNode;
}

export type PaneNode = LeafPane | SplitNode;

export function newLeaf(tabIds: string[] = [], activeTabId: string | null = null): LeafPane {
  return { type: "leaf", id: nanoid(), tabIds, activeTabId };
}

export function walkLeaves(node: PaneNode): LeafPane[] {
  if (node.type === "leaf") return [node];
  return [...walkLeaves(node.first), ...walkLeaves(node.second)];
}

export function countLeaves(node: PaneNode): number {
  if (node.type === "leaf") return 1;
  return countLeaves(node.first) + countLeaves(node.second);
}

export function findLeaf(node: PaneNode, paneId: string): LeafPane | null {
  if (node.type === "leaf") return node.id === paneId ? node : null;
  return findLeaf(node.first, paneId) ?? findLeaf(node.second, paneId);
}

export function findLeafByTab(node: PaneNode, tabId: string): LeafPane | null {
  if (node.type === "leaf") return node.tabIds.includes(tabId) ? node : null;
  return findLeafByTab(node.first, tabId) ?? findLeafByTab(node.second, tabId);
}


export function replaceNode(root: PaneNode, targetId: string, replacement: PaneNode): PaneNode {
  if (root.id === targetId) return replacement;
  if (root.type === "leaf") return root;
  const first = replaceNode(root.first, targetId, replacement);
  const second = replaceNode(root.second, targetId, replacement);
  if (first === root.first && second === root.second) return root;
  return { ...root, first, second };
}


export function splitLeaf(
  root: PaneNode,
  paneId: string,
  direction: "row" | "column",
  newLeaf: LeafPane,
  placement: "after" | "before" = "after",
): PaneNode {
  const target = findLeaf(root, paneId);
  if (!target) return root;
  const split: SplitNode = {
    type: "split",
    id: nanoid(),
    direction,
    ratio: 0.5,
    first: placement === "after" ? target : newLeaf,
    second: placement === "after" ? newLeaf : target,
  };
  return replaceNode(root, paneId, split);
}


export function removeLeaf(root: PaneNode, paneId: string): PaneNode | null {
  if (root.type === "leaf") return root.id === paneId ? null : root;
  if (root.first.type === "leaf" && root.first.id === paneId) return root.second;
  if (root.second.type === "leaf" && root.second.id === paneId) return root.first;
  const first = removeLeaf(root.first, paneId);
  const second = removeLeaf(root.second, paneId);
  if (first === null && second === null) return null;
  if (first === null) return second;
  if (second === null) return first;
  if (first === root.first && second === root.second) return root;
  return { ...root, first, second };
}

export function setRatio(root: PaneNode, splitId: string, ratio: number): PaneNode {
  const clamped = Math.max(0.1, Math.min(0.9, ratio));
  if (root.type === "leaf") return root;
  if (root.id === splitId) return { ...root, ratio: clamped };
  const first = setRatio(root.first, splitId, clamped);
  const second = setRatio(root.second, splitId, clamped);
  if (first === root.first && second === root.second) return root;
  return { ...root, first, second };
}


type Direction = "left" | "right" | "up" | "down";

interface AncestorStep { split: SplitNode; cameFrom: "first" | "second" }

function pathToLeaf(root: PaneNode, paneId: string, acc: AncestorStep[] = []): AncestorStep[] | null {
  if (root.type === "leaf") return root.id === paneId ? acc : null;
  const left = pathToLeaf(root.first, paneId, [...acc, { split: root, cameFrom: "first" }]);
  if (left) return left;
  return pathToLeaf(root.second, paneId, [...acc, { split: root, cameFrom: "second" }]);
}

function descendNearest(
  node: PaneNode,
  preferred: "first" | "second",
  axis: "row" | "column",
): LeafPane {
  while (node.type === "split") {
    if (node.direction === axis) {
      node = node[preferred === "first" ? "second" : "first"];
    } else {
      node = node.first;
    }
  }
  return node;
}

export function findNeighbor(root: PaneNode, paneId: string, direction: Direction): LeafPane | null {
  const path = pathToLeaf(root, paneId);
  if (!path) return null;
  const axis: "row" | "column" = (direction === "left" || direction === "right") ? "row" : "column";
  const wantNext = direction === "right" || direction === "down";

  for (let i = path.length - 1; i >= 0; i--) {
    const step = path[i]!;
    if (step.split.direction !== axis) continue;
    if (wantNext && step.cameFrom === "first") {
      return descendNearest(step.split.second, "first", axis);
    }
    if (!wantNext && step.cameFrom === "second") {
      return descendNearest(step.split.first, "second", axis);
    }
  }
  return null;
}
