import React, { useContext, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Download,
  FileCheck2,
  FolderLock,
  Info,
  Lock,
  RotateCcw,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { useSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";

const SECPOL_STORAGE_KEY = "sparkle_secpol_v1";

type PolicyCategoryId =
  | "password-policy"
  | "lockout-policy"
  | "audit-policy"
  | "user-rights"
  | "security-options"
  | "firewall-profiles";

interface SecurityPolicyRule {
  id: string;
  category: PolicyCategoryId;
  name: string;
  setting: string;
  defaultSetting: string;
  options?: string[];
  explain: string;
}

const POLICY_CATEGORIES: Array<{
  id: PolicyCategoryId;
  group: string;
  label: string;
}> = [
  { id: "password-policy", group: "Account Policies", label: "Password Policy" },
  { id: "lockout-policy", group: "Account Policies", label: "Account Lockout Policy" },
  { id: "audit-policy", group: "Local Policies", label: "Audit Policy" },
  { id: "user-rights", group: "Local Policies", label: "User Rights Assignment" },
  { id: "security-options", group: "Local Policies", label: "Security Options" },
  { id: "firewall-profiles", group: "Windows Defender Firewall", label: "Firewall Profiles" },
];

const DEFAULT_SECURITY_RULES: SecurityPolicyRule[] = [
  {
    id: "pol-pw-history",
    category: "password-policy",
    name: "Enforce password history",
    setting: "12 passwords remembered",
    defaultSetting: "0 passwords remembered",
    options: [
      "0 passwords remembered",
      "5 passwords remembered",
      "12 passwords remembered",
      "24 passwords remembered",
    ],
    explain:
      "Determines the number of unique new passwords that must be associated with a user account before an old password can be reused.",
  },
  {
    id: "pol-pw-maxage",
    category: "password-policy",
    name: "Maximum password age",
    setting: "90 days",
    defaultSetting: "42 days",
    options: ["30 days", "42 days", "90 days", "Password never expires"],
    explain:
      "Determines the period of time (in days) that a password can be used before the system requires the user to change it.",
  },
  {
    id: "pol-pw-minlen",
    category: "password-policy",
    name: "Minimum password length",
    setting: "10 characters",
    defaultSetting: "8 characters",
    options: ["0 characters", "8 characters", "10 characters", "14 characters"],
    explain:
      "Determines the least number of characters that a password for a user account can contain.",
  },
  {
    id: "pol-pw-complex",
    category: "password-policy",
    name: "Password must meet complexity requirements",
    setting: "Enabled",
    defaultSetting: "Enabled",
    options: ["Enabled", "Disabled"],
    explain:
      "Requires passwords to include uppercase letters, lowercase letters, digits, and non-alphanumeric characters.",
  },
  {
    id: "pol-lock-thresh",
    category: "lockout-policy",
    name: "Account lockout threshold",
    setting: "5 invalid logon attempts",
    defaultSetting: "10 invalid logon attempts",
    options: ["0 invalid logon attempts", "5 invalid logon attempts", "10 invalid logon attempts"],
    explain:
      "Determines the number of failed logon attempts that causes a user account to be locked out.",
  },
  {
    id: "pol-lock-dur",
    category: "lockout-policy",
    name: "Account lockout duration",
    setting: "15 minutes",
    defaultSetting: "15 minutes",
    options: ["5 minutes", "15 minutes", "30 minutes", "Until administrator unlocks"],
    explain:
      "Determines the number of minutes a locked-out account remains locked out before automatically unlocking.",
  },
  {
    id: "pol-audit-logon",
    category: "audit-policy",
    name: "Audit logon events",
    setting: "Success, Failure",
    defaultSetting: "Success",
    options: ["No auditing", "Success", "Failure", "Success, Failure"],
    explain: "Audits each instance of a user logging on to or logging off from this computer.",
  },
  {
    id: "pol-audit-priv",
    category: "audit-policy",
    name: "Audit privilege use",
    setting: "Failure",
    defaultSetting: "No auditing",
    options: ["No auditing", "Success", "Failure", "Success, Failure"],
    explain: "Audits each instance of a user exercising a user right on the local machine.",
  },
  {
    id: "pol-audit-obj",
    category: "audit-policy",
    name: "Audit object access",
    setting: "Success, Failure",
    defaultSetting: "No auditing",
    options: ["No auditing", "Success", "Failure", "Success, Failure"],
    explain:
      "Determines whether to audit the event of a user accessing an object—for example, a file, folder, or registry key.",
  },
  {
    id: "pol-rights-shut",
    category: "user-rights",
    name: "Shut down the system",
    setting: "Administrators, Users",
    defaultSetting: "Administrators, Users",
    options: ["Administrators", "Administrators, Users", "Administrators, Backup Operators, Users"],
    explain:
      "Determines which users who are logged on locally to the computer can shut down the operating system.",
  },
  {
    id: "pol-rights-time",
    category: "user-rights",
    name: "Change the system time",
    setting: "LOCAL SERVICE, Administrators",
    defaultSetting: "LOCAL SERVICE, Administrators",
    options: ["Administrators", "LOCAL SERVICE, Administrators", "Administrators, Users"],
    explain:
      "Determines which users and groups can change the time and date on the internal clock of the computer.",
  },
  {
    id: "pol-opt-uac",
    category: "security-options",
    name: "User Account Control: Behavior of the elevation prompt for administrators",
    setting: "Prompt for consent on the secure desktop",
    defaultSetting: "Prompt for consent on the secure desktop",
    options: [
      "Elevate without prompting",
      "Prompt for credentials on the secure desktop",
      "Prompt for consent on the secure desktop",
      "Prompt for consent for non-Windows binaries",
    ],
    explain:
      "Controls how User Account Control behaves when an administrator elevates privileges for system maintenance.",
  },
  {
    id: "pol-opt-cad",
    category: "security-options",
    name: "Interactive logon: Do not require CTRL+ALT+DEL",
    setting: "Enabled",
    defaultSetting: "Not Defined",
    options: ["Enabled", "Disabled", "Not Defined"],
    explain:
      "Determines whether pressing CTRL+ALT+DEL is required before a user can log on on the Sodium lock screen.",
  },
  {
    id: "pol-fw-domain",
    category: "firewall-profiles",
    name: "Domain Profile: Firewall state",
    setting: "On (recommended)",
    defaultSetting: "On (recommended)",
    options: ["On (recommended)", "Off"],
    explain:
      "Specifies whether Windows Defender Firewall blocks unsolicited incoming traffic on domain-joined networks.",
  },
  {
    id: "pol-fw-public",
    category: "firewall-profiles",
    name: "Public Profile: Inbound connections",
    setting: "Block all connections",
    defaultSetting: "Block (default)",
    options: ["Block (default)", "Block all connections", "Allow"],
    explain: "Determines behavior for inbound connections on untrusted public Wi-Fi networks.",
  },
];

function loadPolicies(): SecurityPolicyRule[] {
  if (typeof window === "undefined") return DEFAULT_SECURITY_RULES;
  try {
    const raw = localStorage.getItem(SECPOL_STORAGE_KEY);
    if (!raw) return DEFAULT_SECURITY_RULES;
    const parsed = JSON.parse(raw) as SecurityPolicyRule[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_SECURITY_RULES;
  } catch {
    return DEFAULT_SECURITY_RULES;
  }
}

export const LocalSecurityPolicy: React.FC<{
  navigate?: (path: string, state?: unknown) => void;
}> = () => {
  const { settings } = useSettings();
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [rules, setRules] = useState<SecurityPolicyRule[]>(loadPolicies);
  const [selectedCategory, setSelectedCategory] = useState<PolicyCategoryId>("password-policy");
  const [searchQuery, setSearchQuery] = useState("");
  const [editingRule, setEditingRule] = useState<SecurityPolicyRule | null>(null);
  const [draftSetting, setDraftSetting] = useState("");
  const [modalTab, setModalTab] = useState<"setting" | "explain">("setting");

  useEffect(() => {
    try {
      localStorage.setItem(SECPOL_STORAGE_KEY, JSON.stringify(rules));
    } catch {
      // ignore
    }
  }, [rules]);

  const visibleRules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rules.filter((r) => {
      if (q) {
        return (
          r.name.toLowerCase().includes(q) ||
          r.setting.toLowerCase().includes(q) ||
          r.explain.toLowerCase().includes(q)
        );
      }
      return r.category === selectedCategory;
    });
  }, [rules, selectedCategory, searchQuery]);

  const modifiedCount = useMemo(
    () => rules.filter((r) => r.setting !== r.defaultSetting).length,
    [rules],
  );

  const handleExportInf = () => {
    const lines = [
      "[Unicode]",
      "Unicode=yes",
      "[System Access]",
      ...rules.map((r) => `${r.id} = ${r.setting}`),
    ];
    const blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sodium-security-policy.inf";
    a.click();
    URL.revokeObjectURL(a.href);
    showAppToast("Exported security policy (.inf)", { source: "secpol" });
  };

  const groups = Array.from(new Set(POLICY_CATEGORIES.map((c) => c.group)));

  return (
    <div
      className={`${isDark ? "dark" : ""} w-full ${
        isInsideWindowFrame
          ? "h-full"
          : "h-[calc(100vh-64px)] min-h-[580px] rounded-[10px] border border-black/10 dark:border-white/10"
      } flex flex-col overflow-hidden bg-[#f4f5f7] dark:bg-[#1e2127] text-[#111827] dark:text-[#f3f4f6] select-none`}
    >
      {/* WinUI 3 Header Toolbar */}
      <div className="px-4 py-2.5 bg-[#f9fafb] dark:bg-[#262a32] border-b border-black/[0.07] dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-[7px] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-semibold leading-tight">Local Security Policy</h1>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {rules.length} policies · {modifiedCount} customized rules active
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search all policies..."
              className="h-8 pl-8 pr-3 rounded-[6px] bg-white dark:bg-[#191c22] border border-black/10 dark:border-white/10 text-xs outline-none w-44 sm:w-56 select-text"
            />
          </div>
          <button
            type="button"
            onClick={handleExportInf}
            className="h-8 px-3 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Export Policy</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRules(DEFAULT_SECURITY_RULES);
              showAppToast("Reset policies to Sodium baseline defaults", { source: "secpol" });
            }}
            className="h-8 px-3 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </div>

      {/* Main Split View */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Policy Tree */}
        <div className="w-[225px] sm:w-[255px] border-r border-black/[0.07] dark:border-white/[0.07] bg-[#f8f9fb] dark:bg-[#22262e] overflow-y-auto sidebar-scroller p-2 space-y-3 shrink-0">
          {groups.map((group) => (
            <div key={group} className="space-y-1">
              <div className="px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 flex items-center gap-1.5">
                <FolderLock className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />
                <span>{group}</span>
              </div>
              {POLICY_CATEGORIES.filter((c) => c.group === group).map((cat) => {
                const active = !searchQuery.trim() && selectedCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSelectedCategory(cat.id);
                    }}
                    className={`w-full px-3 py-1.5 rounded-[6px] text-left text-xs flex items-center gap-2 cursor-pointer transition-colors ${
                      active
                        ? "bg-[#0078d4]/15 dark:bg-[#4cc2ff]/20 text-[#005a9e] dark:text-[#7dd3fc] font-medium"
                        : "hover:bg-black/[0.045] dark:hover:bg-white/[0.06]"
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Right Policies Table */}
        <div className="flex-1 overflow-auto sidebar-scroller bg-white dark:bg-[#1b1e24]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-[#f9fafb] dark:bg-[#252931] border-b border-black/[0.07] dark:border-white/[0.07] text-[11px] font-semibold text-neutral-600 dark:text-neutral-300">
              <tr>
                <th className="py-2.5 px-4">Policy</th>
                <th className="py-2.5 px-4 w-[28%]">Security Setting</th>
                <th className="py-2.5 px-4 w-[20%] hidden md:table-cell">Status</th>
                <th className="py-2.5 px-4 w-24 text-right">Properties</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.05]">
              {visibleRules.map((rule) => {
                const isModified = rule.setting !== rule.defaultSetting;
                return (
                  <tr
                    key={rule.id}
                    onDoubleClick={() => {
                      setEditingRule(rule);
                      setDraftSetting(rule.setting);
                      setModalTab("setting");
                    }}
                    className="hover:bg-[#0078d4]/[0.05] dark:hover:bg-[#4cc2ff]/[0.08] cursor-pointer"
                  >
                    <td className="py-2.5 px-4 font-medium flex items-center gap-2">
                      <FileCheck2 className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
                      <span>{rule.name}</span>
                    </td>
                    <td className="py-2.5 px-4 font-medium">{rule.setting}</td>
                    <td className="py-2.5 px-4 hidden md:table-cell">
                      {isModified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-300 text-[10.5px] font-medium">
                          <ShieldAlert className="w-3 h-3" /> Customized
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 text-[10.5px] font-medium">
                          <CheckCircle2 className="w-3 h-3" /> Baseline
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRule(rule);
                          setDraftSetting(rule.setting);
                          setModalTab("setting");
                        }}
                        className="px-2.5 py-1 rounded-[5px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-[#0078d4] hover:text-white text-[11px] font-medium cursor-pointer"
                      >
                        Configure
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Properties Dialog */}
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-[10px] bg-white dark:bg-[#2a2e37] border border-black/10 dark:border-white/15 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <Lock className="w-4 h-4 text-[#0078d4] shrink-0" />
                <span className="text-xs font-semibold truncate">
                  {editingRule.name} Properties
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingRule(null)}
                className="w-7 h-7 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 pt-3 flex gap-1 border-b border-black/[0.07] dark:border-white/[0.07]">
              <button
                type="button"
                onClick={() => setModalTab("setting")}
                className={`px-3 py-1.5 text-xs font-medium border-b-2 cursor-pointer ${
                  modalTab === "setting"
                    ? "border-[#0078d4] text-[#0078d4] dark:text-[#4cc2ff]"
                    : "border-transparent opacity-65"
                }`}
              >
                Local Security Setting
              </button>
              <button
                type="button"
                onClick={() => setModalTab("explain")}
                className={`px-3 py-1.5 text-xs font-medium border-b-2 cursor-pointer ${
                  modalTab === "explain"
                    ? "border-[#0078d4] text-[#0078d4] dark:text-[#4cc2ff]"
                    : "border-transparent opacity-65"
                }`}
              >
                Explain
              </button>
            </div>

            <div className="p-5 text-xs space-y-4">
              {modalTab === "setting" ? (
                <>
                  <div className="space-y-1.5">
                    <label className="font-medium block">Policy value</label>
                    {editingRule.options ? (
                      <select
                        value={draftSetting}
                        onChange={(e) => setDraftSetting(e.target.value)}
                        className="w-full h-9 px-3 rounded-[6px] bg-black/[0.04] dark:bg-[#1b1e24] border border-black/15 dark:border-white/15 outline-none"
                      >
                        {editingRule.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={draftSetting}
                        onChange={(e) => setDraftSetting(e.target.value)}
                        className="w-full h-9 px-3 rounded-[6px] bg-white dark:bg-[#1b1e24] border border-[#0078d4] outline-none select-text"
                      />
                    )}
                  </div>
                  <div className="p-3 rounded-[8px] bg-black/[0.03] dark:bg-white/[0.04] text-[11.5px] text-neutral-600 dark:text-neutral-300">
                    Default Sodium value: <strong>{editingRule.defaultSetting}</strong>
                  </div>
                </>
              ) : (
                <div className="space-y-2 leading-relaxed text-neutral-700 dark:text-neutral-200">
                  <div className="flex items-center gap-1.5 font-semibold text-[#0078d4] dark:text-[#4cc2ff]">
                    <Info className="w-4 h-4" />
                    <span>Policy Guidance</span>
                  </div>
                  <p>{editingRule.explain}</p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="h-8 px-3.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRules((prev) =>
                      prev.map((r) =>
                        r.id === editingRule.id ? { ...r, setting: draftSetting } : r,
                      ),
                    );
                    setEditingRule(null);
                    showAppToast(`Saved policy: ${editingRule.name}`, { source: "secpol" });
                  }}
                  className="h-8 px-4 rounded-[6px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-xs font-medium cursor-pointer"
                >
                  Apply & OK
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
