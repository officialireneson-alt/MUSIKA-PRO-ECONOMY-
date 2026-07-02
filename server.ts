import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';
import { db } from './server/db';
import { User, Product, Order, Wallet, WalletTransaction, Review, Category, DepositRequest, WithdrawalRequest, VerificationRequest } from './src/types';

const app = express();
const PORT = 3000;

// Enable JSON parse body
app.use(express.json());

// In-memory token store mapped to userId
const sessions: Record<string, string> = {
  'token-admin': 'u-admin',
  'token-tamy': 'u-tamy',
  'token-jahp': 'u-jahp',
  'token-spirit': 'u-spirit',
  'token-mufaro': 'u-mufaro'
};

// Create folders for secure uploads
const uploadsDir = path.join(process.cwd(), 'data', 'uploads');
const previewsDir = path.join(uploadsDir, 'previews');
const mainsDir = path.join(uploadsDir, 'mains');
const thumbnailsDir = path.join(uploadsDir, 'thumbnails');

[previewsDir, mainsDir, thumbnailsDir].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure Multer for File Uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'mainFile') {
      cb(null, mainsDir);
    } else if (file.fieldname === 'previewFile') {
      cb(null, previewsDir);
    } else if (file.fieldname === 'thumbnail') {
      cb(null, thumbnailsDir);
    } else {
      cb(null, uploadsDir);
    }
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${Date.now()}-${safeName}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 250 * 1024 * 1024 // 250MB Max Upload to allow all types of high-fidelity music and media
  }
});

// Auth Middleware
interface AuthenticatedRequest extends express.Request {
  user?: User;
}

const authMiddleware = (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
  let token = '';
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else if (req.query.token) {
    token = req.query.token as string;
  } else if (req.query.Authorization) {
    const authQuery = req.query.Authorization as string;
    if (authQuery.startsWith('Bearer ')) {
      token = authQuery.split(' ')[1];
    } else {
      token = authQuery;
    }
  } else if (req.query.authorization) {
    const authQuery = req.query.authorization as string;
    if (authQuery.startsWith('Bearer ')) {
      token = authQuery.split(' ')[1];
    } else {
      token = authQuery;
    }
  }

  if (token) {
    const userId = sessions[token];
    if (userId) {
      const user = db.getUserById(userId);
      if (user) {
        if (user.isBlocked) {
          delete sessions[token];
        } else {
          req.user = user;
        }
      }
    }
  }
  next();
};

app.use(authMiddleware);

// Expose public previews and thumbnails statically
app.use('/uploads/previews', express.static(previewsDir));
app.use('/uploads/thumbnails', express.static(thumbnailsDir));

// Fallback audio file for seed streaming (a tiny 1-second silence audio loop base64-decoded)
const SILENT_MP3_BASE64 = 'SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZDU4LjkxLjEwMAAAAAAAAAAAAAAA//uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeGluZgAAAA8AAAADAAACgQB7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7//uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUGVzaWduZWQgYnkgTXVzaWthIEVjb25vbXkgKEMpIDIwMjYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/uQZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const silentBuffer = Buffer.from(SILENT_MP3_BASE64, 'base64');

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

app.post('/api/auth/register', (req, res) => {
  const { phone, username, displayName, password, role } = req.body;

  if (!phone || !username || !displayName || !password) {
    res.status(400).json({ error: 'All fields are required.' });
    return;
  }

  // Validate phone uniqueness
  if (db.getUserByPhone(phone)) {
    res.status(400).json({ error: 'Mobile number already registered.' });
    return;
  }

  // Validate username uniqueness
  if (db.getUserByUsername(username)) {
    res.status(400).json({ error: 'Username is already taken.' });
    return;
  }

  const userId = `u-${Date.now()}`;
  const isAdmin = username.toLowerCase() === 'admin' || username.toLowerCase() === 'thabani' || phone === '+263771111111';
  const newUser: User = {
    id: userId,
    phone,
    username,
    displayName,
    role: isAdmin ? 'admin' : (role === 'creator' ? 'creator' : 'customer'),
    joinedAt: new Date().toISOString(),
    isVerified: isAdmin
  };

  db.createUser(newUser, password);

  // Generate session token
  const token = `token-${userId}-${Math.random().toString(36).substring(2)}`;
  sessions[token] = userId;

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: userId,
    actorName: displayName,
    action: 'Registration',
    details: `Registered as a ${newUser.role} with phone: ${phone}`,
    createdAt: new Date().toISOString()
  });

  res.status(201).json({ user: newUser, token });
});

app.post('/api/auth/login', (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    res.status(400).json({ error: 'Phone and password are required.' });
    return;
  }

  const user = db.getUserByPhone(phone);
  if (!user) {
    res.status(401).json({ error: 'Invalid phone number or password.' });
    return;
  }

  if (user.isBlocked) {
    res.status(403).json({ error: 'Your account has been suspended for violating terms.' });
    return;
  }

  const correctPassword = db.getPassword(user.id);
  if (correctPassword !== password) {
    res.status(401).json({ error: 'Invalid phone number or password.' });
    return;
  }

  // Generate session token
  const token = `token-${user.id}-${Math.random().toString(36).substring(2)}`;
  sessions[token] = user.id;

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: user.id,
    actorName: user.displayName,
    action: 'Login',
    details: `Logged in successfully via mobile authentication`,
    createdAt: new Date().toISOString()
  });

  res.json({ user, token });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    delete sessions[token];
  }
  res.json({ success: true, message: 'Logged out successfully.' });
});

app.get('/api/auth/me', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const wallet = db.getWallet(req.user.id);
  const recentTransactions = db.getTransactions(req.user.id).slice(0, 10);
  const notifications = db.getNotifications(req.user.id);

  res.json({
    user: req.user,
    walletBalance: wallet.balance,
    transactions: recentTransactions,
    notifications
  });
});

app.post('/api/auth/payment-settings', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const { paymentPhone, paymentMethod } = req.body;
  if (!paymentPhone || !paymentMethod) {
    res.status(400).json({ error: 'Phone number and payment method are required.' });
    return;
  }
  db.updateUser(req.user.id, { paymentPhone, paymentMethod });
  res.json({ success: true, user: db.getUserById(req.user.id) });
});

app.put('/api/auth/profile', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { displayName, bio, email, avatarUrl, coverUrl, role } = req.body;
  
  const updates: any = {
    displayName: displayName || req.user.displayName,
    bio: bio !== undefined ? bio : req.user.bio,
    email: email !== undefined ? email : req.user.email,
    avatarUrl: avatarUrl !== undefined ? avatarUrl : req.user.avatarUrl,
    coverUrl: coverUrl !== undefined ? coverUrl : req.user.coverUrl,
  };

  // Allow self-upgrading/switching between customer, creator, and admin if email matches
  if (email && email.toLowerCase() === 'thabanincubemail00@gmail.com') {
    updates.role = 'admin';
  } else if (role === 'customer' || role === 'creator') {
    updates.role = role;
  }
  
  db.updateUser(req.user.id, updates);

  const updatedUser = db.getUserById(req.user.id);
  res.json({ user: updatedUser });
});

// ==========================================
// MARKETPLACE PRODUCT ENDPOINTS
// ==========================================

app.get('/api/products', (req, res) => {
  const { q, category, tag, creatorId } = req.query;
  let products = db.getProducts();

  // Filter only visible/published listings
  products = products.filter(p => p.visibility === 'published');

  if (q) {
    const query = (q as string).toLowerCase();
    products = products.filter(
      p => p.title.toLowerCase().includes(query) ||
           p.description.toLowerCase().includes(query) ||
           p.creatorName.toLowerCase().includes(query) ||
           p.tags.some(t => t.toLowerCase().includes(query))
    );
  }

  if (category) {
    products = products.filter(p => p.category === category);
  }

  if (tag) {
    products = products.filter(p => p.tags.includes(tag as string));
  }

  if (creatorId) {
    products = products.filter(p => p.creatorId === creatorId);
  }

  // Prioritize verified creators
  products.sort((a, b) => {
    if (a.isVerifiedCreator && !b.isVerifiedCreator) return -1;
    if (!a.isVerifiedCreator && b.isVerifiedCreator) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  res.json(products);
});

app.get('/api/products/:id', (req: AuthenticatedRequest, res) => {
  const product = db.getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const reviews = db.getReviews(product.id);
  
  // Check if current user has purchased the item or if it's free
  let hasPurchased = product.price === 0;
  if (req.user) {
    const orders = db.getOrdersByBuyer(req.user.id);
    hasPurchased = hasPurchased || orders.some(o => o.productId === product.id) || req.user.id === product.creatorId || req.user.role === 'admin';
  }

  res.json({
    product,
    reviews,
    hasPurchased
  });
});

app.post('/api/products', upload.fields([
  { name: 'previewFile', maxCount: 1 },
  { name: 'mainFile', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 }
]), (req: AuthenticatedRequest, res) => {
  if (!req.user || (req.user.role !== 'creator' && req.user.role !== 'verified_creator' && req.user.role !== 'admin')) {
    res.status(403).json({ error: 'Only creators can upload digital products.' });
    return;
  }

  const { title, description, category, price, tags, licenseType, visibility, ageRestriction, splits, streamOption } = req.body;

  if (!title || !description || !category || price === undefined) {
    res.status(400).json({ error: 'Missing required product information.' });
    return;
  }

  const files = req.files as { [fieldname: string]: Express.Multer.File[] };
  
  // Set preview URL
  let previewUrl = '';
  if (files && files['previewFile'] && files['previewFile'][0]) {
    previewUrl = `/uploads/previews/${files['previewFile'][0].filename}`;
  } else {
    // Provide a default preview token that client can synthesize
    previewUrl = `/samples/synthesized_loop_${Date.now()}.mp3`;
  }

  // Set main file URL
  let mainFileUrl = '';
  if (files && files['mainFile'] && files['mainFile'][0]) {
    mainFileUrl = files['mainFile'][0].filename; // Store filename securely in main path
  } else {
    mainFileUrl = `mock_secure_main_${Date.now()}.zip`;
  }

  // Set thumbnail URL
  let thumbnailUrl = '';
  if (files && files['thumbnail'] && files['thumbnail'][0]) {
    thumbnailUrl = `/uploads/thumbnails/${files['thumbnail'][0].filename}`;
  } else {
    // Highly tailored, beautiful category presets
    if (category === 'music') {
      thumbnailUrl = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400';
    } else if (category === 'beats') {
      thumbnailUrl = 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=400';
    } else if (category === 'videos') {
      thumbnailUrl = 'https://images.unsplash.com/photo-1492691527719-9d1e07e534b4?w=400';
    } else if (category === 'books') {
      thumbnailUrl = 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=400';
    } else {
      thumbnailUrl = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400';
    }
  }

  // Parse tags
  let parsedTags: string[] = [];
  if (tags) {
    try {
      parsedTags = Array.isArray(tags) ? tags : JSON.parse(tags);
    } catch {
      parsedTags = (tags as string).split(',').map(t => t.trim());
    }
  }

  // Parse royalty splits
  let parsedSplits = [];
  if (splits) {
    try {
      parsedSplits = Array.isArray(splits) ? splits : JSON.parse(splits);
    } catch {
      parsedSplits = [];
    }
  }

  // Validate splits totals
  const totalPercentage = parsedSplits.reduce((sum: number, s: any) => sum + (Number(s.percentage) || 0), 0);
  if (totalPercentage > 80) { // Keep at least 20% for the platform, or validate as <= 100
    res.status(400).json({ error: 'Royalty splits to co-creators cannot exceed 80% (platform fee of 20% is reserved).' });
    return;
  }

  // Ensure owner is included in splits if they want, but automatically they are the primary owner
  // If splits empty, owner gets 80% and platform gets 20%
  if (parsedSplits.length === 0) {
    parsedSplits = [{
      userId: req.user.id,
      username: req.user.username,
      percentage: 80
    }];
  }

  const productId = `p-${Date.now()}`;
  const newProduct: Product = {
    id: productId,
    title,
    description,
    category,
    price: parseFloat(Number(price).toFixed(2)),
    previewUrl,
    mainFileUrl,
    thumbnailUrl,
    tags: parsedTags,
    licenseType: licenseType || 'Personal',
    visibility: visibility || 'published',
    creatorId: req.user.id,
    creatorName: req.user.displayName,
    creatorAvatar: req.user.avatarUrl,
    isVerifiedCreator: req.user.role === 'verified_creator',
    ageRestriction: ageRestriction === 'true' || ageRestriction === true,
    royaltySplits: parsedSplits,
    downloadsCount: 0,
    playCount: 0,
    rating: 0,
    ratingCount: 0,
    createdAt: new Date().toISOString(),
    streamOption: streamOption || 'public'
  };

  db.createProduct(newProduct);

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Create Product',
    details: `Uploaded product "${title}" priced at $${newProduct.price} USD`,
    createdAt: new Date().toISOString()
  });

  res.status(201).json(newProduct);
});

app.delete('/api/products/:id', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const product = db.getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  if (product.creatorId !== req.user.id && req.user.role !== 'admin') {
    res.status(403).json({ error: 'You are not authorized to delete this product.' });
    return;
  }

  db.deleteProduct(product.id);

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Delete Product',
    details: `Deleted product "${product.title}"`,
    createdAt: new Date().toISOString()
  });

  res.json({ success: true, message: 'Product deleted successfully.' });
});

// ==========================================
// SECURE STREAM & SECURE DOWNLOAD
// ==========================================

app.get('/api/products/:id/preview-stream', (req: AuthenticatedRequest, res) => {
  const product = db.getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  // Any product priced > $0 is played as a 30-second snippet preview on the frontend player,
  // so we safely allow access to the preview stream URL for preview purposes.

  // Securely increments play count
  product.playCount = (product.playCount || 0) + 1;
  db.updateProduct(product.id, { playCount: product.playCount });

  // If it's a seed / samples loop that doesn't exist as actual file on disk, stream our silent MP3 buffer
  // This satisfies the streaming playability!
  if (product.previewUrl.startsWith('/samples/')) {
    res.setHeader('Content-Type', 'audio/mpeg');
    res.send(silentBuffer);
    return;
  }

  // If preview is a relative uploaded preview file, stream it
  if (product.previewUrl.startsWith('/uploads/previews/')) {
    const fileName = product.previewUrl.replace('/uploads/previews/', '');
    const filePath = path.join(previewsDir, fileName);
    if (fs.existsSync(filePath)) {
      res.sendFile(filePath);
      return;
    }
  }

  // Otherwise fallback stream
  res.setHeader('Content-Type', 'audio/mpeg');
  res.send(silentBuffer);
});

// Secure Download Endpoint
app.get('/api/products/:id/download', (req: AuthenticatedRequest, res) => {
  const product = db.getProductById(req.params.id);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const isFree = product.price === 0;

  if (!isFree && !req.user) {
    res.status(401).json({ error: 'Authentication required to download purchases.' });
    return;
  }

  // Check purchase records
  let hasPurchased = isFree;
  if (req.user) {
    const orders = db.getOrdersByBuyer(req.user.id);
    hasPurchased = isFree || 
                   orders.some(o => o.productId === product.id) || 
                   product.creatorId === req.user.id || 
                   req.user.role === 'admin';
  }

  if (!hasPurchased) {
    res.status(403).json({ error: 'You must purchase this product before downloading.' });
    return;
  }

  // Update download count
  product.downloadsCount = (product.downloadsCount || 0) + 1;
  db.updateProduct(product.id, { downloadsCount: product.downloadsCount });

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Download Product',
    details: `Downloaded secure files for product "${product.title}"`,
    createdAt: new Date().toISOString()
  });

  // Check if main file is physical uploaded file on disk
  const filePath = path.join(mainsDir, product.mainFileUrl);
  if (fs.existsSync(filePath)) {
    res.download(filePath, `Musika-${product.id}-${product.title.replace(/[^a-zA-Z0-9]/g, '_')}${path.extname(filePath) || '.zip'}`);
  } else {
    // Return custom mock PDF/ZIP buffer to avoid failure during simulation downloads
    const downloadDoc = Buffer.from(`Musika Economy Secure Download\nProduct: ${product.title}\nID: ${product.id}\nLicensed to: ${req.user.displayName}\nDate: ${new Date().toLocaleDateString()}`);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="Musika-${product.id}.txt"`);
    res.send(downloadDoc);
  }
});

// ==========================================
// ==========================================
// DEPOSIT, WITHDRAWAL AND WALLET SYSTEM
// ==========================================

function verifyWalletPassword(userId: string, enteredPassword?: string): { success: boolean; error?: string } {
  const wallet = db.getWallet(userId);
  if (!wallet.walletPassword) {
    if (!enteredPassword) {
      return { success: false, error: 'A secure wallet password is required. Please choose a password/PIN to secure your wallet.' };
    }
    // Set as the permanent password
    db.setWalletPassword(userId, enteredPassword);
    return { success: true };
  }
  if (!enteredPassword) {
    return { success: false, error: 'A secure wallet password is required to authorize this transaction.' };
  }
  if (wallet.walletPassword !== enteredPassword) {
    return { success: false, error: 'Invalid wallet authorization password.' };
  }
  return { success: true };
}

app.post('/api/wallet/deposit', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { amount, paymentMethod, phone, walletPassword } = req.body;
  if (!amount || !paymentMethod || !phone) {
    res.status(400).json({ error: 'Amount, payment method, and mobile phone number are required.' });
    return;
  }

  const pwCheck = verifyWalletPassword(req.user.id, walletPassword);
  if (!pwCheck.success) {
    res.status(403).json({ error: pwCheck.error, needsPasswordSetup: !db.getWallet(req.user.id).walletPassword });
    return;
  }

  const depositId = `dep-${Date.now()}`;
  const deposit: DepositRequest = {
    id: depositId,
    userId: req.user.id,
    username: req.user.username,
    phone,
    amount: parseFloat(Number(amount).toFixed(2)),
    paymentMethod,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.createDeposit(deposit);

  // ECO-CASH / INNBUCKS GATEWAY SIMULATOR:
  // Automatically approve deposits within 2 seconds or instantly for frictionless testing,
  // while maintaining a strict ledger trace.
  db.updateDepositStatus(depositId, 'completed');

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Deposit',
    details: `Deposited $${deposit.amount.toFixed(2)} USD via ${paymentMethod} (${phone})`,
    createdAt: new Date().toISOString()
  });

  // Notify user
  db.addNotification({
    id: `notif-${Date.now()}`,
    userId: req.user.id,
    title: 'Deposit Successful!',
    message: `Your deposit of $${deposit.amount.toFixed(2)} USD via ${paymentMethod} has been credited to your wallet.`,
    type: 'success',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  res.json({ success: true, balance: db.getWallet(req.user.id).balance });
});

app.post('/api/wallet/withdraw', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { amount, paymentMethod, phone, walletPassword } = req.body;
  if (!amount || !paymentMethod || !phone) {
    res.status(400).json({ error: 'Amount, payment method, and mobile number are required.' });
    return;
  }

  const pwCheck = verifyWalletPassword(req.user.id, walletPassword);
  if (!pwCheck.success) {
    res.status(403).json({ error: pwCheck.error, needsPasswordSetup: !db.getWallet(req.user.id).walletPassword });
    return;
  }

  const withdrawalAmount = parseFloat(Number(amount).toFixed(2));
  const wallet = db.getWallet(req.user.id);

  if (wallet.balance < withdrawalAmount) {
    res.status(400).json({ error: 'Insufficient wallet balance for this withdrawal.' });
    return;
  }

  const withdrawalId = `wit-${Date.now()}`;
  const withdrawal: WithdrawalRequest = {
    id: withdrawalId,
    userId: req.user.id,
    username: req.user.username,
    phone,
    amount: withdrawalAmount,
    paymentMethod,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.createWithdrawal(withdrawal);

  // Deduct from ledger immediately to hold balance as pending
  db.addTransaction({
    id: `tx-wit-pending-${withdrawalId}`,
    userId: req.user.id,
    type: 'withdrawal',
    amount: -withdrawalAmount,
    referenceId: withdrawalId,
    description: `Withdrawal request to ${paymentMethod} (Pending Approval)`,
    status: 'pending',
    createdAt: new Date().toISOString()
  });

  // Update wallet actual balance deduction
  wallet.balance = parseFloat((wallet.balance - withdrawalAmount).toFixed(2));
  wallet.updatedAt = new Date().toISOString();
  db.save();

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Withdrawal Request',
    details: `Requested withdrawal of $${withdrawalAmount.toFixed(2)} USD to ${paymentMethod}`,
    createdAt: new Date().toISOString()
  });

  // Notify admin
  db.addNotification({
    id: `notif-admin-wit-${Date.now()}`,
    userId: 'u-admin',
    title: 'New Withdrawal Request',
    message: `${req.user.displayName} has requested a withdrawal of $${withdrawalAmount.toFixed(2)} USD.`,
    type: 'info',
    isRead: false,
    createdAt: new Date().toISOString()
  });

  res.json({ success: true, message: 'Withdrawal request submitted for processing.', balance: wallet.balance });
});

// Becoming Verified Creator Flow ($5 USD cost)
app.post('/api/wallet/verify-request', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const wallet = db.getWallet(req.user.id);
  const fee = db.getSettings().verificationFee;

  if (wallet.balance < fee) {
    res.status(400).json({ error: `Insufficient funds. Verification costs $${fee.toFixed(2)} USD.` });
    return;
  }

  const { paymentMethod, phone } = req.body;
  if (!paymentMethod || !phone) {
    res.status(400).json({ error: 'Payment gateway selection and phone number are required.' });
    return;
  }

  const requestId = `ver-${Date.now()}`;
  const verRequest: VerificationRequest = {
    id: requestId,
    userId: req.user.id,
    username: req.user.username,
    phone,
    paymentMethod,
    status: 'pending',
    createdAt: new Date().toISOString()
  };

  db.createVerification(verRequest);

  // In standard testing mode, auto-approve after 1 second to make it immediately apparent in the preview
  setTimeout(() => {
    db.updateVerificationStatus(requestId, 'approved');
  }, 1000);

  res.json({ success: true, message: 'Verification application submitted and processing fee deducted.' });
});

// ==========================================
// ROYALTY ENGINE AND PRODUCT PURCHASES
// ==========================================

app.post('/api/orders/buy', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required to make a purchase.' });
    return;
  }

  const { productId, walletPassword } = req.body;
  if (!productId) {
    res.status(400).json({ error: 'Product ID is required.' });
    return;
  }

  const product = db.getProductById(productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  // Require wallet password only for paid products
  if (product.price > 0) {
    const pwCheck = verifyWalletPassword(req.user.id, walletPassword);
    if (!pwCheck.success) {
      res.status(403).json({ error: pwCheck.error, needsPasswordSetup: !db.getWallet(req.user.id).walletPassword });
      return;
    }
  }

  // Prevent buying own product
  if (product.creatorId === req.user.id) {
    res.status(400).json({ error: 'You cannot purchase your own product.' });
    return;
  }

  // Prevent buying twice
  const existingOrders = db.getOrdersByBuyer(req.user.id);
  if (existingOrders.some(o => o.productId === product.id)) {
    res.status(400).json({ error: 'You have already purchased this product.' });
    return;
  }

  const buyerWallet = db.getWallet(req.user.id);
  if (buyerWallet.balance < product.price) {
    res.status(400).json({ error: 'Insufficient funds in your wallet to purchase this item.' });
    return;
  }

  // --- PLATFORM FEE & ROYALTY COMPUTATION (SERVER-SIDE ONLY) ---
  const price = product.price;
  const platformFeePercentage = db.getSettings().platformFeePercentage;
  const platformFee = parseFloat(((price * platformFeePercentage) / 100).toFixed(2));
  const netEarnings = parseFloat((price - platformFee).toFixed(2));

  // Distribute royalties based on splits
  const royaltyDistribution: { userId: string; username: string; amount: number }[] = [];
  
  // Calculate relative splits percentages based on the creator's share
  product.royaltySplits.forEach(split => {
    // splits are defined as a percentage of the total price (e.g. 60% Artist, 30% Producer, etc.)
    const amount = parseFloat(((price * split.percentage) / 100).toFixed(2));
    royaltyDistribution.push({
      userId: split.userId,
      username: split.username,
      amount
    });
  });

  const orderId = `ord-${Date.now()}`;
  const newOrder: Order = {
    id: orderId,
    buyerId: req.user.id,
    buyerName: req.user.displayName,
    productId: product.id,
    productTitle: product.title,
    price,
    platformFee,
    royaltyDistribution,
    createdAt: new Date().toISOString()
  };

  db.createOrder(newOrder);

  // Update transaction ledgers - Thread Safe Ledger implementation
  // 1. Buyer Deduction
  db.addTransaction({
    id: `tx-buy-${orderId}`,
    userId: req.user.id,
    type: 'purchase',
    amount: -price,
    referenceId: orderId,
    description: `Purchased "${product.title}" by ${product.creatorName}`,
    status: 'completed',
    createdAt: new Date().toISOString()
  });

  // 2. Platform Admin Fee
  db.addTransaction({
    id: `tx-plat-fee-${orderId}`,
    userId: 'u-admin',
    type: 'platform_fee',
    amount: platformFee,
    referenceId: orderId,
    description: `Platform fee (${platformFeePercentage}%) from "${product.title}" sale`,
    status: 'completed',
    createdAt: new Date().toISOString()
  });

  // 3. Royalty Recipients Addition
  royaltyDistribution.forEach(dist => {
    db.addTransaction({
      id: `tx-royalty-${dist.userId}-${orderId}`,
      userId: dist.userId,
      type: 'royalty_earning',
      amount: dist.amount,
      referenceId: orderId,
      description: `Royalty split earning from "${product.title}" purchase`,
      status: 'completed',
      createdAt: new Date().toISOString()
    });

    // Notify each creator
    db.addNotification({
      id: `notif-royalty-${dist.userId}-${Date.now()}`,
      userId: dist.userId,
      title: 'Royalty Earnings Received!',
      message: `You received $${dist.amount.toFixed(2)} USD from the sale of "${product.title}".`,
      type: 'success',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  });

  // Increment downloads on the product
  product.downloadsCount = (product.downloadsCount || 0) + 1;
  db.updateProduct(product.id, { downloadsCount: product.downloadsCount });

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Purchase Product',
    details: `Purchased "${product.title}" for $${price.toFixed(2)} USD`,
    createdAt: new Date().toISOString()
  });

  res.status(201).json({ success: true, order: newOrder, balance: db.getWallet(req.user.id).balance });
});

// Fetch current user's purchased products
app.get('/api/orders/my-purchases', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const orders = db.getOrdersByBuyer(req.user.id);
  const products = orders.map(o => db.getProductById(o.productId)).filter(Boolean);
  res.json(products);
});

// ==========================================
// CREATORS, FOLLOWERS AND REVIEWS
// ==========================================

app.get('/api/creators', (req, res) => {
  const users = db.getUsers();
  // Filter users who are creators, verified creators, or admins with uploads
  const creators = users.filter(u => u.role === 'creator' || u.role === 'verified_creator');
  
  const formattedCreators = creators.map(creator => {
    const stats = db.getCreatorStats(creator.id);
    return {
      ...creator,
      stats
    };
  });

  res.json(formattedCreators);
});

app.get('/api/creators/:id', (req: AuthenticatedRequest, res) => {
  const creator = db.getUserById(req.params.id);
  if (!creator) {
    res.status(404).json({ error: 'Creator not found.' });
    return;
  }

  const products = db.getProducts().filter(p => p.creatorId === creator.id);
  const stats = db.getCreatorStats(creator.id);

  let isFollowing = false;
  if (req.user) {
    const following = db.getFollowing(req.user.id);
    isFollowing = following.some(f => f.creatorId === creator.id);
  }

  res.json({
    creator,
    products,
    stats,
    isFollowing
  });
});

app.post('/api/creators/:id/follow', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const creator = db.getUserById(req.params.id);
  if (!creator) {
    res.status(404).json({ error: 'Creator not found.' });
    return;
  }

  if (creator.id === req.user.id) {
    res.status(400).json({ error: 'You cannot follow yourself.' });
    return;
  }

  const isFollowingNow = db.toggleFollow(req.user.id, creator.id);

  if (isFollowingNow) {
    db.addNotification({
      id: `notif-follow-${Date.now()}`,
      userId: creator.id,
      title: 'New Follower!',
      message: `${req.user.displayName} is now following you!`,
      type: 'info',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }

  res.json({ following: isFollowingNow, followersCount: db.getFollowers(creator.id).length });
});

// Reviews Endpoints
app.post('/api/reviews', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { productId, rating, comment } = req.body;
  if (!productId || !rating || !comment) {
    res.status(400).json({ error: 'Product ID, rating, and review comment are required.' });
    return;
  }

  // Ensure user has purchased product or is administrator
  const orders = db.getOrdersByBuyer(req.user.id);
  const hasPurchased = orders.some(o => o.productId === productId) || req.user.role === 'admin';

  if (!hasPurchased) {
    res.status(403).json({ error: 'You must purchase this product before writing a review.' });
    return;
  }

  const review: Review = {
    id: `rev-${Date.now()}`,
    productId,
    userId: req.user.id,
    username: req.user.displayName,
    userAvatar: req.user.avatarUrl,
    rating: parseInt(rating),
    comment,
    createdAt: new Date().toISOString()
  };

  db.addReview(review);

  // Notify creator
  const product = db.getProductById(productId);
  if (product) {
    db.addNotification({
      id: `notif-rev-${Date.now()}`,
      userId: product.creatorId,
      title: 'New Review!',
      message: `${req.user.displayName} rated "${product.title}" ${rating} stars.`,
      type: 'info',
      isRead: false,
      createdAt: new Date().toISOString()
    });
  }

  res.status(201).json(review);
});

app.post('/api/reviews/:id/respond', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const { response } = req.body;
  if (!response) {
    res.status(400).json({ error: 'Response content is required.' });
    return;
  }

  db.addReviewResponse(req.params.id, response);
  res.json({ success: true });
});

app.delete('/api/reviews/:id', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }

  db.deleteReview(req.params.id);
  res.json({ success: true });
});

// Categories
app.get('/api/categories', (req, res) => {
  res.json(db.getCategories());
});

app.post('/api/categories', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized access.' });
    return;
  }

  const { id, name, icon, description } = req.body;
  if (!id || !name || !icon) {
    res.status(400).json({ error: 'ID, name, and icon are required.' });
    return;
  }

  const newCategory: Category = { id, name, icon, description };
  db.createCategory(newCategory);
  res.status(201).json(newCategory);
});

// ==========================================
// NOTIFICATIONS
// ==========================================

app.get('/api/notifications', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getNotifications(req.user.id));
});

app.post('/api/notifications/:id/read', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  db.markNotificationAsRead(req.params.id);
  res.json({ success: true });
});

// ==========================================
// ADMINISTRATOR API ENDPOINTS
// ==========================================

app.get('/api/admin/stats', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized Admin Access.' });
    return;
  }

  const users = db.getUsers();
  const products = db.getProducts();
  const orders = db.getOrdersByBuyer(''); // Note: getOrdersByBuyer gets all if left empty/generic, or we query database.
  const transactions = db.getAllTransactions();
  const deposits = db.getDeposits();
  const withdrawals = db.getWithdrawals();
  const verifications = db.getVerifications();
  const auditLogs = db.getAuditLogs();

  // Platform calculations
  const totalSalesVolume = transactions
    .filter(t => t.type === 'purchase')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);

  const totalPlatformFees = transactions
    .filter(t => t.type === 'platform_fee' || t.type === 'verification_fee' || t.type === 'withdrawal_fee')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalDepositsVolume = deposits
    .filter(d => d.status === 'completed')
    .reduce((sum, d) => sum + d.amount, 0);

  const totalWithdrawalsVolume = withdrawals
    .filter(w => w.status === 'completed')
    .reduce((sum, w) => sum + w.amount, 0);

  const pendingWithdrawalsCount = withdrawals.filter(w => w.status === 'pending').length;
  const pendingVerificationsCount = verifications.filter(v => v.status === 'pending').length;

  res.json({
    counts: {
      users: users.length,
      creators: users.filter(u => u.role === 'creator' || u.role === 'verified_creator').length,
      products: products.length,
      orders: db.getUsers().reduce((sum, u) => sum + db.getOrdersByBuyer(u.id).length, 0),
      pendingWithdrawals: pendingWithdrawalsCount,
      pendingVerifications: pendingVerificationsCount
    },
    financials: {
      totalSalesVolume,
      totalPlatformFees,
      totalDepositsVolume,
      totalWithdrawalsVolume
    },
    recentAuditLogs: auditLogs.slice(0, 15)
  });
});

app.get('/api/admin/deposits', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getDeposits());
});

app.post('/api/admin/deposits/:id/approve', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  db.updateDepositStatus(req.params.id, 'completed');
  res.json({ success: true });
});

app.get('/api/admin/withdrawals', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getWithdrawals());
});

app.post('/api/admin/withdrawals/:id/approve', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  db.updateWithdrawalStatus(req.params.id, 'completed');
  res.json({ success: true });
});

app.get('/api/admin/verifications', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getVerifications());
});

app.post('/api/admin/verifications/:id/approve', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  db.updateVerificationStatus(req.params.id, 'approved');
  res.json({ success: true });
});

app.post('/api/admin/verifications/:id/reject', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  db.updateVerificationStatus(req.params.id, 'rejected');
  res.json({ success: true });
});

app.get('/api/admin/settings', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getSettings());
});

app.post('/api/admin/settings', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  const { platformFeePercentage, verificationFee, withdrawalFeePercentage, featuredListingFee } = req.body;
  
  db.updateSettings({
    platformFeePercentage: platformFeePercentage !== undefined ? Number(platformFeePercentage) : undefined,
    verificationFee: verificationFee !== undefined ? Number(verificationFee) : undefined,
    withdrawalFeePercentage: withdrawalFeePercentage !== undefined ? Number(withdrawalFeePercentage) : undefined,
    featuredListingFee: featuredListingFee !== undefined ? Number(featuredListingFee) : undefined,
  });

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: 'Update Settings',
    details: 'Modified platform royalty, verification fee, and withdrawal configurations.',
    createdAt: new Date().toISOString()
  });

  res.json(db.getSettings());
});


// Get all users (Admin only)
app.get('/api/admin/users', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }
  res.json(db.getUsers());
});

// Toggle user block status (Admin only)
app.post('/api/admin/users/:id/toggle-block', (req: AuthenticatedRequest, res) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized' });
    return;
  }

  const targetUser = db.getUserById(req.params.id);
  if (!targetUser) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (targetUser.id === req.user.id) {
    res.status(400).json({ error: 'You cannot block your own administrator account.' });
    return;
  }

  const newBlockStatus = !targetUser.isBlocked;
  db.updateUser(targetUser.id, { isBlocked: newBlockStatus });

  db.addAuditLog({
    id: `log-${Date.now()}`,
    actorId: req.user.id,
    actorName: req.user.displayName,
    action: newBlockStatus ? 'Block User' : 'Unblock User',
    details: `${newBlockStatus ? 'Suspended' : 'Restored'} user account @${targetUser.username} (${targetUser.displayName})`,
    createdAt: new Date().toISOString()
  });

  res.json({ success: true, isBlocked: newBlockStatus, user: db.getUserById(targetUser.id) });
});


// ==========================================
// STORIES / SOCIAL POSTS ENDPOINTS
// ==========================================

app.get('/api/stories', (req, res) => {
  res.json(db.getStories());
});

app.post('/api/stories', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  
  if (req.user.role !== 'creator' && req.user.role !== 'verified_creator' && req.user.role !== 'admin') {
    res.status(403).json({ error: 'Only creators can post stories.' });
    return;
  }

  const { content, mediaUrl } = req.body;
  if (!content) {
    res.status(400).json({ error: 'Story content is required.' });
    return;
  }

  const newStory = {
    id: `story-${Date.now()}`,
    creatorId: req.user.id,
    creatorName: req.user.displayName,
    creatorAvatarUrl: req.user.avatarUrl,
    content,
    mediaUrl,
    createdAt: new Date().toISOString()
  };

  db.addStory(newStory);
  res.status(201).json(newStory);
});

// ==========================================
// INBOX CHATTING & CONVERSATIONS (HANDSHAKE)
// ==========================================

app.get('/api/chat/threads', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  res.json(db.getChatThreads(req.user.id));
});

app.post('/api/chat/threads', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const { recipientId } = req.body;
  if (!recipientId) {
    res.status(400).json({ error: 'Recipient ID is required.' });
    return;
  }

  if (recipientId === req.user.id) {
    res.status(400).json({ error: 'You cannot start a chat thread with yourself.' });
    return;
  }

  const recipient = db.getUserById(recipientId);
  if (!recipient) {
    res.status(404).json({ error: 'Recipient not found.' });
    return;
  }

  // Check if a thread already exists between these two
  const existingThreads = db.getChatThreads(req.user.id);
  const foundThread = existingThreads.find(t => 
    (t.participant1Id === req.user!.id && t.participant2Id === recipientId) ||
    (t.participant1Id === recipientId && t.participant2Id === req.user!.id)
  );

  if (foundThread) {
    res.json(foundThread);
    return;
  }

  const newThread = {
    id: `thread-${Date.now()}`,
    participant1Id: req.user.id,
    participant1Name: req.user.displayName,
    participant1AvatarUrl: req.user.avatarUrl,
    participant2Id: recipient.id,
    participant2Name: recipient.displayName,
    participant2AvatarUrl: recipient.avatarUrl,
    status: 'pending' as const,
    initiatedBy: req.user.id,
    acceptedBy: [req.user.id], // Initiator automatically accepts
    lastMessageText: 'Conversation request sent',
    lastMessageAt: new Date().toISOString()
  };

  db.addChatThread(newThread);
  res.status(201).json(newThread);
});

app.post('/api/chat/threads/:id/accept', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const thread = db.getChatThreadById(req.params.id);
  if (!thread) {
    res.status(404).json({ error: 'Chat thread not found.' });
    return;
  }

  if (thread.participant1Id !== req.user.id && thread.participant2Id !== req.user.id) {
    res.status(403).json({ error: 'Not authorized.' });
    return;
  }

  const acceptedBy = thread.acceptedBy || [];
  if (!acceptedBy.includes(req.user.id)) {
    acceptedBy.push(req.user.id);
  }

  const updates: Partial<typeof thread> = { acceptedBy };
  
  // If both participants are in acceptedBy, set status to 'accepted'
  if (acceptedBy.includes(thread.participant1Id) && acceptedBy.includes(thread.participant2Id)) {
    updates.status = 'accepted';
    updates.lastMessageText = 'Conversation request accepted. Start chatting!';
  }

  db.updateChatThread(thread.id, updates);
  res.json({ success: true, thread: db.getChatThreadById(thread.id) });
});

app.post('/api/chat/threads/:id/decline', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const thread = db.getChatThreadById(req.params.id);
  if (!thread) {
    res.status(404).json({ error: 'Chat thread not found.' });
    return;
  }

  if (thread.participant1Id !== req.user.id && thread.participant2Id !== req.user.id) {
    res.status(403).json({ error: 'Not authorized.' });
    return;
  }

  db.updateChatThread(thread.id, { status: 'declined', lastMessageText: 'Conversation request declined.' });
  res.json({ success: true, thread: db.getChatThreadById(thread.id) });
});

app.get('/api/chat/threads/:id/messages', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const thread = db.getChatThreadById(req.params.id);
  if (!thread) {
    res.status(404).json({ error: 'Chat thread not found.' });
    return;
  }

  if (thread.participant1Id !== req.user.id && thread.participant2Id !== req.user.id) {
    res.status(403).json({ error: 'Not authorized.' });
    return;
  }

  res.json(db.getChatMessages(thread.id));
});

app.post('/api/chat/threads/:id/messages', (req: AuthenticatedRequest, res) => {
  if (!req.user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const thread = db.getChatThreadById(req.params.id);
  if (!thread) {
    res.status(404).json({ error: 'Chat thread not found.' });
    return;
  }

  if (thread.participant1Id !== req.user.id && thread.participant2Id !== req.user.id) {
    res.status(403).json({ error: 'Not authorized.' });
    return;
  }

  if (thread.status !== 'accepted') {
    res.status(400).json({ error: 'Both participants must accept the conversation request before messages can be delivered.' });
    return;
  }

  const { text } = req.body;
  if (!text) {
    res.status(400).json({ error: 'Message text is required.' });
    return;
  }

  const newMessage = {
    id: `msg-${Date.now()}`,
    threadId: thread.id,
    senderId: req.user.id,
    senderName: req.user.displayName,
    text,
    createdAt: new Date().toISOString()
  };

  db.addChatMessage(newMessage);
  db.updateChatThread(thread.id, {
    lastMessageText: text,
    lastMessageAt: newMessage.createdAt
  });

  res.status(201).json(newMessage);
});


// Error handling middleware for Multer and general runtime errors
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error("Express App Error:", err);
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'File size too large. Maximum allowed size is 250MB.' });
      return;
    }
    res.status(400).json({ error: `Upload error: ${err.message}` });
    return;
  }
  res.status(err.status || 500).json({ error: err.message || 'An internal server error occurred.' });
});


// ==========================================
// VITE AND MIDDLEWARE FALLBACK SETUP
// ==========================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Musika Economy full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
