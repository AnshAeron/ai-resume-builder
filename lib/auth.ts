// Authentication utilities and types

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  createdAt: Date;
  lastLoginAt?: Date;
}

export interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

const normalizeNamePart = (value: string) => {
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

const deriveNameFromEmail = (email: string) => {
  const handle = email.split("@")[0] || "";
  const parts = handle
    .replace(/[._-]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
  const firstName = parts[0] ? normalizeNamePart(parts[0]) : "Demo";
  const lastName = parts.slice(1).map(normalizeNamePart).join(" ") || "User";
  return { firstName, lastName };
};

// Mock authentication functions (replace with real implementation)
export const authService = {
  async signIn(
    email: string,
    password: string,
  ): Promise<{ user: User; token: string }> {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));

    let storedUser: User | null = null;
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as User;
          if (parsed?.email === email) {
            storedUser = parsed;
          }
        } catch {
          storedUser = null;
        }
      }
    }

    const { firstName, lastName } = storedUser
      ? { firstName: storedUser.firstName, lastName: storedUser.lastName }
      : deriveNameFromEmail(email);

    const user: User = {
      id: storedUser?.id || "1",
      email,
      firstName,
      lastName,
      avatar: storedUser?.avatar || "/avatars/john-doe.jpg",
      createdAt: storedUser?.createdAt
        ? new Date(storedUser.createdAt)
        : new Date(),
      lastLoginAt: new Date(),
    };

    const token = "mock-jwt-token";

    // Store token in localStorage (in real app, use secure storage)
    if (typeof window !== "undefined") {
      localStorage.setItem("auth-token", token);
      localStorage.setItem("user", JSON.stringify(user));
    }

    return { user, token };
  },

  async signUp(userData: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }): Promise<{ user: User; token: string }> {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const user: User = {
      id: Date.now().toString(),
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      createdAt: new Date(),
    };

    const token = "mock-jwt-token";

    // Store token in localStorage
    if (typeof window !== "undefined") {
      localStorage.setItem("auth-token", token);
      localStorage.setItem("user", JSON.stringify(user));
    }

    return { user, token };
  },

  async signOut(): Promise<void> {
    // Clear stored data
    if (typeof window !== "undefined") {
      localStorage.removeItem("auth-token");
      localStorage.removeItem("user");
    }
  },

  async getCurrentUser(): Promise<User | null> {
    if (typeof window === "undefined") return null;

    const token = localStorage.getItem("auth-token");
    const userData = localStorage.getItem("user");

    if (!token || !userData) return null;

    try {
      return JSON.parse(userData);
    } catch {
      return null;
    }
  },

  async resetPassword(email: string): Promise<void> {
    // Simulate API call
    await new Promise((resolve) => setTimeout(resolve, 1000));
    // In real app, send reset email
  },
};

// Auth context hook (for use with React Context)
export const useAuth = () => {
  const isDemoAuthMode = process.env.NEXT_PUBLIC_AUTH_DEMO_MODE === "true";

  if (isDemoAuthMode) {
    let demoUser: User | null = null;
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      if (stored) {
        try {
          demoUser = JSON.parse(stored) as User;
        } catch {
          demoUser = null;
        }
      }
    }

    const fallbackNames = demoUser?.email
      ? deriveNameFromEmail(demoUser.email)
      : { firstName: "Demo", lastName: "User" };

    const resolvedDemoUser: User = {
      id: demoUser?.id || "demo-user",
      email: demoUser?.email || "demo@ai-career-coach.local",
      firstName: demoUser?.firstName || fallbackNames.firstName,
      lastName: demoUser?.lastName || fallbackNames.lastName,
      avatar: demoUser?.avatar || "/avatars/john-doe.jpg",
      createdAt: demoUser?.createdAt
        ? new Date(demoUser.createdAt)
        : new Date(),
      lastLoginAt: new Date(),
    };

    return {
      user: resolvedDemoUser,
      isLoading: false,
      isAuthenticated: true,
      signIn: authService.signIn,
      signUp: authService.signUp,
      signOut: authService.signOut,
    };
  }

  // This would typically use React Context
  // For now, return mock data
  return {
    user: null,
    isLoading: false,
    isAuthenticated: false,
    signIn: authService.signIn,
    signUp: authService.signUp,
    signOut: authService.signOut,
  };
};
