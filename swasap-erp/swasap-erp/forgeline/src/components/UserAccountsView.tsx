import React, { useState } from "react";
import { 
  Users, UserX, ShieldAlert, ShieldCheck, Trash2, CalendarClock, Lock, Unlock, UserCog, X, Check
} from "lucide-react";

interface UserAccountsViewProps {
  users: any[];
  currentUser: any;
  onAdminAction: (targetUserId: string, action: string, data?: any) => Promise<any>;
}

export function UserAccountsView({ users, currentUser, onAdminAction }: UserAccountsViewProps) {
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "operator",
    department: "Cutting"
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  const handleAction = async (userId: string, action: string, label: string) => {
    if (userId === currentUser.id) {
      alert("You cannot lock, reset or delete your own active administrator account.");
      return;
    }
    if (window.confirm(`Are you absolutely sure you want to perform this action [${label}] on this user?`)) {
      try {
        await onAdminAction(userId, action);
        alert(`Successfully processed action: ${label}`);
      } catch (err: any) {
        alert(err.message || "Failed to process admin action.");
      }
    }
  };

  const handleOpenEdit = (user: any) => {
    setEditingUser(user);
    setEditForm({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department || "Cutting"
    });
    setFormError("");
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setIsSubmitting(true);

    if (!editForm.name || !editForm.email) {
      setFormError("Name and Email are required fields.");
      setIsSubmitting(false);
      return;
    }

    try {
      await onAdminAction(editingUser.id, "updateProfile", editForm);
      setEditingUser(null);
      alert("User profile updated successfully!");
    } catch (err: any) {
      setFormError(err.message || "Failed to update user profile.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 font-display">User Directory &amp; Security</h1>
          <p className="text-slate-500 text-xs mt-0.5">Control employee accounts, reset trial countdown logs, enforce roles, and unlock locked profiles.</p>
        </div>
        <div className="bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100 flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></div>
          <span className="text-[11px] font-bold text-blue-800 font-mono">ADMIN REMOTE CONTROL INTERFACE</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-[10px] uppercase font-bold border-b border-slate-200">
                <th className="p-4">Staff Member</th>
                <th className="p-4">Email Address</th>
                <th className="p-4">Department</th>
                <th className="p-4">System Role</th>
                <th className="p-4">Trial Start</th>
                <th className="p-4">Trial Left</th>
                <th className="p-4">Lock Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map(u => {
                const daysUsed = Math.floor((Date.now() - u.trialStartDate) / (1000 * 60 * 60 * 24));
                const daysRemaining = Math.max(0, 10 - daysUsed);
                
                return (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="p-4 font-bold text-slate-900 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs uppercase">
                        {u.name.slice(0, 2)}
                      </div>
                      <div>
                        <div className="text-slate-800">{u.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">ID: {u.id.slice(0, 8)}</div>
                      </div>
                    </td>
                    <td className="p-4 font-mono text-slate-600">{u.email}</td>
                    <td className="p-4 text-slate-700 font-semibold">{u.department || "N/A"}</td>
                    <td className="p-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                        u.role === "admin" 
                          ? "bg-purple-100 text-purple-800 border border-purple-200" 
                          : u.role === "manager"
                          ? "bg-indigo-100 text-indigo-800 border border-indigo-200"
                          : "bg-blue-100 text-blue-800 border border-blue-200"
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="p-4 text-slate-500 font-mono">
                      {new Date(u.trialStartDate).toLocaleDateString()}
                    </td>
                    <td className="p-4 font-mono font-bold">
                      {u.isLifetime ? (
                        <span className="text-emerald-600">Lifetime Paid</span>
                      ) : (
                        <span className={daysRemaining <= 2 ? "text-red-500 font-extrabold animate-pulse" : "text-slate-700"}>
                          {daysRemaining} Days
                        </span>
                      )}
                    </td>
                    <td className="p-4">
                      {u.isLocked ? (
                        <span className="text-red-600 font-bold flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" /> Locked
                        </span>
                      ) : (
                        <span className="text-emerald-600 font-bold flex items-center gap-1">
                          <Unlock className="w-3.5 h-3.5" /> Open Active
                        </span>
                      )}
                    </td>
                    <td className="p-4 text-right whitespace-nowrap">
                      <div className="flex justify-end gap-1.5">
                        {/* Edit Button */}
                        <button
                          onClick={() => handleOpenEdit(u)}
                          title="Edit user profile & permissions"
                          className="px-2.5 py-1 bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200 rounded font-semibold text-[10px] flex items-center gap-1"
                        >
                          <UserCog className="w-3 h-3" /> Edit
                        </button>

                        {u.id !== currentUser.id ? (
                          <>
                            {/* Toggle Lock */}
                            {u.isLocked ? (
                              <button 
                                onClick={() => handleAction(u.id, "unlock", "Unlock Account")}
                                title="Unlock profile access"
                                className="px-2.5 py-1 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border border-emerald-200 rounded font-semibold text-[10px]"
                              >
                                Unlock
                              </button>
                            ) : (
                              <button 
                                onClick={() => handleAction(u.id, "lock", "Lock Account")}
                                title="Lock and suspend dashboard access"
                                className="px-2.5 py-1 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 rounded font-semibold text-[10px]"
                              >
                                Lock
                              </button>
                            )}

                            {/* Reset Trial */}
                            {!u.isLifetime && (
                              <button 
                                onClick={() => handleAction(u.id, "resetTrial", "Reset 10-day Trial clock")}
                                title="Reset 10-day evaluation clock back to start"
                                className="px-2.5 py-1 bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200 rounded font-semibold text-[10px] flex items-center gap-0.5"
                              >
                                <CalendarClock className="w-3 h-3" /> Reset
                              </button>
                            )}

                            {/* Delete Account */}
                            <button 
                              onClick={() => handleAction(u.id, "delete", "Delete Employee Profile")}
                              title="Completely remove from employee roster"
                              className="p-1 px-2 bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200 border border-slate-200 rounded font-semibold text-[10px]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </>
                        ) : (
                          <span className="text-slate-400 italic text-[10px] px-2 py-1 bg-slate-50 rounded border border-slate-100">Self Account</span>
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

      {/* EDIT PROFILE DIALOG MODAL */}
      {editingUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-slate-50 border-b border-slate-150 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm font-display">Manage Employee Profile</h3>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">UID: {editingUser.id}</p>
              </div>
              <button 
                onClick={() => setEditingUser(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleEditSubmit} className="p-5 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs flex items-center gap-2 font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-600 shrink-0"></span>
                  {formError}
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Employee Full Name</label>
                <input 
                  type="text" required
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address (Sign In)</label>
                <input 
                  type="email" required
                  value={editForm.email}
                  onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Department</label>
                  <select
                    value={editForm.department}
                    onChange={(e) => setEditForm({...editForm, department: e.target.value})}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 focus:bg-white focus:outline-none"
                  >
                    <option value="Administration">Administration</option>
                    <option value="Cutting">Cutting (Saws)</option>
                    <option value="Forging">Forging (GFM CNC)</option>
                    <option value="Heat Treatment">Heat Treatment</option>
                    <option value="Machining">Machining (Rough &amp; Finish)</option>
                    <option value="Quality Control">Quality Control</option>
                    <option value="Dispatch">Dispatch &amp; Logistics</option>
                    <option value="Maintenance">Maintenance</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">System Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({...editForm, role: e.target.value})}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 focus:bg-white focus:outline-none"
                  >
                    <option value="operator">Operator (Track &amp; Log)</option>
                    <option value="manager">Manager (Approve &amp; Plan)</option>
                    <option value="admin">Administrator (Full Control)</option>
                  </select>
                </div>
              </div>

              <div className="bg-blue-50/50 p-3 rounded-lg border border-blue-100 flex items-start gap-2.5 text-[11px] text-blue-700 leading-normal">
                <ShieldCheck className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
                <div>
                  <span className="font-bold">Real-time Override</span>: Role promotion or demotion takes effect immediately. The user will be redirected to their corresponding viewport upon their next click or reload.
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 text-xs font-bold text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-lg border border-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 rounded-lg flex items-center gap-1 shadow-sm shadow-blue-500/10"
                >
                  {isSubmitting ? "Saving..." : "Apply Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
