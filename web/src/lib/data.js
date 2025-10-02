import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore'
import { getFirebase } from './firebase'

export async function saveLog(entry) {
  const fb = getFirebase()
  if (!fb) return null
  const { db } = fb
  const coll = collection(db, 'logs')
  const doc = await addDoc(coll, entry)
  return doc.id
}

export async function fetchLogs() {
  const fb = getFirebase()
  if (!fb) return []
  const { db } = fb
  const q = query(collection(db, 'logs'), orderBy('ts', 'desc'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}

export async function saveReminder(rem) {
  const fb = getFirebase()
  if (!fb) return null
  const { db } = fb
  const coll = collection(db, 'reminders')
  const doc = await addDoc(coll, rem)
  return doc.id
}

export async function fetchReminders() {
  const fb = getFirebase()
  if (!fb) return []
  const { db } = fb
  const q = query(collection(db, 'reminders'))
  const snap = await getDocs(q)
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }))
}