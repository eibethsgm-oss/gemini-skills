export const ALLOWED_REPOSITORIES = Object.freeze(["eibethsgm-oss/gemini-skills"]);

export function assertAdmin(user) {
  if (!user || user.role !== "admin") {
    throw Object.assign(new Error("Administrator access is required"), { status: 403, code: "FORBIDDEN" });
  }
  return user;
}

export function assertAllowedRepository(owner, name) {
  if (typeof owner !== "string" || typeof name !== "string") throw new Error("Repository owner and name are required");
  const fullName = `${owner}/${name}`;
  if (!ALLOWED_REPOSITORIES.includes(fullName)) {
    throw Object.assign(new Error("Repository is not allowlisted"), { status: 403, code: "REPOSITORY_NOT_ALLOWED" });
  }
  return { owner, name, fullName };
}