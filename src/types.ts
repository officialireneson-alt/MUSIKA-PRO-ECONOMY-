export type UserRole = 'customer' | 'creator' | 'verified_creator' | 'admin';

export interface User {
  id: string;
  phone: string;
  username: string;
  displayName: string;
  role: UserRole;
  email?: string;
  bio?: string;
  avatarUrl?: string;
  coverUrl?: string;
  joinedAt: string;
  isVerified: boolean;
  paymentPhone?: string;
  paymentMethod?: 'EcoCash' | 'InnBucks';
  isBlocked?: boolean;
}

export interface CreatorStats {
  followersCount: number;
  followingCount: number;
  totalSalesCount: number;
  totalStreamsCount: number;
  totalDownloadsCount: number;
  totalRevenue: number;
}

export interface RoyaltySplit {
  userId: string;
  username: string;
  percentage: number; // 0 to 100
}

export interface Product {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number; // in USD
  previewUrl: string; // audio/video/image relative path
  mainFileUrl: string; // secure path (not raw)
  thumbnailUrl?: string;
  tags: string[];
  licenseType: string; // 'Personal' | 'Commercial' | 'Royalty-Free' | 'Exclusive'
  visibility: 'draft' | 'published' | 'scheduled' | 'archived';
  scheduledAt?: string;
  creatorId: string;
  creatorName: string;
  creatorAvatar?: string;
  isVerifiedCreator: boolean;
  ageRestriction: boolean;
  royaltySplits: RoyaltySplit[]; // List of splits
  downloadsCount: number;
  playCount: number;
  rating: number; // 0 to 5 calculated average
  ratingCount: number;
  createdAt: string;
  streamOption?: 'public' | 'buy_to_listen';
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  productId: string;
  productTitle: string;
  price: number;
  platformFee: number;
  royaltyDistribution: {
    userId: string;
    username: string;
    amount: number;
  }[];
  createdAt: string;
}

export interface Wallet {
  userId: string;
  balance: number; // in USD
  walletPassword?: string;
  updatedAt: string;
}

export type TransactionType =
  | 'deposit'
  | 'withdrawal'
  | 'purchase'
  | 'sale_earning'
  | 'royalty_earning'
  | 'verification_fee'
  | 'withdrawal_fee'
  | 'platform_fee'
  | 'refund';

export type TransactionStatus = 'pending' | 'completed' | 'failed';

export interface WalletTransaction {
  id: string;
  userId: string;
  type: TransactionType;
  amount: number; // positive or negative
  referenceId: string; // Order ID, Deposit ID, etc.
  description: string;
  status: TransactionStatus;
  paymentMethod?: 'EcoCash' | 'InnBucks';
  paymentPhone?: string; // ecoCash / innBucks phone number or account
  createdAt: string;
}

export interface DepositRequest {
  id: string;
  userId: string;
  username: string;
  phone: string;
  amount: number;
  paymentMethod: 'EcoCash' | 'InnBucks';
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
}

export interface WithdrawalRequest {
  id: string;
  userId: string;
  username: string;
  phone: string;
  amount: number;
  paymentMethod: 'EcoCash' | 'InnBucks';
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
}

export interface VerificationRequest {
  id: string;
  userId: string;
  username: string;
  phone: string;
  paymentMethod: 'EcoCash' | 'InnBucks';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface Follower {
  id: string;
  userId: string; // follower
  creatorId: string; // creator being followed
  createdAt: string;
}

export interface Review {
  id: string;
  productId: string;
  userId: string;
  username: string;
  userAvatar?: string;
  rating: number; // 1-5
  comment: string;
  response?: string; // Creator's response
  responseAt?: string;
  createdAt: string;
}

export interface SystemNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  isRead: boolean;
  createdAt: string;
}

export interface AdminSettings {
  platformFeePercentage: number; // e.g. 10 for 10%
  verificationFee: number; // e.g. 5 for $5 USD
  withdrawalFeePercentage: number; // e.g. 2 for 2%
  featuredListingFee: number; // e.g. 1 for $1 USD
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  details: string;
  ipAddress?: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string; // Lucide icon key
  description: string;
}

export interface Story {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorAvatarUrl?: string;
  content: string;
  mediaUrl?: string;
  createdAt: string;
}

export interface ChatThread {
  id: string;
  participant1Id: string;
  participant1Name: string;
  participant1AvatarUrl?: string;
  participant2Id: string;
  participant2Name: string;
  participant2AvatarUrl?: string;
  status: 'pending' | 'accepted' | 'declined';
  initiatedBy: string;
  acceptedBy: string[]; // Array of userIds who accepted
  lastMessageText?: string;
  lastMessageAt?: string;
}

export interface ChatMessage {
  id: string;
  threadId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}
