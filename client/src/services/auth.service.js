export default function LoggedInUser() {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return null;
    const user = JSON.parse(raw);
    if (!user || !user.token) return null;
    return user;
  } catch (_) {
    localStorage.removeItem('user');
    return null;
  }
}