import { ROLES } from "@/models/collections";

const ROLE_WEIGHT = {
  [ROLES.USER]: 1,
  [ROLES.ADMIN]: 2,
  [ROLES.SUPER_ADMIN]: 3,
};

export function hasRole(user, requiredRole) {
  if (!user || !user.role) return false;
  return (ROLE_WEIGHT[user.role] || 0) >= (ROLE_WEIGHT[requiredRole] || 99);
}

export function isAdminRole(role) {
  return role === ROLES.ADMIN || role === ROLES.SUPER_ADMIN;
}

export function isSuperAdminRole(role) {
  return role === ROLES.SUPER_ADMIN;
}

export function canManageUsers(user) {
  return isAdminRole(user?.role);
}

export function canChangeUserRole(user) {
  return isSuperAdminRole(user?.role);
}

export function canManageSettings(user) {
  return isAdminRole(user?.role);
}

export function canSettleMatches(user) {
  return isAdminRole(user?.role);
}
