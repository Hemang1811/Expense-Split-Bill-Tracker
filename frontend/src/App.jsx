import React, { useState, useEffect } from 'react';
import {
  Users, PlusCircle, Receipt, ArrowRight, Download,
  Trash2, PieChart, Wallet, UserPlus, FolderPlus, Pencil
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import {
  getUsers, createUser, getGroups, createGroup,
  getGroupSettlements, getGroupExpenses, addExpense,
  updateExpense, deleteExpense, getMonthlyAnalytics, getCsvExportUrl
} from './services/api';

const CATEGORIES = ['Food', 'Travel', 'Accommodation', 'Utilities', 'Activities', 'Shopping', 'Other'];

export default function App() {
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [selectedGroupId, setSelectedGroupId] = useState('');
  const [expenses, setExpenses] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [analytics, setAnalytics] = useState([]);
  const [error, setError] = useState('');

  // Quick-create User & Group forms
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);

  // Add / Edit Expense form
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Food');
  const [paidByUserId, setPaidByUserId] = useState('');
  const [splitType, setSplitType] = useState('EQUAL');
  const [customSplits, setCustomSplits] = useState({});
  const [editingExpenseId, setEditingExpenseId] = useState(null);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId);
  const groupMembers = users.filter((u) => selectedGroup?.memberIds?.includes(u.id));

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedGroupId) {
      loadGroupDetails(selectedGroupId);
    }
  }, [selectedGroupId]);

  const loadInitialData = async () => {
    try {
      const [usersRes, groupsRes] = await Promise.all([getUsers(), getGroups()]);
      setUsers(usersRes.data);
      setGroups(groupsRes.data);
      if (groupsRes.data.length > 0 && !selectedGroupId) {
        setSelectedGroupId(groupsRes.data[0].id);
      }
      setError('');
    } catch (err) {
      setError('Cannot connect to backend on http://localhost:8080. Check if Spring Boot is running and CORS is enabled.');
    }
  };

  const loadGroupDetails = async (groupId) => {
    try {
      const [expRes, setRes, anaRes] = await Promise.all([
        getGroupExpenses(groupId),
        getGroupSettlements(groupId),
        getMonthlyAnalytics(groupId),
      ]);
      setExpenses(expRes.data);
      setSettlements(setRes.data);
      setAnalytics(anaRes.data);
      setError('');
    } catch (err) {
      setError('Failed to load group expenses or settlements.');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    try {
      await createUser({ name: newUserName.trim(), email: newUserEmail.trim() });
      setNewUserName('');
      setNewUserEmail('');
      loadInitialData();
    } catch {
      setError('Failed to create user.');
    }
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim() || selectedMemberIds.length < 2) {
      setError('Enter a group name and select at least 2 members.');
      return;
    }
    try {
      const res = await createGroup({ name: newGroupName.trim(), memberIds: selectedMemberIds });
      setNewGroupName('');
      setSelectedMemberIds([]);
      await loadInitialData();
      setSelectedGroupId(res.data.id);
    } catch {
      setError('Failed to create group.');
    }
  };

  const handleStartEdit = (exp) => {
    setEditingExpenseId(exp.id);
    setDescription(exp.description || '');
    setAmount(exp.totalAmount ?? exp.amount ?? '');
    setCategory(exp.category || 'Food');
    setPaidByUserId(exp.paidByUserId);
    setSplitType(exp.splitType || 'EQUAL');

    const splitMap = {};
    (exp.splits || []).forEach((s) => {
      splitMap[s.userId] = exp.splitType === 'EXACT' ? (s.amountOwed ?? s.amount) : s.percentage;
    });
    setCustomSplits(splitMap);
  };

  const handleCancelEdit = () => {
    setEditingExpenseId(null);
    setDescription('');
    setAmount('');
    setCategory('Food');
    setPaidByUserId('');
    setSplitType('EQUAL');
    setCustomSplits({});
  };

  const handleAddExpense = async (e) => {
    e.preventDefault();
    const totalAmount = parseFloat(amount);
    if (!description.trim() || isNaN(totalAmount) || totalAmount <= 0 || !paidByUserId) {
      setError('Fill out description, valid amount, and payer.');
      return;
    }

    let splits = [];
    if (splitType === 'EQUAL') {
      splits = groupMembers.map((m) => ({ userId: m.id }));
    } else if (splitType === 'EXACT') {
      splits = groupMembers.map((m) => ({
        userId: m.id,
        amountOwed: parseFloat(customSplits[m.id] || 0),
      }));
    } else if (splitType === 'PERCENTAGE') {
      splits = groupMembers.map((m) => ({
        userId: m.id,
        percentage: parseFloat(customSplits[m.id] || 0),
      }));
    }

    const payload = {
      groupId: selectedGroupId,
      paidByUserId,
      description: description.trim(),
      totalAmount,
      category,
      splitType,
      splits,
    };

    try {
      if (editingExpenseId) {
        await updateExpense(editingExpenseId, payload);
        setEditingExpenseId(null);
      } else {
        await addExpense(payload);
      }
      setDescription('');
      setAmount('');
      setCustomSplits({});
      loadGroupDetails(selectedGroupId);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid expense split. Check exact amounts or percentages.');
    }
  };

  const handleDeleteExpense = async (expenseId) => {
    try {
      if (editingExpenseId === expenseId) {
        handleCancelEdit();
      }
      await deleteExpense(expenseId);
      loadGroupDetails(selectedGroupId);
    } catch {
      setError('Failed to delete expense.');
    }
  };

  const toggleMemberSelection = (userId) => {
    setSelectedMemberIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const getUserName = (id) => users.find((u) => u.id === id)?.name || 'Unknown';

  // Transform latest month categoryBreakdown for Recharts
  const latestMonthChartData = analytics.length > 0
    ? Object.entries(analytics[analytics.length - 1].categoryBreakdown || {}).map(([cat, val]) => ({
        category: cat,
        amount: val,
      }))
    : [];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="bg-indigo-600 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-7 h-7" />
            <h1 className="text-xl font-bold tracking-tight">SplitTracker</h1>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-sm font-medium text-indigo-100">Active Group:</label>
            <select
              value={selectedGroupId}
              onChange={(e) => {
                setSelectedGroupId(e.target.value);
                handleCancelEdit();
              }}
              className="bg-white text-slate-800 text-sm font-medium rounded-lg px-3 py-1.5 focus:outline-none"
            >
              {groups.length === 0 && <option value="">No groups yet</option>}
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>

            {selectedGroupId && (
              <a
                href={getCsvExportUrl(selectedGroupId)}
                className="inline-flex items-center gap-1.5 bg-indigo-500 hover:bg-indigo-400 text-white text-sm font-medium px-3 py-1.5 rounded-lg transition"
              >
                <Download className="w-4 h-4" />
                Export CSV
              </a>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex justify-between items-center">
            <span>{error}</span>
            <button onClick={() => setError('')} className="font-bold ml-4">×</button>
          </div>
        )}

        {/* Top Setup Bar: Add User & Create Group */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Add User */}
          <form onSubmit={handleCreateUser} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <UserPlus className="w-5 h-5 text-indigo-600" /> Add Person
            </h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Name (e.g., Hemang)"
                value={newUserName}
                onChange={(e) => setNewUserName(e.target.value)}
                className="flex-1 min-w-[140px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={newUserEmail}
                onChange={(e) => setNewUserEmail(e.target.value)}
                className="flex-1 min-w-[160px] border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Add
              </button>
            </div>
          </form>

          {/* Create Group */}
          <form onSubmit={handleCreateGroup} className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2">
              <FolderPlus className="w-5 h-5 text-indigo-600" /> Create Group
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Group name (e.g., Goa Trip)"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Create
              </button>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {users.map((u) => (
                <button
                  type="button"
                  key={u.id}
                  onClick={() => toggleMemberSelection(u.id)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${
                    selectedMemberIds.includes(u.id)
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-100 text-slate-700 border-slate-300'
                  }`}
                >
                  {u.name}
                </button>
              ))}
            </div>
          </form>
        </div>

        {/* Main Workspace */}
        {selectedGroup ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Log / Edit Expense */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4 h-fit">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <PlusCircle className="w-5 h-5 text-indigo-600" />
                  {editingExpenseId ? 'Edit Expense' : `Add Expense to ${selectedGroup.name}`}
                </h2>
                {editingExpenseId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="text-xs text-slate-500 hover:text-slate-800 underline"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <form onSubmit={handleAddExpense} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
                  <input
                    type="text"
                    placeholder="e.g., Dinner at Beach Shack"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Paid By</label>
                    <select
                      value={paidByUserId}
                      onChange={(e) => setPaidByUserId(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="">Select payer</option>
                      {groupMembers.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Split Type</label>
                    <select
                      value={splitType}
                      onChange={(e) => setSplitType(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="EQUAL">EQUAL</option>
                      <option value="EXACT">EXACT (₹)</option>
                      <option value="PERCENTAGE">PERCENTAGE (%)</option>
                    </select>
                  </div>
                </div>

                {splitType !== 'EQUAL' && (
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-2">
                    <p className="text-xs font-medium text-slate-600">
                      Enter {splitType === 'EXACT' ? 'exact ₹ amount' : 'percentage %'} per member:
                    </p>
                    {groupMembers.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <span className="text-sm text-slate-700">{m.name}</span>
                        <input
                          type="number"
                          step="0.01"
                          placeholder={splitType === 'EXACT' ? '0.00' : '0%'}
                          value={customSplits[m.id] || ''}
                          onChange={(e) =>
                            setCustomSplits({ ...customSplits, [m.id]: e.target.value })
                          }
                          className="w-28 border border-slate-300 rounded px-2 py-1 text-sm text-right"
                        />
                      </div>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-lg text-sm transition"
                >
                  {editingExpenseId ? 'Update Expense' : 'Save Expense'}
                </button>
              </form>
            </div>

            {/* Middle Column: Expense History */}
            <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-4">
              <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600" /> Group Expenses ({expenses.length})
              </h2>

              {expenses.length === 0 ? (
                <p className="text-sm text-slate-500">No expenses logged for this group yet.</p>
              ) : (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {expenses.map((exp) => (
                    <div
                      key={exp.id}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition ${
                        editingExpenseId === exp.id
                          ? 'border-indigo-500 bg-indigo-50/50'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="font-medium text-slate-800 text-sm">{exp.description || 'Untitled Expense'}</p>
                        <p className="text-xs text-slate-500">
                          Paid by <span className="font-medium text-slate-700">{getUserName(exp.paidByUserId)}</span> • {exp.category} • {exp.splitType}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-bold text-slate-800 text-sm">
                          ₹{Number(exp.totalAmount ?? exp.amount ?? 0).toFixed(2)}
                        </span>
                        <button
                          onClick={() => handleStartEdit(exp)}
                          className="text-slate-400 hover:text-indigo-600 transition"
                          title="Edit expense"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteExpense(exp.id)}
                          className="text-slate-400 hover:text-red-600 transition"
                          title="Delete expense"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right Column: Simplified Settlements & Analytics */}
            <div className="space-y-6">
              {/* Settlements */}
              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <Users className="w-5 h-5 text-emerald-600" /> Simplified Settlements
                </h2>

                {settlements.length === 0 ? (
                  <p className="text-sm text-emerald-700 bg-emerald-50 p-3 rounded-lg">
                    Everyone is settled up!
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {settlements.map((s, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between bg-emerald-50/70 border border-emerald-200 px-3 py-2.5 rounded-lg text-sm"
                      >
                        <div className="flex items-center gap-2 font-medium text-slate-800">
                          <span>{s.fromUserName}</span>
                          <ArrowRight className="w-4 h-4 text-emerald-600" />
                          <span>{s.toUserName}</span>
                        </div>
                        <span className="font-bold text-emerald-700">₹{Number(s.amount).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Monthly Spending Chart */}
              <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 space-y-3">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-indigo-600" />
                  Spending by Category {analytics.length > 0 ? `(${analytics[analytics.length - 1].month})` : ''}
                </h2>

                {latestMonthChartData.length === 0 ? (
                  <p className="text-sm text-slate-500">Add expenses to view category breakdown.</p>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={latestMonthChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="category" tick={{ fontSize: 12 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(value) => `₹${value}`} />
                        <Bar dataKey="amount" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
            Create at least two users and a group above to start tracking and splitting expenses.
          </div>
        )}
      </main>
    </div>
  );
}