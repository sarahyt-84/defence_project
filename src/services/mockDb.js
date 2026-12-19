import { SYSTEM_ROLES } from "../lib/constants.js";

export const db = {
  users: [
    {
      id: "user_student_1",
      systemRole: SYSTEM_ROLES.STUDENT,
      username: "student1",
      password: "123456",
      fullName: "علی رضایی",
    },
    {
      id: "user_prof_1",
      systemRole: SYSTEM_ROLES.PROFESSOR,
      username: "prof1",
      password: "123456",
      fullName: "دکتر حسن کریمی",
    },
    {
      id: "user_expert_1",
      systemRole: SYSTEM_ROLES.EXPERT,
      username: "expert1",
      password: "123456",
      fullName: "سعید نوری",
    },
  ],
};

export const findUserByUsername = (u) => db.users.find((x) => x.username === u);
export const findUserById = (id) => db.users.find((x) => x.id === id);
export const publicUser = (u) => {
  if (!u) return null;
  const { password, ...rest } = u;
  return rest;
};
