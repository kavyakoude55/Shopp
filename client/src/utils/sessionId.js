export function getSessionId() {
  let id = localStorage.getItem('shoppy_session_id');
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem('shoppy_session_id', id);
  }
  return id;
}
