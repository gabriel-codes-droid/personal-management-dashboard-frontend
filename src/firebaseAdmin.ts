import {
  collection, doc, getCountFromServer, getDoc, getDocs, limit, orderBy, query, updateDoc, where, writeBatch,
} from 'firebase/firestore';
import { db } from './firebase';
import type { AdminStats, User } from './api';

// Every call here is allowed or refused by firestore.rules, not by this code.
const OWNED = ['transactions', 'meals', 'activities', 'savingsGoals', 'analytics'];

const count = async (name: string) => (await getCountFromServer(collection(db, name))).data().count;

export const adminOperations = {
  async listUsers(): Promise<User[]> {
    const snapshot = await getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc')));
    return snapshot.docs.map(d => ({ ...d.data(), uid: d.id, _id: d.id })) as User[];
  },

  async stats(): Promise<AdminStats> {
    const [totalUsers, totalTransactions, totalMeals, totalActivities] = await Promise.all(
      ['users', 'transactions', 'meals', 'activities'].map(count)
    );
    return { totalUsers, totalTransactions, totalMeals, totalActivities };
  },

  async setRole(uid: string, role: 'user' | 'admin'): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { role });
  },

  async banUser(uid: string, banned: boolean): Promise<void> {
    await updateDoc(doc(db, 'users', uid), { banned });
  },

  async getUserActivity(uid: string): Promise<{ userId: string; action: string; timestamp: string }[]> {
    const latest = (name: string) => getDocs(query(
      collection(db, name),
      where('userId', '==', uid),
      where('deletedAt', '==', null),
      orderBy('createdAt', 'desc'),
      limit(10)
    ));
    const [transactions, meals] = await Promise.all([latest('transactions'), latest('meals')]);
    return [
      ...transactions.docs.map(d => ({ d, action: `Transaction: ${d.data().category} (${d.data().type})` })),
      ...meals.docs.map(d => ({ d, action: `Meal: ${d.data().title}` })),
    ]
      .map(({ d, action }) => ({ userId: uid, action, timestamp: d.data().createdAt.toDate().toISOString() as string }))
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  },

  /**
   * Removes the profile and everything the person logged. A browser cannot
   * remove someone else's Firebase Auth record, but without a profile that
   * login no longer opens the app or reaches any data.
   */
  async deleteUser(uid: string): Promise<void> {
    for (const name of OWNED) {
      const { docs } = await getDocs(query(collection(db, name), where('userId', '==', uid)));
      for (let i = 0; i < docs.length; i += 400) {
        const batch = writeBatch(db);
        docs.slice(i, i + 400).forEach(d => batch.delete(d.ref));
        await batch.commit();
      }
    }
    // The profile goes last, so a failure part-way can simply be retried.
    const profile = doc(db, 'users', uid);
    const username = (await getDoc(profile)).data()?.username;
    const batch = writeBatch(db);
    batch.delete(profile);
    if (username) {
      const taken = doc(db, 'usernames', username);
      if ((await getDoc(taken)).data()?.uid === uid) batch.delete(taken);
    }
    await batch.commit();
  },
};
