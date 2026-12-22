/** Demo people. A real app would read these from its own user database. */
const NAMES = [
  "Charlie Layne",
  "Mislav Abha",
  "Tatum Paolo",
  "Anjali Wanda",
  "Jody Hekla",
  "Emil Joyce",
  "Jory Quispe",
  "Quinn Elton",
];

export type User = { id: string; name: string };

export const USERS: User[] = NAMES.map((name, index) => ({
  id: `user-${index}`,
  name,
}));

export function findUser(id: string | undefined) {
  return USERS.find((user) => user.id === id);
}

export function searchUsers(text: string) {
  const query = text.trim().toLowerCase();
  return USERS.filter((user) => user.name.toLowerCase().includes(query));
}
