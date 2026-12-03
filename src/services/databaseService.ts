import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs, 
  getDoc 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Transaction, BudgetLimit, Asset, ExpenseCategory } from '../types';

export async function saveUserIncome(userId: string, income: number) {
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), {
      income,
      updatedAt: new Date().toISOString()
    }, { merge: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveTransaction(userId: string, transaction: Transaction) {
  const path = `users/${userId}/transactions/${transaction.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'transactions', transaction.id), {
      ...transaction,
      userId,
      createdAt: transaction.date || new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTransactionFromDb(userId: string, transactionId: string) {
  const path = `users/${userId}/transactions/${transactionId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'transactions', transactionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveExpenseCategory(userId: string, category: ExpenseCategory) {
  const path = `users/${userId}/categories/${category.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'categories', category.id), {
      ...category,
      userId
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteExpenseCategoryFromDb(userId: string, categoryId: string) {
  const path = `users/${userId}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveAsset(userId: string, asset: Asset) {
  const path = `users/${userId}/assets/${asset.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'assets', asset.id), {
      ...asset,
      userId,
      lastUpdated: new Date().toISOString()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAssetFromDb(userId: string, assetId: string) {
  const path = `users/${userId}/assets/${assetId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'assets', assetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveBudgetLimit(userId: string, limit: BudgetLimit) {
  const path = `users/${userId}/budgetLimits/${limit.category}`;
  try {
    await setDoc(doc(db, 'users', userId, 'budgetLimits', limit.category), {
      id: limit.category,
      category: limit.category,
      limit: limit.limit,
      userId
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedInitialUserData(
  userId: string, 
  initial: {
    income: number;
    transactions: Transaction[];
    categories: ExpenseCategory[];
    assets: Asset[];
    limits: BudgetLimit[];
  }
) {
  try {
    // Check if user already has data
    const userDocRef = doc(db, 'users', userId);
    const userDoc = await getDoc(userDocRef);
    
    if (!userDoc.exists()) {
      await saveUserIncome(userId, initial.income);
      
      for (const lim of initial.limits) {
        await saveBudgetLimit(userId, lim);
      }
      for (const cat of initial.categories) {
        await saveExpenseCategory(userId, cat);
      }
      for (const tx of initial.transactions) {
        await saveTransaction(userId, tx);
      }
      for (const asset of initial.assets) {
        await saveAsset(userId, asset);
      }
    }
  } catch (error) {
    console.warn("Could not seed initial data:", error);
  }
}

export function subscribeToUserData(
  userId: string,
  callbacks: {
    onIncome: (income: number) => void;
    onTransactions: (transactions: Transaction[]) => void;
    onCategories: (categories: ExpenseCategory[]) => void;
    onAssets: (assets: Asset[]) => void;
    onLimits: (limits: BudgetLimit[]) => void;
  }
) {
  const unsubscribes: (() => void)[] = [];

  // User Profile
  const userPath = `users/${userId}`;
  const unsubUser = onSnapshot(doc(db, 'users', userId), (snap) => {
    if (snap.exists() && snap.data()?.income !== undefined) {
      callbacks.onIncome(snap.data().income);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.GET, userPath);
  });
  unsubscribes.push(unsubUser);

  // Transactions
  const txsPath = `users/${userId}/transactions`;
  const unsubTxs = onSnapshot(collection(db, 'users', userId, 'transactions'), (snap) => {
    const list: Transaction[] = [];
    snap.forEach((d) => {
      list.push(d.data() as Transaction);
    });
    if (list.length > 0) {
      callbacks.onTransactions(list);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, txsPath);
  });
  unsubscribes.push(unsubTxs);

  // Categories
  const catPath = `users/${userId}/categories`;
  const unsubCats = onSnapshot(collection(db, 'users', userId, 'categories'), (snap) => {
    const list: ExpenseCategory[] = [];
    snap.forEach((d) => {
      list.push(d.data() as ExpenseCategory);
    });
    if (list.length > 0) {
      callbacks.onCategories(list);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, catPath);
  });
  unsubscribes.push(unsubCats);

  // Assets
  const assetsPath = `users/${userId}/assets`;
  const unsubAssets = onSnapshot(collection(db, 'users', userId, 'assets'), (snap) => {
    const list: Asset[] = [];
    snap.forEach((d) => {
      list.push(d.data() as Asset);
    });
    if (list.length > 0) {
      callbacks.onAssets(list);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, assetsPath);
  });
  unsubscribes.push(unsubAssets);

  // Budget Limits
  const limitsPath = `users/${userId}/budgetLimits`;
  const unsubLimits = onSnapshot(collection(db, 'users', userId, 'budgetLimits'), (snap) => {
    const list: BudgetLimit[] = [];
    snap.forEach((d) => {
      list.push(d.data() as BudgetLimit);
    });
    if (list.length > 0) {
      callbacks.onLimits(list);
    }
  }, (error) => {
    handleFirestoreError(error, OperationType.LIST, limitsPath);
  });
  unsubscribes.push(unsubLimits);

  return () => {
    unsubscribes.forEach((unsub) => unsub());
  };
}
