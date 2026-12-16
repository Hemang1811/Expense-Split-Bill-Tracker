import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:8080/api',
});

// Users
export const getUsers = () => API.get('/users');
export const createUser = (userData) => API.post('/users', userData);

// Groups
export const getGroups = () => API.get('/groups');
export const createGroup = (groupData) => API.post('/groups', groupData);
export const getGroupSettlements = (groupId) => API.get(`/groups/${groupId}/settlements`);

// Expenses
export const getGroupExpenses = (groupId) => API.get(`/expenses/group/${groupId}`);
export const addExpense = (expenseData) => API.post('/expenses', expenseData);
export const deleteExpense = (expenseId) => API.delete(`/expenses/${expenseId}`);
export const updateExpense = (expenseId, expenseData) => API.put(`/expenses/${expenseId}`, expenseData);

// Analytics & CSV Export
export const getMonthlyAnalytics = (groupId) => API.get(`/analytics/group/${groupId}/monthly`);
export const getCsvExportUrl = (groupId) => `http://localhost:8080/api/analytics/group/${groupId}/export/csv`;