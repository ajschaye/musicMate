import { users, type User, type InsertUser } from "@shared/schema";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserBySpotifyId(spotifyId: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updateData: Partial<InsertUser>): Promise<User | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async getUserBySpotifyId(spotifyId: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.spotifyId === spotifyId,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    
    // Ensure all optional fields are properly set to null instead of undefined
    const user: User = { 
      id,
      username: insertUser.username,
      spotifyId: insertUser.spotifyId ?? null,
      displayName: insertUser.displayName ?? null,
      email: insertUser.email ?? null,
      accessToken: insertUser.accessToken ?? null,
      refreshToken: insertUser.refreshToken ?? null,
      tokenExpiresAt: insertUser.tokenExpiresAt ?? null,
      profileImageUrl: insertUser.profileImageUrl ?? null,
      createdAt: new Date()
    };
    
    this.users.set(id, user);
    return user;
  }

  async updateUser(id: number, updateData: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) {
      return undefined;
    }
    
    // Process each field with null coalescing to ensure proper null values
    const processedData: Partial<User> = {};
    
    if ('username' in updateData) processedData.username = updateData.username!;
    if ('spotifyId' in updateData) processedData.spotifyId = updateData.spotifyId ?? null;
    if ('displayName' in updateData) processedData.displayName = updateData.displayName ?? null;
    if ('email' in updateData) processedData.email = updateData.email ?? null;
    if ('accessToken' in updateData) processedData.accessToken = updateData.accessToken ?? null;
    if ('refreshToken' in updateData) processedData.refreshToken = updateData.refreshToken ?? null;
    if ('tokenExpiresAt' in updateData) processedData.tokenExpiresAt = updateData.tokenExpiresAt ?? null;
    if ('profileImageUrl' in updateData) processedData.profileImageUrl = updateData.profileImageUrl ?? null;
    
    const updatedUser: User = { ...user, ...processedData };
    this.users.set(id, updatedUser);
    return updatedUser;
  }
}

export const storage = new MemStorage();
