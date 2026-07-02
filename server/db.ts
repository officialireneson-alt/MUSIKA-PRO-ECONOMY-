import fs from 'fs';
import path from 'path';
import { 
  User, 
  Product, 
  Order, 
  Wallet, 
  WalletTransaction, 
  DepositRequest, 
  WithdrawalRequest, 
  VerificationRequest, 
  Follower, 
  Review, 
  SystemNotification, 
  AdminSettings, 
  AuditLog,
  Category,
  CreatorStats,
  Story,
  ChatThread,
  ChatMessage
} from '../src/types';

const DB_PATH = path.join(process.cwd(), 'data', 'db.json');

interface DatabaseSchema {
  users: User[];
  passwords: Record<string, string>; // userId -> password (stored securely or simple for sandbox)
  products: Product[];
  orders: Order[];
  wallets: Wallet[];
  transactions: WalletTransaction[];
  deposits: DepositRequest[];
  withdrawals: WithdrawalRequest[];
  verifications: VerificationRequest[];
  followers: Follower[];
  reviews: Review[];
  notifications: SystemNotification[];
  settings: AdminSettings;
  auditLogs: AuditLog[];
  categories: Category[];
  stories: Story[];
  chatThreads: ChatThread[];
  chatMessages: ChatMessage[];
}

// Ensure data directory exists
const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

// Initial settings
const defaultSettings: AdminSettings = {
  platformFeePercentage: 15, // 15%
  verificationFee: 5.00, // $5 USD
  withdrawalFeePercentage: 2, // 2%
  featuredListingFee: 1.00 // $1 USD
};

const defaultCategories: Category[] = [
  { id: 'music', name: 'Music', icon: 'Music', description: 'Tracks, Albums, Podcasts, and Audio Files' },
  { id: 'beats', name: 'Beats & Instrumentals', icon: 'Disc', description: 'Beats, Instrumentals, and Hooks for vocalists' },
  { id: 'videos', name: 'Videos & Films', icon: 'Video', description: 'Music Videos, Short Films, and Tutorials' },
  { id: 'books', name: 'eBooks & PDFs', icon: 'BookOpen', description: 'Novels, Study Guides, and Shona/Ndebele literature' },
  { id: 'templates', name: 'Templates & Art', icon: 'Layout', description: 'Graphic templates, Lightroom presets, and Digital Art' },
  { id: 'software', name: 'Software & Plugins', icon: 'Cpu', description: 'VST plugins, Audio presets, Apps, and Scripts' },
  { id: 'courses', name: 'Courses & Tutorials', icon: 'GraduationCap', description: 'Full educational courses and production tutorials' },
];

class Database {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.load();
    if (this.data.users.length === 0) {
      this.seed();
    }
  }

  private load(): DatabaseSchema {
    try {
      if (fs.existsSync(DB_PATH)) {
        const fileContent = fs.readFileSync(DB_PATH, 'utf-8');
        const parsed = JSON.parse(fileContent);
        if (parsed.settings) {
          parsed.settings.platformFeePercentage = 15;
        }
        if (!parsed.stories) parsed.stories = [];
        if (!parsed.chatThreads) parsed.chatThreads = [];
        if (!parsed.chatMessages) parsed.chatMessages = [];
        
        // Dynamically enforce active requested admin credentials
        const adminUser = parsed.users.find((u: any) => u.id === 'u-admin' || u.role === 'admin');
        if (adminUser) {
          adminUser.phone = '+263774665213';
          adminUser.displayName = 'Thabani (Platform Admin)';
          parsed.passwords[adminUser.id] = 'Ireneson#2';
        } else {
          // If adminUser was somehow removed, restore it
          const restoredAdmin = {
            id: 'u-admin',
            phone: '+263774665213',
            username: 'admin',
            displayName: 'Thabani (Platform Admin)',
            role: 'admin',
            email: 'admin@musikaeconomy.com',
            bio: 'Musika Platform Operations and Integrity Manager.',
            avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
            coverUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200',
            joinedAt: new Date('2026-01-01T10:00:00Z').toISOString(),
            isVerified: true
          };
          parsed.users.push(restoredAdmin);
          parsed.passwords['u-admin'] = 'Ireneson#2';
        }
        
        return parsed;
      }
    } catch (err) {
      console.error('Failed to load database, resetting to empty schema:', err);
    }

    return {
      users: [],
      passwords: {},
      products: [],
      orders: [],
      wallets: [],
      transactions: [],
      deposits: [],
      withdrawals: [],
      verifications: [],
      followers: [],
      reviews: [],
      notifications: [],
      settings: defaultSettings,
      auditLogs: [],
      categories: defaultCategories,
      stories: [],
      chatThreads: [],
      chatMessages: []
    };
  }

  public save() {
    try {
      fs.writeFileSync(DB_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to save database:', err);
    }
  }

  private seed() {
    console.log('Seeding database with default interactive data...');

    // Seed Users
    const users: User[] = [
      {
        id: 'u-admin',
        phone: '+263774665213',
        username: 'admin',
        displayName: 'Thabani (Platform Admin)',
        role: 'admin',
        email: 'admin@musikaeconomy.com',
        bio: 'Musika Platform Operations and Integrity Manager.',
        avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150',
        coverUrl: 'https://images.unsplash.com/photo-1557683316-973673baf926?w=1200',
        joinedAt: new Date('2026-01-01T10:00:00Z').toISOString(),
        isVerified: true
      },
      {
        id: 'u-tamy',
        phone: '+263772222222',
        username: 'tamy_moyo',
        displayName: 'Tamy Moyo',
        role: 'verified_creator',
        email: 'tamy@musika.com',
        bio: 'Zimbabwean Afro-Pop Singer, Songwriter, and Guitarist. Multiple award winner.',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        coverUrl: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200',
        joinedAt: new Date('2026-02-15T14:30:00Z').toISOString(),
        isVerified: true
      },
      {
        id: 'u-jahp',
        phone: '+263773333333',
        username: 'jah_prayzah',
        displayName: 'Jah Prayzah',
        role: 'verified_creator',
        email: 'jahp@musika.com',
        bio: 'Contemporary Zimbabwean superstar blending traditional mbira, afro-jazz and modern pop rhythms.',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        coverUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200',
        joinedAt: new Date('2026-03-01T08:15:00Z').toISOString(),
        isVerified: true
      },
      {
        id: 'u-spirit',
        phone: '+263774444444',
        username: 'spirit_beatmaker',
        displayName: 'Spirit Beats',
        role: 'creator',
        email: 'spirit@beats.com',
        bio: 'Harare-based music producer specializing in Trap, Afro-Beats, and traditional Mbira Fusion instrumentals.',
        avatarUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        coverUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=1200',
        joinedAt: new Date('2026-04-10T11:45:00Z').toISOString(),
        isVerified: false
      },
      {
        id: 'u-mufaro',
        phone: '+263775555555',
        username: 'mufaro',
        displayName: 'Mufaro Chideu',
        role: 'customer',
        email: 'mufaro@zimmail.com',
        bio: 'Afropop enthusiast, digital art collector, and hobbyist audio engineer based in Bulawayo.',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        coverUrl: 'https://images.unsplash.com/photo-1524169358666-79f22534bc6e?w=1200',
        joinedAt: new Date('2026-05-20T16:20:00Z').toISOString(),
        isVerified: false
      }
    ];

    const passwords: Record<string, string> = {
      'u-admin': 'Ireneson#2',
      'u-tamy': 'tamy123',
      'u-jahp': 'jah123',
      'u-spirit': 'spirit123',
      'u-mufaro': 'mufaro123'
    };

    // Seed Wallets & Transactions
    const wallets: Wallet[] = [
      { userId: 'u-admin', balance: 1250.00, updatedAt: new Date().toISOString() },
      { userId: 'u-tamy', balance: 345.50, updatedAt: new Date().toISOString() },
      { userId: 'u-jahp', balance: 512.00, updatedAt: new Date().toISOString() },
      { userId: 'u-spirit', balance: 15.00, updatedAt: new Date().toISOString() },
      { userId: 'u-mufaro', balance: 150.00, updatedAt: new Date().toISOString() } // Customer seeded with $150 to test purchase flow!
    ];

    const transactions: WalletTransaction[] = [
      {
        id: 'tx-seed-mufaro',
        userId: 'u-mufaro',
        type: 'deposit',
        amount: 150.00,
        referenceId: 'dep-seed-1',
        description: 'EcoCash Mobile Deposit (Mufaro Chideu)',
        status: 'completed',
        paymentMethod: 'EcoCash',
        paymentPhone: '+263775555555',
        createdAt: new Date('2026-06-25T12:00:00Z').toISOString()
      },
      {
        id: 'tx-seed-tamy',
        userId: 'u-tamy',
        type: 'deposit',
        amount: 345.50,
        referenceId: 'dep-seed-2',
        description: 'InnBucks Deposit',
        status: 'completed',
        paymentMethod: 'InnBucks',
        paymentPhone: '+263772222222',
        createdAt: new Date('2026-06-26T14:00:00Z').toISOString()
      },
      {
        id: 'tx-seed-jahp',
        userId: 'u-jahp',
        type: 'deposit',
        amount: 512.00,
        referenceId: 'dep-seed-3',
        description: 'EcoCash Deposit',
        status: 'completed',
        paymentMethod: 'EcoCash',
        paymentPhone: '+263773333333',
        createdAt: new Date('2026-06-27T10:00:00Z').toISOString()
      }
    ];

    // Seed Products
    const products: Product[] = [
      {
        id: 'p-kuteera',
        title: 'Kuteera (Single)',
        description: 'An emotional, soaring modern Afro-Pop duet capturing the themes of devotion, cultural roots, and love. Features rich acoustic guitars, soaring Zimbabwean percussion, and stellar vocal performances.',
        category: 'music',
        price: 1.50,
        previewUrl: '/samples/kuteera_preview.mp3', // Simulated or tiny audio
        mainFileUrl: '/samples/kuteera_full.mp3', // Secure path
        thumbnailUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400',
        tags: ['AfroPop', 'Acoustic', 'Zimbabwe', 'Love', 'Duet'],
        licenseType: 'Personal',
        visibility: 'published',
        creatorId: 'u-tamy',
        creatorName: 'Tamy Moyo',
        creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        isVerifiedCreator: true,
        ageRestriction: false,
        royaltySplits: [
          { userId: 'u-tamy', username: 'tamy_moyo', percentage: 60 },
          { userId: 'u-jahp', username: 'jah_prayzah', percentage: 30 }
          // Platform takes the remaining 10% automatically based on settings
        ],
        downloadsCount: 42,
        playCount: 156,
        rating: 4.8,
        ratingCount: 12,
        createdAt: new Date('2026-06-01T09:00:00Z').toISOString()
      },
      {
        id: 'p-harare-trap',
        title: 'Harare Trap & Mbira Fusion (Instrumental Beat)',
        description: 'A dark, heavy trap instrumental laced with authentic acoustic Mbira loops and hard-hitting 808 subs. Perfect for Zim Hip-Hop artists looking for a unique, modern African signature sound. Exclusive commercial licensing splits available.',
        category: 'beats',
        price: 15.00,
        previewUrl: '/samples/harare_trap_preview.mp3',
        mainFileUrl: '/samples/harare_trap_full.wav',
        thumbnailUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=400',
        tags: ['Beats', 'Trap', 'Mbira', '808', 'HipHop'],
        licenseType: 'Commercial',
        visibility: 'published',
        creatorId: 'u-spirit',
        creatorName: 'Spirit Beats',
        creatorAvatar: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150',
        isVerifiedCreator: false,
        ageRestriction: false,
        royaltySplits: [
          { userId: 'u-spirit', username: 'spirit_beatmaker', percentage: 90 }
        ],
        downloadsCount: 5,
        playCount: 88,
        rating: 4.2,
        ratingCount: 4,
        createdAt: new Date('2026-06-10T15:30:00Z').toISOString()
      },
      {
        id: 'p-cooking-book',
        title: 'Modern Shona & Ndebele Culinary Guide (PDF)',
        description: 'A beautifully formatted 120-page digital cookbook presenting traditional Zimbabwean ingredients and dishes in elegant, modern styles. Learn recipes for Sadza reMapfunde, Mbambaira Fries, Muriwo weKovho in peanut butter, and artisanal wild fruit beverages.',
        category: 'books',
        price: 4.99,
        previewUrl: '/samples/cookbook_preview.pdf',
        mainFileUrl: '/samples/cookbook_full.pdf',
        thumbnailUrl: 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400',
        tags: ['Cookbook', 'Traditional', 'Recipes', 'Zimbabwe', 'eBook'],
        licenseType: 'Personal',
        visibility: 'published',
        creatorId: 'u-jahp',
        creatorName: 'Jah Prayzah', // Hosted or written by Jah's lifestyle brand
        creatorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        isVerifiedCreator: true,
        ageRestriction: false,
        royaltySplits: [
          { userId: 'u-jahp', username: 'jah_prayzah', percentage: 90 }
        ],
        downloadsCount: 18,
        playCount: 0,
        rating: 5.0,
        ratingCount: 3,
        createdAt: new Date('2026-06-12T11:00:00Z').toISOString()
      },
      {
        id: 'p-guitar-mastery',
        title: 'Zim Guitar Rhythm Style Masterclass',
        description: 'An advanced video tutorial series covering the unique fingerstyle and rhythmic chord progressions of Zimbabwean music, from classic Chimurenga to modern Afro-Jazz guitar styles. Includes 6 high-definition video files, backing tracks, and complete tabs.',
        category: 'courses',
        price: 24.99,
        previewUrl: '/samples/guitar_preview.mp4',
        mainFileUrl: '/samples/guitar_full.zip',
        thumbnailUrl: 'https://images.unsplash.com/photo-1510915228340-29c85a43dcfe?w=400',
        tags: ['Guitar', 'Masterclass', 'ZimMusic', 'Chimurenga', 'Tabs'],
        licenseType: 'Royalty-Free',
        visibility: 'published',
        creatorId: 'u-tamy',
        creatorName: 'Tamy Moyo',
        creatorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        isVerifiedCreator: true,
        ageRestriction: false,
        royaltySplits: [
          { userId: 'u-tamy', username: 'tamy_moyo', percentage: 90 }
        ],
        downloadsCount: 12,
        playCount: 124,
        rating: 4.7,
        ratingCount: 7,
        createdAt: new Date('2026-06-20T10:00:00Z').toISOString()
      }
    ];

    // Seed Orders
    const orders: Order[] = [
      {
        id: 'ord-1',
        buyerId: 'u-mufaro',
        buyerName: 'Mufaro Chideu',
        productId: 'p-kuteera',
        productTitle: 'Kuteera (Single)',
        price: 1.50,
        platformFee: 0.15,
        royaltyDistribution: [
          { userId: 'u-tamy', username: 'tamy_moyo', amount: 0.90 },
          { userId: 'u-jahp', username: 'jah_prayzah', amount: 0.45 }
        ],
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      }
    ];

    // Record order purchases in transaction ledger
    transactions.push(
      {
        id: 'tx-purchase-1',
        userId: 'u-mufaro',
        type: 'purchase',
        amount: -1.50,
        referenceId: 'ord-1',
        description: 'Purchased "Kuteera (Single)" by Tamy Moyo',
        status: 'completed',
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      },
      {
        id: 'tx-royalty-tamy-1',
        userId: 'u-tamy',
        type: 'royalty_earning',
        amount: 0.90,
        referenceId: 'ord-1',
        description: 'Royalty earning (60%) for "Kuteera (Single)" purchase',
        status: 'completed',
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      },
      {
        id: 'tx-royalty-jah-1',
        userId: 'u-jahp',
        type: 'royalty_earning',
        amount: 0.45,
        referenceId: 'ord-1',
        description: 'Royalty earning (30%) for "Kuteera (Single)" purchase',
        status: 'completed',
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      },
      {
        id: 'tx-fee-1',
        userId: 'u-admin',
        type: 'platform_fee',
        amount: 0.15,
        referenceId: 'ord-1',
        description: 'Platform fee (10%) from "Kuteera (Single)" purchase',
        status: 'completed',
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      }
    );

    // Seed Follows
    const followers: Follower[] = [
      { id: 'f-1', userId: 'u-mufaro', creatorId: 'u-tamy', createdAt: new Date().toISOString() },
      { id: 'f-2', userId: 'u-mufaro', creatorId: 'u-jahp', createdAt: new Date().toISOString() }
    ];

    // Seed Reviews
    const reviews: Review[] = [
      {
        id: 'r-1',
        productId: 'p-kuteera',
        userId: 'u-mufaro',
        username: 'mufaro',
        userAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        rating: 5,
        comment: 'Absolutely masterpiece! Tamy and Jah harmony is amazing. This is pure Zimbabwean gold.',
        response: 'Ndatenda Mufaro! Thank you so much for supporting local art!',
        responseAt: new Date('2026-06-28T18:00:00Z').toISOString(),
        createdAt: new Date('2026-06-28T16:30:00Z').toISOString()
      }
    ];

    // Seed system notifications
    const notifications: SystemNotification[] = [
      {
        id: 'n-1',
        userId: 'u-tamy',
        title: 'New Sale!',
        message: 'Mufaro purchased your track "Kuteera (Single)". $0.90 royalty split has been added to your wallet.',
        type: 'success',
        isRead: false,
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      },
      {
        id: 'n-2',
        userId: 'u-jahp',
        title: 'Royalty Received!',
        message: 'You received $0.45 co-creator royalty from "Kuteera (Single)".',
        type: 'success',
        isRead: false,
        createdAt: new Date('2026-06-28T16:00:00Z').toISOString()
      }
    ];

    this.data = {
      users,
      passwords,
      products,
      orders,
      wallets,
      transactions,
      deposits: [],
      withdrawals: [],
      verifications: [],
      followers,
      reviews,
      notifications,
      settings: defaultSettings,
      auditLogs: [
        {
          id: 'log-seed',
          actorId: 'u-admin',
          actorName: 'System Administrator',
          action: 'Database Seeding',
          details: 'Initialized the Musika Economy schema with default Zimbabwean creators, products, and system configurations.',
          createdAt: new Date().toISOString()
        }
      ],
      categories: defaultCategories,
      stories: [],
      chatThreads: [],
      chatMessages: []
    };

    this.save();
    console.log('Database successfully seeded and saved!');
  }

  // Helper Methods: Users & Auth
  public getUsers(): User[] { return this.data.users; }
  public getUserById(id: string): User | undefined { return this.data.users.find(u => u.id === id); }
  public getUserByPhone(phone: string): User | undefined { return this.data.users.find(u => u.phone === phone); }
  public getUserByUsername(username: string): User | undefined { return this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase()); }
  public getPassword(userId: string): string | undefined { return this.data.passwords[userId]; }
  
  public createUser(user: User, passwordStr: string) {
    this.data.users.push(user);
    this.data.passwords[user.id] = passwordStr;
    // Auto create wallet
    this.data.wallets.push({
      userId: user.id,
      balance: 0.00,
      updatedAt: new Date().toISOString()
    });
    this.save();
  }

  public updateUser(userId: string, updates: Partial<User>) {
    const idx = this.data.users.findIndex(u => u.id === userId);
    if (idx !== -1) {
      this.data.users[idx] = { ...this.data.users[idx], ...updates };
      this.save();
    }
  }

  // Helper Methods: Products
  public getProducts(): Product[] { return this.data.products; }
  public getProductById(id: string): Product | undefined { return this.data.products.find(p => p.id === id); }
  public createProduct(product: Product) {
    this.data.products.push(product);
    this.save();
  }
  public updateProduct(productId: string, updates: Partial<Product>) {
    const idx = this.data.products.findIndex(p => p.id === productId);
    if (idx !== -1) {
      this.data.products[idx] = { ...this.data.products[idx], ...updates };
      this.save();
    }
  }
  public deleteProduct(productId: string) {
    this.data.products = this.data.products.filter(p => p.id !== productId);
    this.save();
  }

  // Wallets, Transactions, and Ledger
  public getWallet(userId: string): Wallet {
    let wallet = this.data.wallets.find(w => w.userId === userId);
    if (!wallet) {
      wallet = { userId, balance: 0.00, updatedAt: new Date().toISOString() };
      this.data.wallets.push(wallet);
      this.save();
    }
    return wallet;
  }

  public setWalletPassword(userId: string, passwordHash: string) {
    const wallet = this.getWallet(userId);
    wallet.walletPassword = passwordHash;
    this.save();
  }

  public getTransactions(userId: string): WalletTransaction[] {
    return this.data.transactions.filter(t => t.userId === userId);
  }

  public getAllTransactions(): WalletTransaction[] {
    return this.data.transactions;
  }

  // Thread-safe update of balance through explicit transaction ledger logging
  public addTransaction(tx: WalletTransaction) {
    this.data.transactions.push(tx);
    
    // Update wallet balance statefully
    if (tx.status === 'completed') {
      const wallet = this.getWallet(tx.userId);
      wallet.balance = parseFloat((wallet.balance + tx.amount).toFixed(2));
      wallet.updatedAt = new Date().toISOString();
    }
    this.save();
  }

  public getOrdersByBuyer(buyerId: string): Order[] {
    return this.data.orders.filter(o => o.buyerId === buyerId);
  }

  public createOrder(order: Order) {
    this.data.orders.push(order);
    this.save();
  }

  // Follow System
  public getFollowers(creatorId: string): Follower[] {
    return this.data.followers.filter(f => f.creatorId === creatorId);
  }
  public getFollowing(userId: string): Follower[] {
    return this.data.followers.filter(f => f.userId === userId);
  }
  public toggleFollow(userId: string, creatorId: string): boolean {
    const existingIdx = this.data.followers.findIndex(f => f.userId === userId && f.creatorId === creatorId);
    if (existingIdx !== -1) {
      // Unfollow
      this.data.followers.splice(existingIdx, 1);
      this.save();
      return false; // Not following now
    } else {
      // Follow
      this.data.followers.push({
        id: `f-${Date.now()}`,
        userId,
        creatorId,
        createdAt: new Date().toISOString()
      });
      this.save();
      return true; // Following now
    }
  }

  // Deposit/Withdrawal Requests
  public getDeposits(): DepositRequest[] { return this.data.deposits; }
  public getWithdrawals(): WithdrawalRequest[] { return this.data.withdrawals; }
  public createDeposit(dep: DepositRequest) {
    this.data.deposits.push(dep);
    this.save();
  }
  public createWithdrawal(wit: WithdrawalRequest) {
    this.data.withdrawals.push(wit);
    this.save();
  }
  public updateDepositStatus(id: string, status: 'completed' | 'failed') {
    const dep = this.data.deposits.find(d => d.id === id);
    if (dep) {
      dep.status = status;
      if (status === 'completed') {
        // Complete the ledger transaction!
        const txId = `tx-dep-complete-${id}`;
        this.addTransaction({
          id: txId,
          userId: dep.userId,
          type: 'deposit',
          amount: dep.amount,
          referenceId: dep.id,
          description: `EcoCash/InnBucks Deposit ($${dep.amount.toFixed(2)} USD)`,
          status: 'completed',
          paymentMethod: dep.paymentMethod,
          createdAt: new Date().toISOString()
        });
      }
      this.save();
    }
  }
  public updateWithdrawalStatus(id: string, status: 'completed' | 'failed') {
    const wit = this.data.withdrawals.find(w => w.id === id);
    if (wit) {
      wit.status = status;
      if (status === 'completed') {
        // Complete the ledger transaction!
        const txId = `tx-wit-complete-${id}`;
        this.addTransaction({
          id: txId,
          userId: wit.userId,
          type: 'withdrawal',
          amount: -wit.amount, // Negate since we are withdrawing!
          referenceId: wit.id,
          description: `Withdrawal to ${wit.paymentMethod} ($${wit.amount.toFixed(2)} USD)`,
          status: 'completed',
          paymentMethod: wit.paymentMethod,
          createdAt: new Date().toISOString()
        });
      }
      this.save();
    }
  }

  // Verification Requests
  public getVerifications(): VerificationRequest[] { return this.data.verifications; }
  public createVerification(req: VerificationRequest) {
    this.data.verifications.push(req);
    this.save();
  }
  public updateVerificationStatus(id: string, status: 'approved' | 'rejected') {
    const req = this.data.verifications.find(r => r.id === id);
    if (req) {
      req.status = status;
      if (status === 'approved') {
        // Promote creator to verified_creator or creator -> verified_creator
        const user = this.getUserById(req.userId);
        if (user) {
          user.role = 'verified_creator';
          user.isVerified = true;
          this.updateUser(user.id, { role: 'verified_creator', isVerified: true });
          
          // Apply $5.00 verification fee from wallet ledger
          this.addTransaction({
            id: `tx-ver-fee-${id}`,
            userId: req.userId,
            type: 'verification_fee',
            amount: -this.data.settings.verificationFee,
            referenceId: req.id,
            description: `Verification application fee`,
            status: 'completed',
            createdAt: new Date().toISOString()
          });

          // Add verification fee to platform admin
          this.addTransaction({
            id: `tx-ver-platform-${id}`,
            userId: 'u-admin',
            type: 'platform_fee',
            amount: this.data.settings.verificationFee,
            referenceId: req.id,
            description: `Platform fee received from ${user.username} verification`,
            status: 'completed',
            createdAt: new Date().toISOString()
          });

          // Send notification
          this.addNotification({
            id: `notif-ver-${Date.now()}`,
            userId: req.userId,
            title: 'Verification Approved!',
            message: 'Congratulations! Your creator profile is now fully verified with a verification badge and priority search ranking.',
            type: 'success',
            isRead: false,
            createdAt: new Date().toISOString()
          });
        }
      }
      this.save();
    }
  }

  // Reviews System
  public getReviews(productId: string): Review[] {
    return this.data.reviews.filter(r => r.productId === productId);
  }
  public addReview(review: Review) {
    this.data.reviews.push(review);
    
    // Recalculate average product rating
    const product = this.getProductById(review.productId);
    if (product) {
      const prodReviews = this.getReviews(product.id);
      const totalRating = prodReviews.reduce((sum, r) => sum + r.rating, 0);
      product.ratingCount = prodReviews.length;
      product.rating = parseFloat((totalRating / prodReviews.length).toFixed(1));
    }
    
    this.save();
  }
  public deleteReview(id: string) {
    const review = this.data.reviews.find(r => r.id === id);
    if (review) {
      const prodId = review.productId;
      this.data.reviews = this.data.reviews.filter(r => r.id !== id);
      const product = this.getProductById(prodId);
      if (product) {
        const prodReviews = this.getReviews(product.id);
        if (prodReviews.length > 0) {
          const totalRating = prodReviews.reduce((sum, r) => sum + r.rating, 0);
          product.ratingCount = prodReviews.length;
          product.rating = parseFloat((totalRating / prodReviews.length).toFixed(1));
        } else {
          product.ratingCount = 0;
          product.rating = 0;
        }
      }
      this.save();
    }
  }
  public addReviewResponse(id: string, response: string) {
    const review = this.data.reviews.find(r => r.id === id);
    if (review) {
      review.response = response;
      review.responseAt = new Date().toISOString();
      this.save();
    }
  }

  // Categories
  public getCategories(): Category[] { return this.data.categories; }
  public createCategory(cat: Category) {
    this.data.categories.push(cat);
    this.save();
  }

  // Admin settings
  public getSettings(): AdminSettings { return this.data.settings; }
  public updateSettings(updates: Partial<AdminSettings>) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
  }

  // Notifications
  public getNotifications(userId: string): SystemNotification[] {
    return this.data.notifications.filter(n => n.userId === userId);
  }
  public addNotification(notif: SystemNotification) {
    this.data.notifications.push(notif);
    this.save();
  }
  public markNotificationAsRead(id: string) {
    const notif = this.data.notifications.find(n => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.save();
    }
  }

  // Audit Logs
  public getAuditLogs(): AuditLog[] { return this.data.auditLogs; }
  public addAuditLog(log: AuditLog) {
    this.data.auditLogs.unshift(log); // Newer logs at the top
    this.save();
  }

  // Rich Creator Analytics Resolver
  public getCreatorStats(creatorId: string): CreatorStats {
    const products = this.data.products.filter(p => p.creatorId === creatorId);
    const productIds = products.map(p => p.id);
    
    const followersCount = this.getFollowers(creatorId).length;
    const followingCount = this.getFollowing(creatorId).length;
    
    // Total streams and downloads
    const totalStreamsCount = products.reduce((sum, p) => sum + (p.playCount || 0), 0);
    const totalDownloadsCount = products.reduce((sum, p) => sum + (p.downloadsCount || 0), 0);
    
    // Earnings calculated via the transaction ledger
    const creatorTx = this.data.transactions.filter(tx => tx.userId === creatorId && tx.status === 'completed');
    const earningsTx = creatorTx.filter(tx => tx.type === 'sale_earning' || tx.type === 'royalty_earning');
    const totalRevenue = parseFloat(earningsTx.reduce((sum, tx) => sum + tx.amount, 0).toFixed(2));
    
    // Total sales count (from buyer orders matching creator's products)
    const totalSalesCount = this.data.orders.filter(ord => productIds.includes(ord.productId)).length;

    return {
      followersCount,
      followingCount,
      totalSalesCount,
      totalStreamsCount,
      totalDownloadsCount,
      totalRevenue
    };
  }

  // Stories
  public getStories(): Story[] {
    return this.data.stories || [];
  }
  public addStory(story: Story) {
    if (!this.data.stories) this.data.stories = [];
    this.data.stories.unshift(story); // Show newest stories first
    this.save();
  }

  // Chat Threads
  public getChatThreads(userId: string): ChatThread[] {
    if (!this.data.chatThreads) this.data.chatThreads = [];
    return this.data.chatThreads.filter(t => t.participant1Id === userId || t.participant2Id === userId);
  }
  public getChatThreadById(id: string): ChatThread | undefined {
    if (!this.data.chatThreads) this.data.chatThreads = [];
    return this.data.chatThreads.find(t => t.id === id);
  }
  public addChatThread(thread: ChatThread) {
    if (!this.data.chatThreads) this.data.chatThreads = [];
    this.data.chatThreads.unshift(thread);
    this.save();
  }
  public updateChatThread(id: string, updates: Partial<ChatThread>) {
    if (!this.data.chatThreads) this.data.chatThreads = [];
    const thread = this.data.chatThreads.find(t => t.id === id);
    if (thread) {
      Object.assign(thread, updates);
      this.save();
    }
  }

  // Chat Messages
  public getChatMessages(threadId: string): ChatMessage[] {
    if (!this.data.chatMessages) this.data.chatMessages = [];
    return this.data.chatMessages.filter(m => m.threadId === threadId);
  }
  public addChatMessage(msg: ChatMessage) {
    if (!this.data.chatMessages) this.data.chatMessages = [];
    this.data.chatMessages.push(msg);
    this.save();
  }
}

export const db = new Database();
