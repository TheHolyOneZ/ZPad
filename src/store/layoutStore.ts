import { create } from "zustand";
import {
  countLeaves,
  findLeaf,
  findLeafByTab,
  findNeighbor,
  newLeaf,
  PaneNode,
  removeLeaf,
  replaceNode,
  setRatio as treeSetRatio,
  splitLeaf,
  walkLeaves,
} from "../util/paneTree";

const MAX_PANES = 4;

interface LayoutStore {
  root: PaneNode;
  activePaneId: string;

  initialize: (tabIds: string[], activeTabId: string | null) => void;
  splitActive: (direction: "row" | "column", withTabId?: string) => boolean;
  setActivePane: (paneId: string) => void;
  setActiveTab: (paneId: string, tabId: string | null) => void;
  addTabToActive: (tabId: string, makeActive?: boolean) => void;
  addTabToPane: (paneId: string, tabId: string, makeActive?: boolean) => void;
  removeTabEverywhere: (tabId: string) => void;
  removeTabFromPane: (paneId: string, tabId: string) => void;
  reorderTabInPane: (paneId: string, from: number, to: number) => void;
  setRatio: (splitId: string, ratio: number) => void;
  focusNeighbor: (direction: "left" | "right" | "up" | "down") => void;
  closeActivePane: () => string[];

  getActivePane: () => ReturnType<typeof getActivePaneInternal>;
  getActiveTabId: () => string | null;
}

function getActivePaneInternal(root: PaneNode, paneId: string) {
  return findLeaf(root, paneId) ?? walkLeaves(root)[0]!;
}

function collapseEmptyPanes(root: PaneNode, preferredActiveId: string): { root: PaneNode; activePaneId: string } {

  let cur = root;
  while (true) {
    const leaves = walkLeaves(cur);
    if (leaves.length <= 1) break;
    const empty = leaves.find((l) => l.tabIds.length === 0);
    if (!empty) break;
    const next = removeLeaf(cur, empty.id);
    if (!next) break;
    cur = next;
  }
  const after = walkLeaves(cur);
  const stillActive = after.find((l) => l.id === preferredActiveId);
  return { root: cur, activePaneId: stillActive?.id ?? after[0]!.id };
}

export const useLayoutStore = create<LayoutStore>((set, get) => {
  const initialLeaf = newLeaf();
  return {
    root: initialLeaf,
    activePaneId: initialLeaf.id,

    initialize(tabIds, activeTabId) {
      const leaf = newLeaf(tabIds, activeTabId);
      set({ root: leaf, activePaneId: leaf.id });
    },

    splitActive(direction, withTabId) {
      const { root, activePaneId } = get();
      if (countLeaves(root) >= MAX_PANES) return false;
      const target = findLeaf(root, activePaneId);
      if (!target) return false;
      const fresh = newLeaf(
        withTabId ? [withTabId] : [],
        withTabId ?? null,
      );
      set({
        root: splitLeaf(root, activePaneId, direction, fresh, "after"),
        activePaneId: fresh.id,
      });
      return true;
    },

    setActivePane(paneId) {
      const { root } = get();
      if (findLeaf(root, paneId)) set({ activePaneId: paneId });
    },

    setActiveTab(paneId, tabId) {
      const { root } = get();
      const leaf = findLeaf(root, paneId);
      if (!leaf) return;
      const updated = { ...leaf, activeTabId: tabId };
      set({ root: replaceNode(root, paneId, updated), activePaneId: paneId });
    },

    addTabToActive(tabId, makeActive = true) {
      const { activePaneId } = get();
      get().addTabToPane(activePaneId, tabId, makeActive);
    },

    addTabToPane(paneId, tabId, makeActive = true) {
      const { root } = get();
      const leaf = findLeaf(root, paneId);
      if (!leaf) return;
      if (leaf.tabIds.includes(tabId)) {
        if (makeActive) {
          set({ root: replaceNode(root, paneId, { ...leaf, activeTabId: tabId }) });
        }
        return;
      }
      const updated = {
        ...leaf,
        tabIds: [...leaf.tabIds, tabId],
        activeTabId: makeActive ? tabId : leaf.activeTabId,
      };
      set({ root: replaceNode(root, paneId, updated) });
    },

    removeTabEverywhere(tabId) {
      const { root, activePaneId } = get();
      let next = root;
      for (const leaf of walkLeaves(root)) {
        if (!leaf.tabIds.includes(tabId)) continue;
        const tabIds = leaf.tabIds.filter((t) => t !== tabId);
        let activeTabId = leaf.activeTabId;
        if (activeTabId === tabId) {
          const idx = leaf.tabIds.indexOf(tabId);
          activeTabId = tabIds[Math.min(idx, tabIds.length - 1)] ?? null;
        }
        next = replaceNode(next, leaf.id, { ...leaf, tabIds, activeTabId });
      }
      const { root: collapsed, activePaneId: nextActive } = collapseEmptyPanes(next, activePaneId);
      set({ root: collapsed, activePaneId: nextActive });
    },

    removeTabFromPane(paneId, tabId) {
      const { root, activePaneId } = get();
      const leaf = findLeaf(root, paneId);
      if (!leaf) return;
      const tabIds = leaf.tabIds.filter((t) => t !== tabId);
      let activeTabId = leaf.activeTabId;
      if (activeTabId === tabId) {
        const idx = leaf.tabIds.indexOf(tabId);
        activeTabId = tabIds[Math.min(idx, tabIds.length - 1)] ?? null;
      }
      const updated = { ...leaf, tabIds, activeTabId };
      const next = replaceNode(root, paneId, updated);
      const { root: collapsed, activePaneId: nextActive } = collapseEmptyPanes(next, activePaneId);
      set({ root: collapsed, activePaneId: nextActive });
    },

    reorderTabInPane(paneId, from, to) {
      const { root } = get();
      const leaf = findLeaf(root, paneId);
      if (!leaf) return;
      if (from < 0 || to < 0 || from >= leaf.tabIds.length || to >= leaf.tabIds.length) return;
      const tabIds = [...leaf.tabIds];
      const [moved] = tabIds.splice(from, 1);
      if (!moved) return;
      tabIds.splice(to, 0, moved);
      set({ root: replaceNode(root, paneId, { ...leaf, tabIds }) });
    },

    setRatio(splitId, ratio) {
      const { root } = get();
      set({ root: treeSetRatio(root, splitId, ratio) });
    },

    focusNeighbor(direction) {
      const { root, activePaneId } = get();
      const neighbor = findNeighbor(root, activePaneId, direction);
      if (neighbor) set({ activePaneId: neighbor.id });
    },

    closeActivePane() {
      const { root, activePaneId } = get();
      const leaves = walkLeaves(root);
      if (leaves.length <= 1) return [];
      const leaf = findLeaf(root, activePaneId);
      if (!leaf) return [];
      const tabIds = [...leaf.tabIds];
      let next = removeLeaf(root, activePaneId);
      if (!next) return [];
      const remaining = walkLeaves(next);
      const newActiveId = remaining[0]!.id;

      const existing = new Set<string>();
      for (const l of remaining) for (const t of l.tabIds) existing.add(t);
      const unique = tabIds.filter((t) => !existing.has(t));
      if (unique.length > 0) {
        const target = findLeaf(next, newActiveId)!;
        const merged = {
          ...target,
          tabIds: [...target.tabIds, ...unique],
          activeTabId: target.activeTabId ?? unique[0] ?? null,
        };
        next = replaceNode(next, newActiveId, merged);
      }
      set({ root: next, activePaneId: newActiveId });
      return tabIds;
    },

    getActivePane() {
      const { root, activePaneId } = get();
      return getActivePaneInternal(root, activePaneId);
    },

    getActiveTabId() {
      return get().getActivePane().activeTabId;
    },
  };
});


export { findLeafByTab, walkLeaves };
