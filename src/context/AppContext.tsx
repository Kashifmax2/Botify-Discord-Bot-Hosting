import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  collection, 
  addDoc, 
  getDocs, 
  doc, 
  setDoc,
  updateDoc, 
  deleteDoc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged
} from 'firebase/auth';
import { db, auth } from '../config/firebase';

export interface User {
  uid: string;
  email: string;
  username: string;
  displayName?: string;
  profilePhoto?: string;
  role: 'user' | 'admin';
  createdAt: string;
}

export interface Order {
  id: string;
  userId: string;
  username: string;
  discordId: string;
  category: string;
  serviceType: string;
  description: string;
  budget: string;
  deadline: string;
  status: 'Pending' | 'Accepted' | 'Cancelled' | 'Completed';
  fileUrl?: string;
  fileName?: string;
  createdAt: string;
  archived?: boolean;        // true = chat closed, kept as history
  archivedAt?: string;       // when it was archived
  closedBy?: 'user' | 'admin'; // who closed the chat
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  senderName: string;
  senderRole: 'user' | 'admin';
  messageType: 'text' | 'image' | 'file' | 'voice';
  text?: string;
  fileUrl?: string;
  fileName?: string;
  voiceUrl?: string;
  createdAt: string;
}

export interface Chat {
  id: string;
  userId: string;
  username: string;
  orderId: string;
  category: string;
  lastMessage: string;
  updatedAt: string;
  status: 'active' | 'closed';
}

export interface Feedback {
  id: string;
  userId: string;
  orderId: string;
  reason: string;
  suggestion: string;
  helpful: string;
  expensive: string;
  createdAt: string;
}

export interface CategoryItem {
  id: string;
  title: string;
  description: string;
  startingPrice: string;
  icon: string;
  available: boolean;
}

interface AppContextType {
  currentUser: User | null;
  users: User[];
  orders: Order[];
  chats: Chat[];
  messages: Message[];
  feedback: Feedback[];
  categories: CategoryItem[];
  login: (email: string, password: string) => Promise<User>;
  signup: (email: string, password: string, username: string, displayName: string) => Promise<User>;
  updateUsername: (username: string, displayName: string) => Promise<User>;
  logout: () => Promise<void>;
  createOrder: (orderData: Omit<Order, 'id' | 'userId' | 'username' | 'createdAt' | 'status'>) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  sendMessage: (chatId: string, messageData: Omit<Message, 'id' | 'chatId' | 'senderId' | 'senderName' | 'senderRole' | 'createdAt'>) => Promise<void>;
  submitFeedback: (feedbackData: Omit<Feedback, 'id' | 'userId' | 'createdAt'>) => Promise<void>;
  addCategory: (cat: Omit<CategoryItem, 'id'>) => Promise<void>;
  updateCategory: (id: string, cat: Partial<CategoryItem>) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  closeChat: (chatId: string) => Promise<void>;
  permanentlyDeleteOrder: (orderId: string) => Promise<void>;
  isLoading: boolean;
}

// Maximum number of active (Pending/Accepted) orders a single user can have
export const MAX_ACTIVE_ORDERS_PER_USER = 2;

const defaultCategories: CategoryItem[] = [
  {
    id: 'cat-custom-bot',
    title: 'CUSTOM DISCORD BOT',
    description: 'Get a fully personalized Discord bot tailored perfectly for your server. Moderation, logs, tickets, and fun!',
    startingPrice: ' 4,000',
    icon: '🤖',
    available: true
  },
  {
    id: 'cat-vps-hosting',
    title: '24/7 DISCORD BOT HOSTING',
    description: 'Super-fast, cloud VPS servers explicitly optimized for Nodejs, Python, or Java Discord bots. 100% Uptime.',
    startingPrice: '₨ 550/mo',
    icon: '️',
    available: true
  }
];

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

export const useApp = useAppContext;

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Initialize currentUser from localStorage to prevent logout flash on refresh
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const cached = localStorage.getItem('botify_current_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  // Only show loading if we don't have a cached user
  const [isLoading, setIsLoading] = useState(() => {
    try {
      return !localStorage.getItem('botify_current_user');
    } catch {
      return true;
    }
  });

  // Persist currentUser to localStorage whenever it changes
  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem('botify_current_user', JSON.stringify(currentUser));
      } else {
        localStorage.removeItem('botify_current_user');
      }
    } catch (e) {
      console.error('Failed to cache user:', e);
    }
  }, [currentUser]);

  // Setup auth state listener FIRST (for session persistence)
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDoc = await getDocs(query(collection(db, 'users'), where('email', '==', firebaseUser.email || '')));
          if (!userDoc.empty) {
            const docData = userDoc.docs[0].data();
            // CRITICAL: Always set uid from Firebase Auth (never trust stored uid)
            const userData: User = {
              uid: firebaseUser.uid,
              email: firebaseUser.email || docData.email || '',
              username: docData.username || firebaseUser.email?.split('@')[0] || 'user',
              displayName: docData.displayName || docData.username || 'User',
              profilePhoto: docData.profilePhoto || '',
              role: docData.role === 'admin' ? 'admin' : 'user',
              createdAt: docData.createdAt || new Date().toISOString(),
            };
            console.log('✅ User loaded:', { uid: userData.uid, role: userData.role, username: userData.username });
            setCurrentUser(userData);
          } else {
            console.warn('⚠️ User authenticated but no Firestore document found for:', firebaseUser.email);
          }
        } catch (error) {
          console.error('Error fetching user data:', error);
        }
      } else {
        setCurrentUser(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribeAuth();
  }, []);

  // Load all data from Firestore (real-time listeners)
  useEffect(() => {
    // Load users (spread data first so doc.id always wins)
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersData: User[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        uid: doc.id,
      } as User));
      setUsers(usersData);
    });

    // Load orders
    const unsubscribeOrders = onSnapshot(collection(db, 'orders'), (snapshot) => {
      const ordersData: Order[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
      } as Order));
      setOrders(ordersData);
    });

    // Load chats
    const unsubscribeChats = onSnapshot(collection(db, 'chats'), (snapshot) => {
      const chatsData: Chat[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
      } as Chat));
      setChats(chatsData);
    });

    // Load messages
    const unsubscribeMessages = onSnapshot(collection(db, 'messages'), (snapshot) => {
      const messagesData: Message[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
      } as Message));
      setMessages(messagesData);
    });

    // Load feedback
    const unsubscribeFeedback = onSnapshot(collection(db, 'feedback'), (snapshot) => {
      const feedbackData: Feedback[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
      } as Feedback));
      setFeedback(feedbackData);
    });

    // Load categories from Firestore (single source of truth)
    // Auto-seed defaults ONLY on very first run (when collection is completely empty AND never seeded)
    const unsubscribeCategories = onSnapshot(collection(db, 'categories'), async (snapshot) => {
      const firestoreCategories: CategoryItem[] = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id,
      } as CategoryItem));

      // Auto-seed defaults only if collection is empty AND we haven't seeded before
      // This allows admin to delete defaults permanently
      const hasSeeded = localStorage.getItem('botify_categories_seeded');
      if (snapshot.empty && !hasSeeded) {
        localStorage.setItem('botify_categories_seeded', 'true');
        try {
          for (const cat of defaultCategories) {
            const { id, ...catData } = cat;
            await setDoc(doc(db, 'categories', id), catData);
          }
        } catch (err) {
          console.error('Failed to seed default categories:', err);
        }
        return; // Wait for next snapshot
      }

      setCategories(firestoreCategories);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeOrders();
      unsubscribeChats();
      unsubscribeMessages();
      unsubscribeFeedback();
      unsubscribeCategories();
    };
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      await signInWithEmailAndPassword(auth, email, password);

      const userDoc = await getDocs(query(collection(db, 'users'), where('email', '==', email)));
      if (userDoc.empty) {
        await signOut(auth);
        throw new Error('User data not found. Please contact support.');
      }

      const userData = userDoc.docs[0].data() as User;
      setCurrentUser(userData);
      return userData;
    } catch (error: any) {
      console.error('Login error:', error);
      throw new Error(error.message || 'Failed to login');
    }
  };

  const signup = async (email: string, password: string, username: string, displayName: string): Promise<User> => {
    try {
      const usernameQuery = await getDocs(query(collection(db, 'users'), where('username', '==', username)));
      if (!usernameQuery.empty) {
        throw new Error('Username already taken. Please choose a different username.');
      }

      const emailQuery = await getDocs(query(collection(db, 'users'), where('email', '==', email)));
      if (!emailQuery.empty) {
        throw new Error('Email already registered. Please login instead.');
      }

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;

      await updateProfile(firebaseUser, {
        displayName: displayName
      });

      const newUser: User = {
        uid: firebaseUser.uid,
        email,
        username,
        displayName,
        role: 'user',
        createdAt: new Date().toISOString()
      };

      await addDoc(collection(db, 'users'), newUser);
      
      setCurrentUser(newUser);
      return newUser;
    } catch (error: any) {
      console.error('Signup error:', error);
      throw new Error(error.message || 'Failed to signup');
    }
  };

  const updateUsername = async (username: string, displayName: string): Promise<User> => {
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    const usernameQuery = await getDocs(query(collection(db, 'users'), where('username', '==', username)));
    if (!usernameQuery.empty && usernameQuery.docs[0].id !== currentUser.uid) {
      throw new Error('Username already taken. Please choose a different username.');
    }

    const userRef = doc(db, 'users', currentUser.uid);
    const updatedUser: User = {
      ...currentUser,
      username,
      displayName
    };

    await updateDoc(userRef, {
      username,
      displayName
    });

    if (auth.currentUser) {
      await updateProfile(auth.currentUser, {
        displayName
      });
    }

    setCurrentUser(updatedUser);
    return updatedUser;
  };

  const logout = async () => {
    await signOut(auth);
    setCurrentUser(null);
  };

  const createOrder = async (orderData: Omit<Order, 'id' | 'userId' | 'username' | 'createdAt' | 'status'>): Promise<Order> => {
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    // Enforce max 2 active orders per user (check Firestore directly to avoid stale state)
    const userOrdersSnap = await getDocs(
      query(collection(db, 'orders'), where('userId', '==', currentUser.uid))
    );
    const activeCount = userOrdersSnap.docs
      .map(d => d.data() as Order)
      .filter(o => !o.archived && (o.status === 'Pending' || o.status === 'Accepted'))
      .length;

    if (activeCount >= MAX_ACTIVE_ORDERS_PER_USER) {
      throw new Error(
        `You already have ${activeCount} active orders. Please wait for them to complete or close one before creating a new order. (Max ${MAX_ACTIVE_ORDERS_PER_USER} active orders per user)`
      );
    }

    const newOrder: Order = {
      ...orderData,
      id: '',
      userId: currentUser.uid,
      username: currentUser.username,
      status: 'Pending',
      createdAt: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'orders'), newOrder);
    const orderWithId: Order = { ...newOrder, id: docRef.id };
    
    return orderWithId;
  };

  // Close chat: deletes the chat document & all messages, but ARCHIVES the order
  // (Option A: keep order history for admin records, revenue tracking, etc.)
  const closeChat = async (chatId: string): Promise<void> => {
    if (!chatId) {
      throw new Error('Chat ID is missing');
    }
    try {
      console.log(' Closing chat (archive mode):', chatId);

      // SAFETY: A regular user cannot close a chat once the admin has accepted
      // the order (i.e. work is "In Progress" / Accepted / Completed).
      // Admins can always close any chat.
      if (currentUser?.role !== 'admin') {
        const order = orders.find(o => o.id === chatId);
        if (order && order.status !== 'Pending') {
          throw new Error(
            'You cannot close this chat — the order is already In Progress. Please contact the admin.'
          );
        }
      }

      const closedBy: 'user' | 'admin' = currentUser?.role === 'admin' ? 'admin' : 'user';
      const archivedAt = new Date().toISOString();

      // 1. Delete all messages for this chat (chatting itself is over)
      const msgsSnap = await getDocs(
        query(collection(db, 'messages'), where('chatId', '==', chatId))
      );
      await Promise.all(msgsSnap.docs.map(d => deleteDoc(doc(db, 'messages', d.id))));

      // 2. Delete the chat document (no more active dialog)
      try {
        await deleteDoc(doc(db, 'chats', chatId));
      } catch (e) {
        console.warn('Chat doc may not exist:', e);
      }

      // 3. ARCHIVE the order (DO NOT delete) — keep history for admin/revenue
      try {
        const orderRef = doc(db, 'orders', chatId);
        const existingOrder = orders.find(o => o.id === chatId);
        const updates: any = {
          archived: true,
          archivedAt,
          closedBy,
        };
        // If user closes a Pending order → mark it Cancelled in history
        // Otherwise keep current status (Completed stays Completed for revenue, etc.)
        if (closedBy === 'user' && existingOrder?.status === 'Pending') {
          updates.status = 'Cancelled';
        }
        await updateDoc(orderRef, updates);
      } catch (e) {
        console.warn('Order doc may not exist or could not be archived:', e);
      }

      // Optimistic local state update
      setMessages(prev => prev.filter(m => m.chatId !== chatId));
      setChats(prev => prev.filter(c => c.id !== chatId));
      setOrders(prev => prev.map(o =>
        o.id === chatId
          ? {
              ...o,
              archived: true,
              archivedAt,
              closedBy,
              status: closedBy === 'user' && o.status === 'Pending' ? 'Cancelled' : o.status,
            }
          : o
      ));

      console.log('✅ Chat closed, order archived:', chatId);
    } catch (error: any) {
      console.error('❌ Error closing chat:', error);
      throw new Error(error?.message || 'Failed to close chat');
    }
  };

  // Permanently delete an archived order from history (admin only)
  const permanentlyDeleteOrder = async (orderId: string): Promise<void> => {
    if (currentUser?.role !== 'admin') {
      throw new Error('Only admins can permanently delete orders.');
    }
    if (!orderId) {
      throw new Error('Order ID is missing');
    }
    try {
      console.log('🗑️ Permanently deleting order:', orderId);
      // Defensive cleanup of any leftover messages/chat docs
      const msgsSnap = await getDocs(
        query(collection(db, 'messages'), where('chatId', '==', orderId))
      );
      await Promise.all(msgsSnap.docs.map(d => deleteDoc(doc(db, 'messages', d.id))));
      try { await deleteDoc(doc(db, 'chats', orderId)); } catch {}

      await deleteDoc(doc(db, 'orders', orderId));

      // Optimistic local update
      setOrders(prev => prev.filter(o => o.id !== orderId));
      setChats(prev => prev.filter(c => c.id !== orderId));
      setMessages(prev => prev.filter(m => m.chatId !== orderId));

      console.log('✅ Order permanently deleted:', orderId);
    } catch (error: any) {
      console.error('❌ Error permanently deleting order:', error);
      throw new Error(error?.message || 'Failed to permanently delete order');
    }
  };

  const updateOrderStatus = async (orderId: string, status: Order['status']): Promise<void> => {
    try {
      const orderRef = doc(db, 'orders', orderId);
      await updateDoc(orderRef, { status });
    } catch (error) {
      console.error('Error updating order status:', error);
      throw new Error('Failed to update order status. Please try again.');
    }
  };

  const sendMessage = async (
    chatId: string, 
    messageData: Omit<Message, 'id' | 'chatId' | 'senderId' | 'senderName' | 'senderRole' | 'createdAt'>
  ): Promise<void> => {
    if (!currentUser) {
      throw new Error('No user logged in. Please refresh and login again.');
    }

    // Get current Firebase Auth user as fallback for uid
    const authUser = auth.currentUser;
    const safeUid = currentUser.uid || authUser?.uid || '';
    const safeName = currentUser.displayName || currentUser.username || authUser?.email?.split('@')[0] || 'User';
    const safeRole: 'user' | 'admin' = currentUser.role === 'admin' ? 'admin' : 'user';

    if (!safeUid) {
      throw new Error('User ID missing. Please logout and login again.');
    }
    if (!chatId) {
      throw new Error('Chat ID missing.');
    }

    console.log('📤 Sending message:', { chatId, senderId: safeUid, senderRole: safeRole, type: messageData.messageType });

    // chatId is ALWAYS the orderId. Use setDoc with explicit ID so chat doc ID = orderId.
    const chatDocRef = doc(db, 'chats', chatId);
    
    // Get order details to populate chat metadata (chatId === orderId)
    let orderData: Order | undefined;
    try {
      const orderSnap = await getDocs(query(collection(db, 'orders'), where('__name__', '==', chatId)));
      orderData = orderSnap.docs[0]?.data() as Order | undefined;
    } catch (e) {
      console.warn('Could not fetch order data, using defaults');
    }

    const chatData: Chat = {
      id: chatId,
      userId: orderData?.userId || safeUid,
      username: orderData?.username || currentUser.username || 'User',
      orderId: chatId,
      category: orderData?.category || 'General',
      lastMessage: (messageData.text || `[${messageData.messageType}]`).substring(0, 100),
      updatedAt: new Date().toISOString(),
      status: 'active'
    };

    // Upsert chat doc with explicit ID = orderId
    await setDoc(chatDocRef, chatData, { merge: true });

    // Build message object - explicitly omit undefined fields (Firestore rejects undefined)
    const newMessage: any = {
      chatId: String(chatId),
      senderId: String(safeUid),
      senderName: String(safeName),
      senderRole: safeRole,
      messageType: messageData.messageType || 'text',
      text: messageData.text || '',
      createdAt: new Date().toISOString()
    };
    if (messageData.fileUrl) newMessage.fileUrl = messageData.fileUrl;
    if (messageData.fileName) newMessage.fileName = messageData.fileName;
    if (messageData.voiceUrl) newMessage.voiceUrl = messageData.voiceUrl;

    await addDoc(collection(db, 'messages'), newMessage);
    console.log('✅ Message sent successfully');

    // Auto-reply ONLY for user's very first message in this chat (check Firestore directly to avoid race condition)
    if (currentUser.role === 'user') {
      const existingMsgsSnap = await getDocs(
        query(collection(db, 'messages'), where('chatId', '==', chatId))
      );
      
      const allMsgs = existingMsgsSnap.docs.map(d => d.data() as Message);
      const hasAnyAdminMsg = allMsgs.some(m => m.senderRole === 'admin');
      const userMsgCount = allMsgs.filter(m => m.senderRole === 'user').length;

      // Only send auto-reply if: no admin has ever replied AND this is user's first message
      if (!hasAnyAdminMsg && userMsgCount === 1) {
        const autoReply: Omit<Message, 'id'> = {
          chatId,
          senderId: 'system',
          senderName: 'Botify Support',
          senderRole: 'admin',
          messageType: 'text',
          text: '👋 Thanks for reaching out! Admin reading, coming soon...',
          createdAt: new Date(Date.now() + 500).toISOString()
        };
        
        await addDoc(collection(db, 'messages'), autoReply as Message);
      }
    }
  };

  const submitFeedback = async (feedbackData: Omit<Feedback, 'id' | 'userId' | 'createdAt'>): Promise<void> => {
    if (!currentUser) {
      throw new Error('No user logged in');
    }

    const newFeedback: Feedback = {
      ...feedbackData,
      id: '',
      userId: currentUser.uid,
      createdAt: new Date().toISOString()
    };

    await addDoc(collection(db, 'feedback'), newFeedback);
  };

  const addCategory = async (cat: Omit<CategoryItem, 'id'>): Promise<void> => {
    // Don't store id field - Firestore generates its own doc ID
    await addDoc(collection(db, 'categories'), {
      title: cat.title,
      description: cat.description,
      startingPrice: cat.startingPrice,
      icon: cat.icon || 'Bot',
      available: cat.available !== false,
      createdAt: new Date().toISOString()
    });
  };

  const updateCategory = async (id: string, cat: Partial<CategoryItem>): Promise<void> => {
    const catRef = doc(db, 'categories', id);
    await updateDoc(catRef, cat);
  };

  const deleteCategory = async (id: string): Promise<void> => {
    if (!id) {
      throw new Error('Category ID is missing - cannot delete');
    }
    try {
      console.log('🔥 Firestore deleteDoc called with ID:', id);
      const catRef = doc(db, 'categories', id);
      await deleteDoc(catRef);
      console.log('✅ Firestore delete successful for ID:', id);
      // Optimistic update - remove from local state immediately
      setCategories((prev) => prev.filter((c) => c.id !== id));
    } catch (error: any) {
      console.error('❌ Firestore delete error:', error);
      throw new Error(error?.message || 'Failed to delete category from Firestore');
    }
  };

  return (
    <AppContext.Provider value={{
      currentUser,
      users,
      orders,
      chats,
      messages,
      feedback,
      categories,
      login,
      signup,
      updateUsername,
      logout,
      createOrder,
      updateOrderStatus,
      sendMessage,
      submitFeedback,
      addCategory,
      updateCategory,
      deleteCategory,
      closeChat,
      permanentlyDeleteOrder,
      isLoading
    }}>
      {children}
    </AppContext.Provider>
  );
};
