import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  FileText,
  Folder,
  FolderPlus,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { FluentAdaptiveIcon } from "../components/FluentRegularIcons";
import { useSettings, type SystemSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";
import { getViveFeatures } from "../utils/viveFeatures";

const REGISTRY_STORAGE_KEY = "sparkle_registry_v1";
const VIVE_FEATURES_REG_PATH =
  "Computer\\HKEY_LOCAL_MACHINE\\System\\Controls\\Features\\ViveFeatures";

type RegValueType = "REG_SZ" | "REG_DWORD" | "REG_EXPAND_SZ" | "REG_BINARY";

interface RegValueEntry {
  name: string;
  type: RegValueType;
  data: string;
  viveId?: string;
  viveKey?: keyof SystemSettings;
}

interface RegKeyNode {
  path: string;
  name: string;
  values: RegValueEntry[];
}

const DEFAULT_REGISTRY_KEYS: RegKeyNode[] = [
  {
    path: "Computer",
    name: "Computer",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_CLASSES_ROOT",
    name: "HKEY_CLASSES_ROOT",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_CLASSES_ROOT\\.sod",
    name: ".sod",
    values: [
      { name: "(Default)", type: "REG_SZ", data: "Sodium.AppManifest" },
      { name: "Content Type", type: "REG_SZ", data: "application/x-sodium-package" },
    ],
  },
  {
    path: "Computer\\HKEY_CURRENT_USER",
    name: "HKEY_CURRENT_USER",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_CURRENT_USER\\Software",
    name: "Software",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_CURRENT_USER\\Software\\Sodium",
    name: "Sodium",
    values: [
      { name: "(Default)", type: "REG_SZ", data: "(value not set)" },
      { name: "Edition", type: "REG_SZ", data: "Sodium 27 Pro" },
      { name: "BuildBranch", type: "REG_SZ", data: "rs_sodium_milestone1" },
    ],
  },
  {
    path: "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Personalization",
    name: "Personalization",
    values: [
      { name: "AppsUseLightTheme", type: "REG_DWORD", data: "0" },
      { name: "EnableSpatialGlass", type: "REG_DWORD", data: "1" },
      { name: "TaskbarAlignment", type: "REG_SZ", data: "center" },
      { name: "TaskbarLocation", type: "REG_SZ", data: "bottom" },
      { name: "EnableStartScreen", type: "REG_DWORD", data: "1" },
    ],
  },
  {
    path: "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Element",
    name: "Element",
    values: [
      { name: "TrackingPrevention", type: "REG_DWORD", data: "2" },
      { name: "ShowBookmarksBar", type: "REG_DWORD", data: "1" },
      { name: "StartupUrl", type: "REG_SZ", data: "element://newtab" },
    ],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE",
    name: "HKEY_LOCAL_MACHINE",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\SOFTWARE",
    name: "SOFTWARE",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion",
    name: "CurrentVersion",
    values: [
      { name: "ProductName", type: "REG_SZ", data: "Sodium 27 Workstation" },
      { name: "CurrentBuild", type: "REG_SZ", data: "vNext" },
      { name: "DisplayVersion", type: "REG_SZ", data: "vNext" },
      { name: "SystemRoot", type: "REG_EXPAND_SZ", data: "%SystemRoot%\\Sodium" },
    ],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\System",
    name: "System",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\System\\Controls",
    name: "Controls",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\System\\Controls\\Features",
    name: "Features",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: VIVE_FEATURES_REG_PATH,
    name: "ViveFeatures",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_LOCAL_MACHINE\\System\\CurrentControlSet\\Control\\Session Manager",
    name: "Session Manager",
    values: [
      { name: "BootExecute", type: "REG_SZ", data: "autocheck autochk *" },
      { name: "ShellProcess", type: "REG_SZ", data: "element.exe" },
      { name: "ProtectionMode", type: "REG_DWORD", data: "1" },
    ],
  },
  {
    path: "Computer\\HKEY_USERS",
    name: "HKEY_USERS",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_USERS\\.DEFAULT",
    name: ".DEFAULT",
    values: [{ name: "LocaleName", type: "REG_SZ", data: "en-US" }],
  },
  {
    path: "Computer\\HKEY_CURRENT_CONFIG",
    name: "HKEY_CURRENT_CONFIG",
    values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
  },
  {
    path: "Computer\\HKEY_CURRENT_CONFIG\\System\\CurrentControlSet\\Control\\VIDEO",
    name: "VIDEO",
    values: [
      { name: "VSyncMode", type: "REG_DWORD", data: "1" },
      { name: "ColorDepth", type: "REG_DWORD", data: "32" },
    ],
  },
];

function normalizeSystemPathCase(path: string): string {
  return path.replace(
    /^Computer\\HKEY_LOCAL_MACHINE\\SYSTEM(?=\\|$)/i,
    "Computer\\HKEY_LOCAL_MACHINE\\System",
  );
}

function mergeWithDefaultRegistryKeys(loaded: RegKeyNode[]): RegKeyNode[] {
  const byLowerPath = new Map<string, RegKeyNode>();
  for (const rawNode of loaded) {
    const normalizedPath = normalizeSystemPathCase(rawNode.path);
    const normalizedName = normalizedPath.split("\\").pop() || rawNode.name;
    byLowerPath.set(normalizedPath.toLowerCase(), {
      ...rawNode,
      path: normalizedPath,
      name: normalizedName,
    });
  }
  for (const defNode of DEFAULT_REGISTRY_KEYS) {
    if (!byLowerPath.has(defNode.path.toLowerCase())) {
      byLowerPath.set(defNode.path.toLowerCase(), defNode);
    }
  }
  return Array.from(byLowerPath.values());
}

function loadRegistryKeys(): RegKeyNode[] {
  if (typeof window === "undefined") return DEFAULT_REGISTRY_KEYS;
  try {
    const raw = localStorage.getItem(REGISTRY_STORAGE_KEY);
    if (!raw) return DEFAULT_REGISTRY_KEYS;
    const parsed = JSON.parse(raw) as RegKeyNode[];
    return Array.isArray(parsed) && parsed.length > 0
      ? mergeWithDefaultRegistryKeys(parsed)
      : DEFAULT_REGISTRY_KEYS;
  } catch {
    return DEFAULT_REGISTRY_KEYS;
  }
}

function getParentPath(path: string): string | null {
  const idx = path.lastIndexOf("\\");
  if (idx <= 0) return null;
  return path.slice(0, idx);
}

function formatRegData(type: RegValueType, data: string): string {
  if (type === "REG_DWORD") {
    const num = Number(data) || 0;
    return `0x${num.toString(16).padStart(8, "0")} (${num})`;
  }
  return data;
}

export const RegistryEditor: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
}> = () => {
  const { settings, updateSetting } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [keys, setKeys] = useState<RegKeyNode[]>(loadRegistryKeys);
  const [selectedPath, setSelectedPath] = useState<string>(
    "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Personalization",
  );
  const [addressInput, setAddressInput] = useState<string>(
    "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Personalization",
  );
  const [expandedPaths, setExpandedPaths] = useState<Record<string, boolean>>({
    Computer: true,
    "Computer\\HKEY_CURRENT_USER": true,
    "Computer\\HKEY_CURRENT_USER\\Software": true,
    "Computer\\HKEY_CURRENT_USER\\Software\\Sodium": true,
    "Computer\\HKEY_LOCAL_MACHINE": true,
    "Computer\\HKEY_LOCAL_MACHINE\\System": true,
    "Computer\\HKEY_LOCAL_MACHINE\\System\\Controls": true,
    "Computer\\HKEY_LOCAL_MACHINE\\System\\Controls\\Features": true,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [editingValue, setEditingValue] = useState<{
    keyPath: string;
    value: RegValueEntry;
    isNew?: boolean;
  } | null>(null);
  const [editName, setEditName] = useState("");
  const [editType, setEditType] = useState<RegValueType>("REG_SZ");
  const [editData, setEditData] = useState("");

  const [newKeyParent, setNewKeyParent] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(REGISTRY_STORAGE_KEY, JSON.stringify(keys));
    } catch {
      // ignore
    }
  }, [keys]);

  // Sync live OS settings into Personalization & ViveFeatures keys
  const effectiveKeys = useMemo(() => {
    return keys.map((node) => {
      if (node.path.toLowerCase() === VIVE_FEATURES_REG_PATH.toLowerCase()) {
        const viveEntries: RegValueEntry[] = getViveFeatures().map((feat) => ({
          name: feat.name,
          type: "REG_DWORD",
          data: settings[feat.key] ? "1" : "0",
          viveId: feat.id,
          viveKey: feat.key,
        }));
        const customExtra = node.values.filter(
          (v) =>
            v.name !== "(Default)" &&
            !viveEntries.some((ve) => ve.name.toLowerCase() === v.name.toLowerCase()),
        );
        return {
          ...node,
          values: [
            { name: "(Default)", type: "REG_SZ" as RegValueType, data: "(value not set)" },
            ...viveEntries,
            ...customExtra,
          ],
        };
      }
      if (node.path !== "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Personalization") {
        return node;
      }
      return {
        ...node,
        values: node.values.map((v) => {
          if (v.name === "AppsUseLightTheme") {
            return { ...v, data: settings.theme === "light" ? "1" : "0" };
          }
          if (v.name === "EnableSpatialGlass") {
            return { ...v, data: settings.spatialGlass ? "1" : "0" };
          }
          if (v.name === "TaskbarAlignment") {
            return { ...v, data: settings.taskbarAlignment || "center" };
          }
          if (v.name === "TaskbarLocation") {
            return { ...v, data: settings.taskbarLocation || "bottom" };
          }
          if (v.name === "EnableStartScreen") {
            return { ...v, data: settings.startScreen ? "1" : "0" };
          }
          return v;
        }),
      };
    });
  }, [keys, settings]);

  useEffect(() => {
    setAddressInput(selectedPath);
  }, [selectedPath]);

  // Ensure intermediate ancestor nodes exist so tree renders cleanly
  const allNodesMap = useMemo(() => {
    const map = new Map<string, RegKeyNode>();
    for (const k of effectiveKeys) {
      map.set(k.path, k);
      const parts = k.path.split("\\");
      for (let i = 1; i < parts.length; i++) {
        const ancestorPath = parts.slice(0, i).join("\\");
        if (!map.has(ancestorPath)) {
          map.set(ancestorPath, {
            path: ancestorPath,
            name: parts[i - 1],
            values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
          });
        }
      }
    }
    return map;
  }, [effectiveKeys]);

  const childrenByParent = useMemo(() => {
    const map = new Map<string, RegKeyNode[]>();
    for (const node of allNodesMap.values()) {
      const parent = getParentPath(node.path);
      if (!parent) continue;
      const list = map.get(parent) || [];
      list.push(node);
      map.set(parent, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name));
    }
    return map;
  }, [allNodesMap]);

  const selectedNode = allNodesMap.get(selectedPath) || allNodesMap.get("Computer")!;

  const filteredValues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return selectedNode.values;
    return selectedNode.values.filter(
      (v) =>
        v.name.toLowerCase().includes(q) ||
        v.data.toLowerCase().includes(q) ||
        Boolean(v.viveId && v.viveId.toLowerCase().includes(q)),
    );
  }, [selectedNode, searchQuery]);

  const toggleExpand = (path: string) => {
    setExpandedPaths((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const navigateToAddress = (target: string) => {
    const cleaned = target
      .trim()
      .replace(/^HKEY_/i, "Computer\\HKEY_")
      .replace(/\\+$/, "");
    let resolvedPath = allNodesMap.has(cleaned) ? cleaned : undefined;
    if (!resolvedPath) {
      const cleanedLower = cleaned.toLowerCase();
      for (const candidatePath of allNodesMap.keys()) {
        if (candidatePath.toLowerCase() === cleanedLower) {
          resolvedPath = candidatePath;
          break;
        }
      }
    }
    if (resolvedPath) {
      const parts = resolvedPath.split("\\");
      const nextExpanded = { ...expandedPaths };
      for (let i = 1; i < parts.length; i++) {
        nextExpanded[parts.slice(0, i).join("\\")] = true;
      }
      setExpandedPaths(nextExpanded);
      setSelectedPath(resolvedPath);
    } else {
      showAppToast(`Registry key not found: ${cleaned}`, { source: "regedit" });
    }
  };

  const applyLiveBridgeIfApplicable = (keyPath: string, valName: string, nextData: string) => {
    if (keyPath.toLowerCase() === VIVE_FEATURES_REG_PATH.toLowerCase()) {
      const cleanVal = valName.trim().toLowerCase();
      const matchedFeat = getViveFeatures().find(
        (f) => f.name.toLowerCase() === cleanVal || f.id === valName.trim(),
      );
      if (matchedFeat) {
        updateSetting(matchedFeat.key, Number(nextData) === 1);
      }
      return;
    }
    if (keyPath !== "Computer\\HKEY_CURRENT_USER\\Software\\Sodium\\Personalization") return;
    if (valName === "AppsUseLightTheme") {
      updateSetting("theme", Number(nextData) === 1 ? "light" : "dark");
    } else if (valName === "EnableSpatialGlass") {
      updateSetting("spatialGlass", Number(nextData) === 1);
    } else if (valName === "TaskbarAlignment" && (nextData === "center" || nextData === "left")) {
      updateSetting("taskbarAlignment", nextData);
    } else if (
      valName === "TaskbarLocation" &&
      ["bottom", "top", "left", "right"].includes(nextData)
    ) {
      updateSetting("taskbarLocation", nextData as "bottom" | "top" | "left" | "right");
    } else if (valName === "EnableStartScreen") {
      updateSetting("startScreen", Number(nextData) === 1);
    }
  };

  const handleSaveValueModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingValue) return;
    const cleanName = editName.trim() || "(Default)";
    const cleanData =
      editType === "REG_DWORD" ? String(Math.max(0, Number(editData) || 0)) : editData;

    setKeys((prev) => {
      const exists = prev.some((k) => k.path === editingValue.keyPath);
      const baseList = exists
        ? prev
        : [
            ...prev,
            {
              path: editingValue.keyPath,
              name: editingValue.keyPath.split("\\").pop() || editingValue.keyPath,
              values: [
                { name: "(Default)", type: "REG_SZ" as RegValueType, data: "(value not set)" },
              ],
            },
          ];
      return baseList.map((node) => {
        if (node.path !== editingValue.keyPath) return node;
        if (editingValue.isNew) {
          return {
            ...node,
            values: [...node.values, { name: cleanName, type: editType, data: cleanData }],
          };
        }
        return {
          ...node,
          values: node.values.map((v) =>
            v.name === editingValue.value.name
              ? { name: cleanName, type: editType, data: cleanData }
              : v,
          ),
        };
      });
    });

    applyLiveBridgeIfApplicable(editingValue.keyPath, cleanName, cleanData);
    setEditingValue(null);
    showAppToast(`Updated ${cleanName}`, { source: "regedit" });
  };

  const handleCreateSubkey = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyParent || !newKeyName.trim()) return;
    const clean = newKeyName.trim().replace(/\\/g, "");
    const nextPath = `${newKeyParent}\\${clean}`;
    if (allNodesMap.has(nextPath)) {
      showAppToast("A subkey with that name already exists", { source: "regedit" });
      return;
    }
    setKeys((prev) => [
      ...prev,
      {
        path: nextPath,
        name: clean,
        values: [{ name: "(Default)", type: "REG_SZ", data: "(value not set)" }],
      },
    ]);
    setExpandedPaths((prev) => ({ ...prev, [newKeyParent]: true }));
    setSelectedPath(nextPath);
    setNewKeyParent(null);
    setNewKeyName("");
  };

  const handleDeleteKey = (path: string) => {
    if (path === "Computer" || path.split("\\").length <= 2) {
      showAppToast("Cannot delete root registry hive", { source: "regedit" });
      return;
    }
    setKeys((prev) => prev.filter((k) => k.path !== path && !k.path.startsWith(`${path}\\`)));
    const parent = getParentPath(path) || "Computer";
    setSelectedPath(parent);
    showAppToast("Deleted registry key", { source: "regedit" });
  };

  const handleExportReg = () => {
    const lines = ["Windows Registry Editor Version 5.00", ""];
    const exportNodes = effectiveKeys.filter(
      (k) => k.path === selectedPath || k.path.startsWith(`${selectedPath}\\`),
    );
    for (const node of exportNodes) {
      const regHeader = node.path.replace(/^Computer\\/, "");
      if (!regHeader || regHeader === "Computer") continue;
      lines.push(`[${regHeader}]`);
      for (const v of node.values) {
        const keyPart = v.name === "(Default)" ? "@" : `"${v.name}"`;
        if (v.type === "REG_DWORD") {
          const hex = (Number(v.data) || 0).toString(16).padStart(8, "0");
          lines.push(`${keyPart}=dword:${hex}`);
        } else {
          lines.push(`${keyPart}="${v.data}"`);
        }
      }
      lines.push("");
    }
    const blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${selectedNode.name || "export"}.reg`;
    a.click();
    URL.revokeObjectURL(a.href);
    showAppToast("Exported .reg branch", { source: "regedit" });
  };

  const renderTree = (nodePath: string, depth = 0): React.ReactNode => {
    const node = allNodesMap.get(nodePath);
    if (!node) return null;
    const children = childrenByParent.get(nodePath) || [];
    const isExpanded = Boolean(expandedPaths[nodePath]);
    const isSelected = selectedPath === nodePath;

    return (
      <div key={nodePath}>
        <div
          onClick={() => setSelectedPath(nodePath)}
          style={{ paddingLeft: `${depth * 14 + 8}px` }}
          className={`h-7 pr-2 rounded-[5px] mx-1 flex items-center gap-1.5 text-[12px] cursor-pointer transition-colors ${
            isSelected
              ? "bg-[#0078d4]/15 dark:bg-[#4cc2ff]/20 text-[#005a9e] dark:text-[#7dd3fc] font-medium"
              : "hover:bg-black/[0.045] dark:hover:bg-white/[0.06]"
          }`}
        >
          {children.length > 0 ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleExpand(nodePath);
              }}
              className="w-4 h-4 flex items-center justify-center rounded hover:bg-black/10 dark:hover:bg-white/10 shrink-0 cursor-pointer"
            >
              {isExpanded ? (
                <FluentAdaptiveIcon
                  glyph="chevronDown"
                  legacy={<ChevronDown className="w-3 h-3 opacity-75" />}
                  className="w-3 h-3 opacity-75"
                />
              ) : (
                <FluentAdaptiveIcon
                  glyph="chevronRight"
                  legacy={<ChevronRight className="w-3 h-3 opacity-75" />}
                  className="w-3 h-3 opacity-75"
                />
              )}
            </button>
          ) : (
            <span className="w-4 shrink-0" />
          )}
          <FluentAdaptiveIcon
            glyph="folder"
            legacy={
              <Folder
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? "text-[#0078d4] dark:text-[#4cc2ff]" : "text-amber-500"
                }`}
              />
            }
            className={`w-3.5 h-3.5 shrink-0 ${
              isSelected ? "text-[#0078d4] dark:text-[#4cc2ff]" : "text-amber-500"
            }`}
          />
          <span className="truncate">{node.name}</span>
        </div>
        {isExpanded && children.map((child) => renderTree(child.path, depth + 1))}
      </div>
    );
  };

  return (
    <div
      className={`${isDark ? "dark" : ""} w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] border border-black/10 dark:border-white/10"
      } flex flex-col overflow-hidden bg-[#f4f5f7] dark:bg-[#1e2127] text-[#111827] dark:text-[#f3f4f6] select-none`}
    >
      {/* WinUI 3 Command Bar */}
      <div className="px-3 py-2 bg-[#f9fafb] dark:bg-[#262a32] border-b border-black/[0.07] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <FluentAdaptiveIcon
            glyph="keyMultiple"
            legacy={<KeyRound className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff] mr-1" />}
            className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff] mr-1"
          />
          <button
            type="button"
            onClick={() => setNewKeyParent(selectedPath)}
            className="h-7 px-2.5 rounded-[5px] bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <FluentAdaptiveIcon
              glyph="folderAdd"
              legacy={<FolderPlus className="w-3.5 h-3.5 text-amber-500" />}
              className="w-3.5 h-3.5 text-amber-500"
            />
            <span>New Key</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingValue({
                keyPath: selectedPath,
                value: { name: "NewValue", type: "REG_SZ", data: "" },
                isNew: true,
              });
              setEditName(`Value${selectedNode.values.length}`);
              setEditType("REG_SZ");
              setEditData("");
            }}
            className="h-7 px-2.5 rounded-[5px] bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <FluentAdaptiveIcon
              glyph="add"
              legacy={<Plus className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />}
              className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]"
            />
            <span>New Value</span>
          </button>
          <button
            type="button"
            onClick={handleExportReg}
            className="h-7 px-2.5 rounded-[5px] bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <FluentAdaptiveIcon
              glyph="download"
              legacy={<Download className="w-3.5 h-3.5" />}
              className="w-3.5 h-3.5"
            />
            <span>Export .reg</span>
          </button>
          <button
            type="button"
            onClick={() => handleDeleteKey(selectedPath)}
            className="h-7 px-2.5 rounded-[5px] bg-red-500/10 hover:bg-red-500/20 text-red-600 dark:text-red-400 flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <FluentAdaptiveIcon
              glyph="delete"
              legacy={<Trash2 className="w-3.5 h-3.5" />}
              className="w-3.5 h-3.5"
            />
            <span className="hidden sm:inline">Delete Key</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <FluentAdaptiveIcon
              glyph="search"
              legacy={
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
              }
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter values or ID..."
              className="h-7 pl-8 pr-2.5 rounded-[5px] bg-white dark:bg-[#191c22] border border-black/10 dark:border-white/10 text-xs outline-none w-36 sm:w-44 select-text"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setKeys(DEFAULT_REGISTRY_KEYS);
              showAppToast("Registry defaults restored", { source: "regedit" });
            }}
            title="Reset registry defaults"
            className="h-7 px-2.5 rounded-[5px] bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.08] flex items-center gap-1 text-xs cursor-pointer"
          >
            <FluentAdaptiveIcon
              glyph="refresh"
              legacy={<RotateCcw className="w-3.5 h-3.5" />}
              className="w-3.5 h-3.5"
            />
          </button>
        </div>
      </div>

      {/* Address Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          navigateToAddress(addressInput);
        }}
        className="px-3 py-1.5 bg-[#f4f5f7] dark:bg-[#21252c] border-b border-black/[0.07] dark:border-white/[0.07] flex items-center gap-2 shrink-0"
      >
        <input
          type="text"
          aria-label="Registry path"
          value={addressInput}
          onChange={(e) => setAddressInput(e.target.value)}
          className="flex-1 h-7 px-2.5 rounded-[5px] bg-white dark:bg-[#171a20] border border-black/10 dark:border-white/10 font-mono text-[11.5px] outline-none focus:border-[#0078d4] select-text"
        />
        <button
          type="submit"
          className="h-7 px-3 rounded-[5px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer"
        >
          Go
        </button>
      </form>

      {/* Main Split View */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Hive Tree */}
        <div className="w-[240px] sm:w-[270px] border-r border-black/[0.07] dark:border-white/[0.07] bg-[#f8f9fb] dark:bg-[#22262e] overflow-y-auto sidebar-scroller py-2 shrink-0">
          {renderTree("Computer", 0)}
        </div>

        {/* Right Value List */}
        <div className="flex-1 overflow-auto sidebar-scroller bg-white dark:bg-[#1b1e24]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#f9fafb] dark:bg-[#252931] border-b border-black/[0.07] dark:border-white/[0.07] text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
              <tr>
                <th className="py-2 px-3 w-[34%]">Name</th>
                <th className="py-2 px-3 w-[18%]">Type</th>
                <th className="py-2 px-3">Data</th>
                <th className="py-2 px-3 w-28 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
              {filteredValues.map((val) => {
                const viveEnabled = val.viveKey ? Number(val.data) === 1 : false;
                return (
                  <tr
                    key={val.name}
                    onDoubleClick={() => {
                      setEditingValue({ keyPath: selectedPath, value: val });
                      setEditName(val.name);
                      setEditType(val.type);
                      setEditData(val.data);
                    }}
                    className="hover:bg-[#0078d4]/[0.06] dark:hover:bg-[#4cc2ff]/[0.08] cursor-pointer"
                  >
                    <td className="py-2 px-3 font-medium">
                      <div className="flex items-center gap-2 min-w-0">
                        <FluentAdaptiveIcon
                          glyph="document"
                          legacy={
                            <FileText className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
                          }
                          className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0"
                        />
                        <span className="truncate">{val.name}</span>
                        {val.viveId && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.09] font-mono text-neutral-500 dark:text-neutral-400 shrink-0">
                            {val.viveId}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-3 font-mono text-[11px] opacity-75">{val.type}</td>
                    <td className="py-2 px-3 font-mono text-[11.5px] break-all select-text">
                      {formatRegData(val.type, val.data)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        {val.viveKey && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              const nextEnabled = !viveEnabled;
                              updateSetting(val.viveKey!, nextEnabled);
                              showAppToast(
                                `${val.name} = ${nextEnabled ? "1 (Enabled)" : "0 (Disabled)"}`,
                                { source: "regedit" },
                              );
                            }}
                            aria-label={`Toggle ${val.name}`}
                            className={`px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer border-none ${
                              viveEnabled
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25"
                                : "bg-black/[0.06] dark:bg-white/[0.08] text-neutral-600 dark:text-neutral-300 hover:bg-[#0078d4]/15 hover:text-[#0078d4] dark:hover:text-[#4cc2ff]"
                            }`}
                          >
                            {viveEnabled ? "On" : "Off"}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingValue({ keyPath: selectedPath, value: val });
                            setEditName(val.name);
                            setEditType(val.type);
                            setEditData(val.data);
                          }}
                          className="px-2 py-0.5 rounded bg-black/[0.05] dark:bg-white/[0.08] hover:bg-[#0078d4] hover:text-white text-[11px] cursor-pointer"
                        >
                          Edit
                        </button>
                        {val.name !== "(Default)" && !val.viveKey && (
                          <button
                            type="button"
                            onClick={() =>
                              setKeys((prev) =>
                                prev.map((node) =>
                                  node.path === selectedPath
                                    ? {
                                        ...node,
                                        values: node.values.filter((v) => v.name !== val.name),
                                      }
                                    : node,
                                ),
                              )
                            }
                            aria-label={`Delete ${val.name}`}
                            className="p-1 rounded hover:bg-red-500/15 text-red-500 cursor-pointer"
                          >
                            <FluentAdaptiveIcon
                              glyph="delete"
                              legacy={<Trash2 className="w-3 h-3" />}
                              className="w-3 h-3"
                            />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Status Bar */}
      <div className="h-6 px-3 bg-[#f4f5f7] dark:bg-[#23272f] border-t border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
        <span className="truncate font-mono">{selectedPath}</span>
        <span>{filteredValues.length} values</span>
      </div>

      {/* Edit / Create Value Modal */}
      {editingValue && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveValueModal}
            className="w-full max-w-md rounded-[10px] bg-white dark:bg-[#2a2e37] border border-black/10 dark:border-white/15 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {editingValue.isNew
                  ? "New Registry Value"
                  : `Edit ${editingValue.value.type.replace("REG_", "")} Value`}
              </h2>
              <button
                type="button"
                onClick={() => setEditingValue(null)}
                className="w-7 h-7 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Value name</label>
                <input
                  type="text"
                  value={editName}
                  disabled={!editingValue.isNew && editingValue.value.name === "(Default)"}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-[5px] bg-black/[0.03] dark:bg-[#1b1e24] border border-black/15 dark:border-white/15 outline-none select-text"
                />
              </div>
              {editingValue.isNew && (
                <div>
                  <label className="block font-medium mb-1">Value type</label>
                  <select
                    value={editType}
                    onChange={(e) => setEditType(e.target.value as RegValueType)}
                    className="w-full h-8 px-2.5 rounded-[5px] bg-black/[0.03] dark:bg-[#1b1e24] border border-black/15 dark:border-white/15"
                  >
                    <option value="REG_SZ">REG_SZ (String)</option>
                    <option value="REG_DWORD">REG_DWORD (32-bit)</option>
                    <option value="REG_EXPAND_SZ">REG_EXPAND_SZ (Expandable String)</option>
                    <option value="REG_BINARY">REG_BINARY (Binary Data)</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block font-medium mb-1">
                  Value data {editType === "REG_DWORD" ? "(Decimal)" : ""}
                </label>
                <input
                  type="text"
                  value={editData}
                  onChange={(e) => setEditData(e.target.value)}
                  className="w-full h-8 px-2.5 rounded-[5px] bg-white dark:bg-[#1b1e24] border border-[#0078d4] outline-none font-mono select-text"
                  autoFocus
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setEditingValue(null)}
                className="h-8 px-3.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer"
              >
                OK
              </button>
            </div>
          </form>
        </div>
      )}

      {/* New Key Modal */}
      {newKeyParent && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSubkey}
            className="w-full max-w-sm rounded-[10px] bg-white dark:bg-[#2a2e37] border border-black/10 dark:border-white/15 shadow-2xl p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold">Create Subkey</h2>
            <div className="text-xs space-y-2">
              <div className="opacity-70 font-mono text-[11px] break-all">{newKeyParent}</div>
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="NewKeyName"
                className="w-full h-8 px-2.5 rounded-[5px] bg-white dark:bg-[#1b1e24] border border-[#0078d4] outline-none select-text"
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNewKeyParent(null)}
                className="h-8 px-3 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-8 px-4 rounded-[6px] bg-[#0078d4] text-white text-xs font-medium cursor-pointer"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
