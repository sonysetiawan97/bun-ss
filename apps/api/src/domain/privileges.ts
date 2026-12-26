const userPrivileges = [
  "products:add",
  "products:list",
  "products:read",
  "products:update",
  "products:soft-delete",
] as const;

/** The Roles of this service and their Privileges. */
export const privilegesByRole = {
  user: userPrivileges,
  admin: [...userPrivileges, "products:restore", "products:hard-delete"],
} as const;
